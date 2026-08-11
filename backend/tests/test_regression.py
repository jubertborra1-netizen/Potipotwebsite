"""Regression tests: rooms, images, bookings, auth, admin.

Run:  cd /app/backend && REACT_APP_BACKEND_URL=<url> pytest tests/test_regression.py -v
Env vars used: REACT_APP_BACKEND_URL, ADMIN_EMAIL (default jubertborra1@gmail.com),
               ADMIN_PASSWORD (default PotipotAdmin2026!).
"""
import os
import uuid
from datetime import datetime, timedelta, timezone

import pytest
import requests

BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "jubertborra1@gmail.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "PotipotAdmin2026!")

EXPECTED_ROOM_IDS = [
    "room_loghouse_upper",
    "room_loghouse_lower",
    "room_japanese_style",
    "room_beachfront_2nd",
    "room_beachfront_attic_suite",
    "room_riverside_dkb",
    "room_riverside_jpg",
    "room_riverside_suite",
    "room_riverside_attic",
    "room_wsh_villa_suite",
    "room_wsh_3",
    "room_wsh_4",
    "room_big_house_a_2nd",
]


# ---------- Fixtures ----------
@pytest.fixture(scope="module")
def rooms():
    r = requests.get(f"{BASE}/api/rooms", timeout=15)
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture(scope="module")
def admin_session():
    """Log in the head admin. Returns a requests.Session with auth cookies set."""
    s = requests.Session()
    r = s.post(
        f"{BASE}/api/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        timeout=15,
    )
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    assert r.json().get("role") == "admin"
    return s


# ---------- Rooms API ----------
class TestRooms:
    def test_seven_rooms_returned(self, rooms):
        ids = sorted([x["room_id"] for x in rooms])
        assert len(rooms) == 7, f"Expected 7 rooms got {len(rooms)}: {ids}"
        for rid in EXPECTED_ROOM_IDS:
            assert rid in ids, f"Missing room_id {rid}"

    def test_all_rooms_have_images(self, rooms):
        missing = [r["room_id"] for r in rooms if not r.get("images")]
        assert not missing, f"Rooms missing images: {missing}"

    def test_all_room_images_return_200(self, rooms):
        for room in rooms:
            for img in room["images"]:
                url = img if img.startswith("http") else f"{BASE}{img}"
                r = requests.get(url, timeout=15)
                assert r.status_code == 200, f"Image {url} returned {r.status_code}"
                ct = r.headers.get("content-type", "")
                assert "image" in ct, f"Non-image content-type for {url}: {ct}"


# ---------- Booking creation ----------
class TestBookings:
    def _payload(self, room_id):
        check_in = (datetime.now(timezone.utc) + timedelta(days=14)).date().isoformat()
        check_out = (datetime.now(timezone.utc) + timedelta(days=15)).date().isoformat()
        return {
            "room_id": room_id,
            "check_in": check_in,
            "check_out": check_out,
            "guests": 2,
            "guest_name": "TEST_Regression User",
            "guest_email": "test_regression@example.com",
            "guest_phone": "09171234567",
            "special_requests": "",
            "add_ons": ["karaoke", "bonfire"],
        }

    def test_create_booking_loghouse(self, rooms):
        loghouse = next((r for r in rooms if r["room_id"] == "room_loghouse_double"), None)
        assert loghouse, "Loghouse room not found"

        payload = self._payload(loghouse["room_id"])
        r = requests.post(f"{BASE}/api/bookings", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "booking_id" in data
        assert data["room_id"] == loghouse["room_id"]

        # 1 night × 2800 + 1500 (karaoke flat) + 1000 (bonfire flat) = 5300
        expected_total = loghouse["price_per_night"] * 1 + 1500 + 1000
        assert abs(data["total_amount"] - expected_total) <= 10, (
            f"total_amount {data['total_amount']} vs expected {expected_total}"
        )

        # Verify persistence via GET
        bid = data["booking_id"]
        g = requests.get(f"{BASE}/api/bookings/{bid}", timeout=15)
        assert g.status_code == 200
        assert g.json()["booking_id"] == bid

    def test_create_booking_invalid_room(self):
        payload = self._payload("room_does_not_exist")
        r = requests.post(f"{BASE}/api/bookings", json=payload, timeout=15)
        assert r.status_code == 404

    def test_booking_math_perpax_addons(self, rooms):
        """POST with mobile_bar (₱250/guest) + live_band (₱17,500 flat) + breakfast (₱350/guest/night)."""
        loghouse = next(r for r in rooms if r["room_id"] == "room_loghouse_double")
        check_in = (datetime.now(timezone.utc) + timedelta(days=20)).date().isoformat()
        check_out = (datetime.now(timezone.utc) + timedelta(days=21)).date().isoformat()
        payload = {
            "room_id": loghouse["room_id"],
            "check_in": check_in,
            "check_out": check_out,
            "guests": 4,
            "guest_name": "TEST_perpax",
            "guest_email": "test_perpax@example.com",
            "guest_phone": "09171234567",
            "add_ons": ["breakfast", "mobile_bar", "live_band"],
        }
        r = requests.post(f"{BASE}/api/bookings", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        # room 2800 + breakfast 350×4×1 + mobile_bar 250×4 + live_band 17500 = 22700
        expected = loghouse["price_per_night"] + 350 * 4 + 250 * 4 + 17500
        assert abs(r.json()["total_amount"] - expected) <= 10


# ---------- Auth ----------
class TestAuth:
    def _fresh_email(self):
        return f"test_{uuid.uuid4().hex[:10]}@example.com"

    def test_register_login_me_logout_flow(self):
        session = requests.Session()
        email = self._fresh_email()
        password = "TestPass!2026"

        # Register — sets auth cookies on the session
        r = session.post(
            f"{BASE}/api/auth/register",
            json={"email": email, "password": password, "name": "Test User"},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        user = r.json()
        assert user["email"] == email
        assert user["role"] == "user"

        # /auth/me should succeed
        r = session.get(f"{BASE}/api/auth/me", timeout=15)
        assert r.status_code == 200
        assert r.json()["email"] == email

        # Logout clears cookies
        r = session.post(f"{BASE}/api/auth/logout", timeout=15)
        assert r.status_code == 200

        # A fresh session (no cookies) → 401
        assert requests.get(f"{BASE}/api/auth/me", timeout=15).status_code == 401

        # Login with the same credentials works
        s2 = requests.Session()
        r = s2.post(
            f"{BASE}/api/auth/login",
            json={"email": email, "password": password},
            timeout=15,
        )
        assert r.status_code == 200
        assert s2.get(f"{BASE}/api/auth/me", timeout=15).status_code == 200

    def test_login_wrong_password(self):
        r = requests.post(
            f"{BASE}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": "definitely-not-the-password"},
            timeout=15,
        )
        assert r.status_code == 401

    def test_login_unknown_email(self):
        r = requests.post(
            f"{BASE}/api/auth/login",
            json={"email": f"nobody_{uuid.uuid4().hex[:6]}@example.com", "password": "x"},
            timeout=15,
        )
        assert r.status_code == 401

    def test_register_duplicate_email_fails(self):
        s = requests.Session()
        email = f"dup_{uuid.uuid4().hex[:8]}@example.com"
        first = s.post(
            f"{BASE}/api/auth/register",
            json={"email": email, "password": "PassOne!", "name": "First"},
            timeout=15,
        )
        assert first.status_code == 200
        second = requests.post(
            f"{BASE}/api/auth/register",
            json={"email": email, "password": "PassTwo!", "name": "Second"},
            timeout=15,
        )
        assert second.status_code == 400


# ---------- Admin ----------
class TestAdmin:
    def test_admin_can_list_bookings(self, admin_session):
        r = admin_session.get(f"{BASE}/api/admin/bookings", timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_can_get_stats(self, admin_session):
        r = admin_session.get(f"{BASE}/api/admin/stats", timeout=15)
        assert r.status_code == 200
        data = r.json()
        for key in ("total_bookings", "paid_bookings", "pending_bookings", "total_revenue_php"):
            assert key in data

    def test_admin_can_list_users(self, admin_session):
        r = admin_session.get(f"{BASE}/api/admin/users", timeout=15)
        assert r.status_code == 200
        users = r.json()
        # Head admin must be present
        assert any(u["email"] == ADMIN_EMAIL for u in users)
        # No password hash should ever leak
        for u in users:
            assert "password_hash" not in u

    def test_admin_patch_room_and_revert(self, admin_session, rooms):
        loghouse = next(r for r in rooms if r["room_id"] == "room_loghouse_double")
        original_price = loghouse["price_per_night"]
        new_price = original_price + 1  # tiny reversible bump

        try:
            r = admin_session.patch(
                f"{BASE}/api/admin/rooms/{loghouse['room_id']}",
                json={"price_per_night": new_price},
                timeout=15,
            )
            assert r.status_code == 200, r.text
            assert r.json()["price_per_night"] == new_price

            # Verify via public GET
            g = requests.get(f"{BASE}/api/rooms/{loghouse['room_id']}", timeout=15)
            assert g.json()["price_per_night"] == new_price
        finally:
            # Always revert so subsequent runs and other tests aren't affected
            admin_session.patch(
                f"{BASE}/api/admin/rooms/{loghouse['room_id']}",
                json={"price_per_night": original_price},
                timeout=15,
            )

    def test_admin_patch_missing_room_404(self, admin_session):
        r = admin_session.patch(
            f"{BASE}/api/admin/rooms/room_definitely_missing",
            json={"price_per_night": 1234.0},
            timeout=15,
        )
        assert r.status_code == 404

    def test_non_admin_cannot_patch_room(self):
        # Unauthenticated → 401
        r = requests.patch(
            f"{BASE}/api/admin/rooms/room_loghouse_double",
            json={"price_per_night": 1.0},
            timeout=15,
        )
        assert r.status_code == 401

        # Regular user → 403
        session = requests.Session()
        email = f"user_{uuid.uuid4().hex[:8]}@example.com"
        session.post(
            f"{BASE}/api/auth/register",
            json={"email": email, "password": "UserPass!", "name": "Reg"},
            timeout=15,
        )
        r = session.patch(
            f"{BASE}/api/admin/rooms/room_loghouse_double",
            json={"price_per_night": 1.0},
            timeout=15,
        )
        assert r.status_code == 403


# ---------- Payments (Stripe mocked via MOCK_STRIPE=true) ----------
class TestPayments:
    """These tests require the backend to be running with MOCK_STRIPE=true.
    In CI this is set in the workflow file; locally, `MOCK_STRIPE=true` must be in backend/.env.

    The MOCK_STRIPE runtime-toggle tests live in THIS class (not TestAdmin) so pytest-xdist's
    `--dist loadscope` pins them to the same worker as the payment tests — otherwise the toggle
    could flip the flag off mid-run in a parallel worker and race a concurrent status poll.
    """

    def _fresh_booking(self, rooms):
        loghouse = next(r for r in rooms if r["room_id"] == "room_loghouse_double")
        check_in = (datetime.now(timezone.utc) + timedelta(days=30)).date().isoformat()
        check_out = (datetime.now(timezone.utc) + timedelta(days=31)).date().isoformat()
        r = requests.post(
            f"{BASE}/api/bookings",
            json={
                "room_id": loghouse["room_id"],
                "check_in": check_in,
                "check_out": check_out,
                "guests": 2,
                "guest_name": "TEST_Payments",
                "guest_email": "test_payments@example.com",
                "guest_phone": "09171234567",
                "add_ons": ["karaoke"],
            },
            timeout=15,
        )
        assert r.status_code == 200, r.text
        return r.json()

    def test_checkout_missing_booking_returns_404(self):
        r = requests.post(
            f"{BASE}/api/payments/checkout",
            json={"booking_id": "booking_does_not_exist", "origin_url": "http://localhost:3000"},
            timeout=15,
        )
        assert r.status_code == 404

    def test_status_missing_transaction_returns_404(self):
        r = requests.get(f"{BASE}/api/payments/status/cs_never_existed", timeout=15)
        assert r.status_code == 404

    def test_full_checkout_and_status_flow(self, rooms):
        """Booking → checkout session → status poll flips booking to paid+confirmed."""
        booking = self._fresh_booking(rooms)
        booking_id = booking["booking_id"]

        # 1. Create checkout session
        r = requests.post(
            f"{BASE}/api/payments/checkout",
            json={"booking_id": booking_id, "origin_url": "http://localhost:3000"},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["session_id"].startswith("cs_"), f"Unexpected session_id: {data['session_id']}"
        assert "checkout_url" in data
        session_id = data["session_id"]

        # 2. Poll status — first poll should mark it paid (mock branch)
        r = requests.get(f"{BASE}/api/payments/status/{session_id}", timeout=15)
        assert r.status_code == 200, r.text
        status_data = r.json()
        assert status_data["payment_status"] == "paid"
        assert status_data["status"] == "completed"
        assert status_data["session_id"] == session_id

        # 3. Booking should now be confirmed + paid
        r = requests.get(f"{BASE}/api/bookings/{booking_id}", timeout=15)
        assert r.status_code == 200
        b = r.json()
        assert b["payment_status"] == "paid"
        assert b["booking_status"] == "confirmed"

    def test_quote_checkout_and_status(self):
        """Ad-hoc quote (TB / Customized flow) → checkout session → status poll."""
        r = requests.post(
            f"{BASE}/api/payments/quote-checkout",
            json={
                "amount": 89610.00,
                "currency": "php",
                "description": "Team Building — 3D/2N Package · 30 pax · weekend",
                "customer_email": "quote_test@example.com",
                "origin_url": "http://localhost:3000",
                "metadata": {"flow": "team-building", "package": "3d2n", "pax": "30"},
            },
            timeout=15,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["session_id"].startswith("cs_")
        assert data["checkout_url"].startswith("http")
        session_id = data["session_id"]

        # First status poll marks it paid (mock)
        r = requests.get(f"{BASE}/api/payments/status/{session_id}", timeout=15)
        assert r.status_code == 200
        assert r.json()["payment_status"] == "paid"

    def test_quote_checkout_rejects_zero_amount(self):
        r = requests.post(
            f"{BASE}/api/payments/quote-checkout",
            json={
                "amount": 0,
                "description": "invalid quote",
                "origin_url": "http://localhost:3000",
            },
            timeout=15,
        )
        assert r.status_code == 422  # Pydantic validation

    def test_mock_webhook_marks_transaction_paid(self, rooms):
        """POST /api/webhook/stripe with mocked payload flips the transaction + booking to paid."""
        booking = self._fresh_booking(rooms)
        r = requests.post(
            f"{BASE}/api/payments/checkout",
            json={"booking_id": booking["booking_id"], "origin_url": "http://localhost:3000"},
            timeout=15,
        )
        session_id = r.json()["session_id"]

        # Fire mock webhook
        r = requests.post(
            f"{BASE}/api/webhook/stripe",
            json={"session_id": session_id, "payment_status": "paid", "booking_id": booking["booking_id"]},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "ok"

        # Verify status now reports paid without another Stripe poll
        r = requests.get(f"{BASE}/api/payments/status/{session_id}", timeout=15)
        assert r.status_code == 200
        assert r.json()["payment_status"] == "paid"

        # And the booking is confirmed
        r = requests.get(f"{BASE}/api/bookings/{booking['booking_id']}", timeout=15)
        assert r.json()["booking_status"] == "confirmed"

    def test_mock_webhook_requires_session_id(self):
        r = requests.post(f"{BASE}/api/webhook/stripe", json={}, timeout=15)
        assert r.status_code == 400

    def test_head_admin_can_toggle_mock_stripe(self, admin_session):
        """Only the head admin can flip the runtime override for MOCK_STRIPE.
        Wrapped in try/finally so we always restore the mock-on default — a leaked
        override would race other TestPayments tests running in parallel workers.
        """
        r = admin_session.get(f"{BASE}/api/admin/mock-stripe", timeout=15)
        assert r.status_code == 200
        assert "effective" in r.json()

        try:
            r = admin_session.post(
                f"{BASE}/api/admin/mock-stripe",
                json={"enabled": False},
                timeout=15,
            )
            assert r.status_code == 200
            assert r.json()["runtime_override"] is False
        finally:
            r = admin_session.post(
                f"{BASE}/api/admin/mock-stripe",
                json={"enabled": None},
                timeout=15,
            )
            assert r.status_code == 200
            assert r.json()["runtime_override"] is None

    def test_non_head_admin_cannot_toggle(self):
        """Even other admins (legacy demo admin) can't flip the flag."""
        s = requests.Session()
        r = s.post(
            f"{BASE}/api/auth/login",
            json={"email": "admin@potipotgateway.com", "password": "admin123"},
            timeout=15,
        )
        if r.status_code != 200:
            pytest.skip("Legacy demo admin not present")
        r = s.post(
            f"{BASE}/api/admin/mock-stripe",
            json={"enabled": False},
            timeout=15,
        )
        assert r.status_code == 403
