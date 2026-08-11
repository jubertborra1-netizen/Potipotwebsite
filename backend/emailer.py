"""Transactional email — Resend integration (async, non-blocking).

Provides:
  - `send_email_async(...)` — low-level sender that runs the sync Resend SDK
    in a worker thread to keep the FastAPI event loop unblocked.
  - `send_payment_confirmation(record, booking=None)` — high-level helper
    that renders the booking / quote confirmation HTML and dispatches it.

Both a real booking (booking_id present) and an ad-hoc quote checkout
(Team Building / Customized flows — `quote_meta.customer_email`) are
supported. If `RESEND_API_KEY` is not configured, the send is skipped
silently with a WARNING log so payment flows remain unaffected.
"""
from __future__ import annotations

import asyncio
import logging
import os
from typing import Any, Dict, Optional

import resend

logger = logging.getLogger(__name__)

# Resort contact / bank details — kept in code to mirror the on-site DownpaymentNotice.
RESORT_PHONE = "+63 977 306 1095"
RESORT_EMAIL = "potipotgateway@potipotgateway.com"
BANK_NAME = "China Banking Corporation"
BANK_BRANCH = "Intramuros, Manila"
BANK_ACCT_NAME = "POTIPOT INC."
BANK_ACCT_NO = "256-0017418"


def _resend_configured() -> bool:
    key = os.environ.get("RESEND_API_KEY", "").strip()
    return bool(key) and key.startswith("re_")


async def send_email_async(to: str, subject: str, html: str) -> Optional[str]:
    """Send a single transactional email via Resend. Returns email id on success, None on failure/skip."""
    if not _resend_configured():
        logger.warning("Resend not configured (RESEND_API_KEY missing) — skipping email to %s", to)
        return None
    if not to:
        logger.warning("send_email_async: empty recipient, skipping")
        return None

    resend.api_key = os.environ["RESEND_API_KEY"]
    params = {
        "from": os.environ.get("SENDER_EMAIL", "onboarding@resend.dev"),
        "to": [to],
        "subject": subject,
        "html": html,
    }
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        email_id = email.get("id") if isinstance(email, dict) else None
        logger.info("Resend email sent to %s (id=%s)", to, email_id)
        return email_id
    except Exception as e:  # noqa: BLE001
        logger.error("Resend send failed for %s: %s", to, e)
        return None


# =========================================================
# HTML template
# =========================================================
def _fmt_php(amount: float | int) -> str:
    try:
        return f"₱{float(amount):,.2f}"
    except (TypeError, ValueError):
        return "₱0.00"


def _row(label: str, value: str) -> str:
    return (
        f'<tr>'
        f'<td style="padding:6px 0;color:#64748b;font-size:13px;">{label}</td>'
        f'<td style="padding:6px 0;color:#0f172a;font-size:13px;text-align:right;">{value}</td>'
        f'</tr>'
    )


def _render_confirmation_html(*, guest_name: str, subject_line: str,
                              summary_rows: str, amount: float,
                              downpayment: float, reference: str) -> str:
    """Render the payment-confirmation HTML."""
    return f"""<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
        <!-- Header -->
        <tr><td style="background:#0f172a;color:#fff;padding:32px 40px;">
          <div style="font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:#fbbf24;font-weight:700;margin-bottom:8px;">Booking Confirmed</div>
          <div style="font-size:28px;line-height:1.15;font-weight:300;">Potipot Gateway Resort</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.7);margin-top:4px;">Candelaria, Zambales · Philippines</div>
        </td></tr>

        <!-- Greeting -->
        <tr><td style="padding:32px 40px 8px 40px;">
          <p style="margin:0 0 12px 0;font-size:16px;color:#0f172a;">Hi {guest_name or 'guest'},</p>
          <p style="margin:0 0 16px 0;font-size:14px;color:#334155;line-height:1.55;">
            Thank you — your payment has been received and your reservation is now
            <strong style="color:#b45309;">confirmed</strong>. {subject_line}
          </p>
          <p style="margin:0;font-size:12px;color:#64748b;">Reference: <span style="font-family:monospace;color:#0f172a;">{reference}</span></p>
        </td></tr>

        <!-- Summary -->
        <tr><td style="padding:24px 40px 8px 40px;">
          <div style="font-size:11px;letter-spacing:0.24em;text-transform:uppercase;color:#b45309;font-weight:700;margin-bottom:10px;">Your reservation</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
            {summary_rows}
            <tr><td colspan="2" style="padding:8px 0;border-top:1px solid #e5e7eb;"></td></tr>
            <tr>
              <td style="padding:6px 0;color:#0f172a;font-size:14px;font-weight:600;">Total</td>
              <td style="padding:6px 0;color:#b45309;font-size:20px;font-weight:700;text-align:right;">{_fmt_php(amount)}</td>
            </tr>
          </table>
        </td></tr>

        <!-- Downpayment / bank details -->
        <tr><td style="padding:24px 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid rgba(180,83,9,0.25);border-radius:12px;">
            <tr><td style="padding:20px 24px;">
              <div style="font-size:11px;letter-spacing:0.24em;text-transform:uppercase;color:#b45309;font-weight:700;margin-bottom:8px;">30% Downpayment · Bank Deposit</div>
              <div style="font-size:14px;color:#0f172a;line-height:1.55;margin-bottom:12px;">
                To secure your dates a <strong style="color:#b45309;">30% downpayment of {_fmt_php(downpayment)}</strong> is required. Please deposit to:
              </div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                {_row("Bank Name", BANK_NAME)}
                {_row("Branch", BANK_BRANCH)}
                {_row("Account Name", BANK_ACCT_NAME)}
                {_row("Account No.", f'<span style="font-family:monospace;">{BANK_ACCT_NO}</span>')}
              </table>
              <div style="margin-top:14px;font-size:12px;color:#78350f;font-style:italic;">
                Please email the scanned copy of the deposit slip and we'll send your confirmation letter once received.
              </div>
            </td></tr>
          </table>
        </td></tr>

        <!-- Coordinator lead time -->
        <tr><td style="padding:8px 40px 24px 40px;">
          <div style="font-size:12px;color:#64748b;line-height:1.55;">
            Our coordinator processes and confirms reservations within a minimum of
            <strong style="color:#0f172a;">5 working days</strong> from checkout. Reach out anytime
            at <a href="tel:{RESORT_PHONE.replace(' ', '')}" style="color:#b45309;text-decoration:none;">{RESORT_PHONE}</a>
            or <a href="mailto:{RESORT_EMAIL}" style="color:#b45309;text-decoration:none;">{RESORT_EMAIL}</a>.
          </div>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e5e7eb;">
          <div style="font-size:11px;color:#94a3b8;line-height:1.5;">
            You're receiving this because a payment was submitted with this email at Potipot Gateway Resort.
            Salamat po — see you soon!
          </div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>"""


def _summary_rows_for_booking(booking: Dict[str, Any]) -> str:
    rows = [
        _row("Check-in", booking.get("check_in", "—")),
        _row("Check-out", booking.get("check_out", "—")),
        _row("Guests", str(booking.get("guests", "—"))),
    ]
    if booking.get("room_id"):
        rows.append(_row("Room", booking["room_id"]))
    return "".join(rows)


def _summary_rows_for_quote(quote_meta: Dict[str, Any]) -> str:
    rows = []
    if quote_meta.get("description"):
        rows.append(_row("Package", quote_meta["description"]))
    if quote_meta.get("check_in"):
        rows.append(_row("Check-in", quote_meta["check_in"]))
    if quote_meta.get("check_out"):
        rows.append(_row("Check-out", quote_meta["check_out"]))
    if quote_meta.get("pax"):
        rows.append(_row("Pax", str(quote_meta["pax"])))
    return "".join(rows) or _row("Flow", quote_meta.get("flow", "custom"))


async def _get_admin_emails() -> list[str]:
    """Return all currently-provisioned admin emails, deduped and lowercased."""
    from deps import db  # deferred import to avoid cycles
    try:
        cursor = db.users.find({"role": "admin"}, {"email": 1, "_id": 0})
        emails = [ (u.get("email") or "").strip().lower()  async for u in cursor ]
        return [e for e in emails if e]
    except Exception as e:  # noqa: BLE001
        logger.error("_get_admin_emails failed: %s", e)
        return []


async def send_payment_confirmation(record: Dict[str, Any],
                                    booking: Optional[Dict[str, Any]] = None) -> Optional[str]:
    """Dispatch a confirmation email based on a `payment_transactions` record.

    Sends TWO batches:
      1. Guest confirmation → the guest's email address (if present).
      2. Internal notification → every admin email (potipotgateway@gmail.com,
         colemercy23@gmail.com, jubertborra1@gmail.com, plus any future admins).

    Returns the Resend email id of the guest send on success (or the first
    admin send if no guest email is available). Idempotency should be enforced
    by the caller (check `confirmation_email_sent_at`).
    """
    amount = float(record.get("amount") or 0)
    downpayment = round(amount * 0.30, 2)
    session_id = record.get("session_id", "")

    if booking:
        guest_name = booking.get("guest_name") or "Guest"
        recipient = booking.get("guest_email") or ""
        reference = booking.get("reference_code") or session_id
        subject_line = "Details for your stay are below."
        summary_rows = _summary_rows_for_booking(booking)
    else:
        quote_meta = record.get("quote_meta") or {}
        recipient = quote_meta.get("customer_email") or ""
        guest_name = quote_meta.get("contact_name") or "Guest"
        reference = session_id
        subject_line = "Your quote and next steps are below."
        summary_rows = _summary_rows_for_quote(quote_meta)

    html = _render_confirmation_html(
        guest_name=guest_name,
        subject_line=subject_line,
        summary_rows=summary_rows,
        amount=amount,
        downpayment=downpayment,
        reference=reference,
    )
    subject = f"Booking confirmed · Potipot Gateway Resort · {reference}"

    # 1. Guest send (skip if no email on record).
    guest_email_id: Optional[str] = None
    if recipient:
        guest_email_id = await send_email_async(recipient, subject, html)
    else:
        logger.info("send_payment_confirmation: no guest recipient on session %s, guest send skipped", session_id)

    # 2. Admin notifications — always attempt, one email per admin (independent failures).
    admin_emails = await _get_admin_emails()
    # Don't double-send if the guest is themselves an admin.
    admin_recipients = [e for e in admin_emails if e and e.lower() != (recipient or "").lower()]
    admin_subject = f"[New booking] {reference} · {guest_name}"
    first_admin_email_id: Optional[str] = None
    for admin_to in admin_recipients:
        result = await send_email_async(admin_to, admin_subject, html)
        if first_admin_email_id is None:
            first_admin_email_id = result

    return guest_email_id or first_admin_email_id
