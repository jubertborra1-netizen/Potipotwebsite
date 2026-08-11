"""Stripe checkout: create session, status poll, webhook."""
import os
import uuid
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionRequest,
)

from deps import db, send_email
from emailer import send_payment_confirmation
from models import CheckoutRequest, QuoteCheckoutRequest

router = APIRouter()


async def _confirm_transaction_and_notify(session_id: str, booking_id: str | None = None) -> None:
    """Mark a payment_transactions row + linked booking as paid, then fire a
    confirmation email exactly once (guarded by `confirmation_email_sent_at`)."""
    now = datetime.now(timezone.utc).isoformat()
    tx_updated = await db.payment_transactions.update_one(
        {"session_id": session_id, "payment_status": {"$ne": "paid"}},
        {"$set": {"status": "completed", "payment_status": "paid", "updated_at": now}},
    )
    booking = None
    if booking_id:
        await db.bookings.update_one(
            {"booking_id": booking_id},
            {"$set": {"payment_status": "paid", "booking_status": "confirmed"}},
        )
        booking = await db.bookings.find_one({"booking_id": booking_id}, {"_id": 0})

    # Idempotent email send — only fire on the first paid transition.
    record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not record or record.get("confirmation_email_sent_at"):
        return
    # Only dispatch when we actually flipped it to paid this call, OR when caller
    # is retrying and no email has been sent yet.
    if tx_updated.modified_count == 0 and not record.get("payment_status") == "paid":
        return

    try:
        email_id = await send_payment_confirmation(record, booking=booking)
    except Exception as e:  # noqa: BLE001
        logging.error("send_payment_confirmation raised: %s", e)
        email_id = None

    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {
            "confirmation_email_sent_at": datetime.now(timezone.utc).isoformat(),
            "confirmation_email_id": email_id or "",
        }},
    )


def _mock_stripe_enabled() -> bool:
    """When MOCK_STRIPE=true (env) or a runtime DB override is set,
    Stripe calls are replaced with deterministic in-memory stubs.
    The DB override lets the head admin flip the flag without a redeploy."""
    # NOTE: kept sync — actual DB check happens in an async cached helper below.
    return os.environ.get("MOCK_STRIPE", "").lower() in {"1", "true", "yes"}


async def _mock_stripe_enabled_async() -> bool:
    """Async variant — first check the runtime DB override, then fall back to env."""
    override = await db.settings.find_one({"key": "mock_stripe"}, {"_id": 0})
    if override is not None and isinstance(override.get("value"), bool):
        return override["value"]
    return _mock_stripe_enabled()


def _stripe_client(request: Request) -> StripeCheckout:
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    return StripeCheckout(
        api_key=os.environ.get("STRIPE_API_KEY", os.environ.get("STRIPE_SECRET_KEY", "sk_test_emergent")),
        webhook_url=webhook_url,
    )


@router.post("/payments/checkout")
async def create_checkout(req: CheckoutRequest, request: Request):
    booking = await db.bookings.find_one({"booking_id": req.booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(404, "Booking not found")

    try:
        stripe_checkout = _stripe_client(request)
        checkout_req = CheckoutSessionRequest(
            amount=float(booking["total_amount"]),
            currency="php",
            success_url=f"{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{req.origin_url}/payment/cancel",
            metadata={"booking_id": req.booking_id, "reference_code": booking["reference_code"]},
        )
        session = await stripe_checkout.create_checkout_session(checkout_req)
        await db.payment_transactions.insert_one({
            "session_id": session.session_id,
            "booking_id": req.booking_id,
            "amount": booking["total_amount"],
            "currency": "php",
            "status": "initiated",
            "payment_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        })
        return {"checkout_url": session.url, "session_id": session.session_id}
    except Exception as e:
        logging.error(f"Payment initiation failed: {e}")
        raise HTTPException(500, f"Payment initiation failed: {e}")


@router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, request: Request):
    record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not record:
        raise HTTPException(404, "Transaction not found")

    if record.get("payment_status") != "paid":
        # ---- Mock Stripe: transition to paid on first status poll ----
        if await _mock_stripe_enabled_async():
            await _confirm_transaction_and_notify(session_id, record.get("booking_id"))
            record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
            return {"session_id": record["session_id"], "status": record["status"], "payment_status": record["payment_status"]}

        try:
            status = await _stripe_client(request).get_checkout_status(session_id)
            if status.payment_status == "paid" or status.status == "complete":
                await _confirm_transaction_and_notify(session_id, record.get("booking_id"))
                record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        except Exception as e:
            logging.error(f"Stripe status check failed: {e}")

    return {"session_id": record["session_id"], "status": record["status"], "payment_status": record["payment_status"]}


@router.post("/payments/quote-checkout")
async def create_quote_checkout(req: QuoteCheckoutRequest, request: Request):
    """Create a Stripe checkout for an ad-hoc quote (team-building / customized flows).
    Persists a `payment_transactions` doc with `quote_meta` so we can look it up on status poll."""
    metadata = {**(req.metadata or {}), "description": req.description}
    if req.customer_email:
        metadata["customer_email"] = req.customer_email

    if await _mock_stripe_enabled_async():
        session_id = f"cs_mock_{uuid.uuid4().hex[:16]}"
        await db.payment_transactions.insert_one({
            "session_id": session_id,
            "booking_id": None,
            "quote_meta": metadata,
            "amount": req.amount,
            "currency": req.currency,
            "status": "initiated",
            "payment_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        })
        return {
            "checkout_url": f"{req.origin_url}/payment/success?session_id={session_id}",
            "session_id": session_id,
        }

    try:
        stripe_checkout = _stripe_client(request)
        checkout_req = CheckoutSessionRequest(
            amount=float(req.amount),
            currency=req.currency,
            success_url=f"{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{req.origin_url}/payment/cancel",
            metadata=metadata,
        )
        session = await stripe_checkout.create_checkout_session(checkout_req)
        await db.payment_transactions.insert_one({
            "session_id": session.session_id,
            "booking_id": None,
            "quote_meta": metadata,
            "amount": req.amount,
            "currency": req.currency,
            "status": "initiated",
            "payment_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        })
        return {"checkout_url": session.url, "session_id": session.session_id}
    except Exception as e:
        logging.error(f"Quote checkout failed: {e}")
        raise HTTPException(500, f"Quote checkout failed: {e}")


@router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()

    # ---- Mock webhook branch (CI / regression tests) ----
    # Body is expected to be JSON: {"session_id": "...", "payment_status": "paid", "booking_id": "..."?}
    if await _mock_stripe_enabled_async():
        import json as _json
        try:
            payload = _json.loads(body or b"{}")
        except _json.JSONDecodeError:
            raise HTTPException(400, "Invalid JSON payload")
        session_id = payload.get("session_id")
        if not session_id:
            raise HTTPException(400, "session_id required")
        if payload.get("payment_status") == "paid":
            await _confirm_transaction_and_notify(session_id, payload.get("booking_id"))
        return {"status": "ok"}

    signature = request.headers.get("Stripe-Signature", "")
    try:
        webhook_response = await _stripe_client(request).handle_webhook(body, signature)
        if webhook_response.payment_status == "paid":
            booking_id = webhook_response.metadata.get("booking_id") if webhook_response.metadata else None
            await _confirm_transaction_and_notify(webhook_response.session_id, booking_id)
        return {"status": "ok"}
    except Exception as e:
        logging.error(f"Webhook error: {e}")
        raise HTTPException(400, f"Webhook error: {e}")
