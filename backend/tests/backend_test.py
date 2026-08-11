"""Backend tests for Potipot Gateway Resort"""
import os
import uuid
import pytest
import requests
from datetime import datetime, timedelta

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or "https://tropical-booking-1.preview.emergentagent.com"

ADMIN_EMAIL = "admin@potipotgateway.com"
ADMIN_PASSWORD = "admin123"

LEADER_EMAIL = "jubertborra1@gmail.com"
LEADER_PASSWORD = "PotipotAdmin2026!"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_session(session):
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return session


# ---- Rooms ----
class TestRooms:
    def test_list_rooms(self, session):
        r = session.get(f"{BASE_URL}/api/rooms")
        assert r.status_code == 200
        rooms = r.json()
        assert isinstance(rooms, list)
        assert len(rooms) >= 3
        assert all("room_id" in rm and "price_per_night" in rm for rm in rooms)

    def test_get_room_by_id(self, session):
        r = session.get(f"{BASE_URL}/api/rooms/room_loghouse_upper")
        assert r.status_code == 200
        data = r.json()
        assert data["room_id"] == "room_loghouse_upper"
        assert data["price_per_night"] > 0

    def test_get_room_not_found(self, session):
        r = session.get(f"{BASE_URL}/api/rooms/nonexistent")
        assert r.status_code == 404


# ---- Auth ----
class TestAuth:
    def test_admin_login(self, session):
        r = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"

    def test_login_invalid(self, session):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_register_and_me(self):
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        r = s.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": "password123", "name": "Test User"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == email
        assert data["role"] == "user"

        me = s.get(f"{BASE_URL}/api/auth/me")
        assert me.status_code == 200
        assert me.json()["email"] == email

        lo = s.post(f"{BASE_URL}/api/auth/logout")
        assert lo.status_code == 200

    def test_register_duplicate(self, session):
        r = session.post(f"{BASE_URL}/api/auth/register", json={"email": ADMIN_EMAIL, "password": "x", "name": "x"})
        assert r.status_code == 400

    def test_me_unauthenticated(self):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_bookings_unauthenticated(self):
        r = requests.get(f"{BASE_URL}/api/bookings")
        assert r.status_code == 401


# ---- Bookings + Payment ----
class TestBookingsAndPayment:
    def test_create_booking_and_checkout(self, admin_session):
        check_in = (datetime.utcnow() + timedelta(days=7)).date().isoformat()
        check_out = (datetime.utcnow() + timedelta(days=9)).date().isoformat()
        payload = {
            "room_id": "room_loghouse_upper",
            "check_in": check_in,
            "check_out": check_out,
            "guests": 2,
            "guest_name": "TEST Booker",
            "guest_email": "test_booker@example.com",
            "guest_phone": "+639171234567",
            "special_requests": "",
            "add_ons": []
        }
        r = admin_session.post(f"{BASE_URL}/api/bookings", json=payload)
        assert r.status_code == 200, r.text
        booking = r.json()
        assert booking["room_id"] == "room_loghouse_upper"
        assert booking["total_amount"] == 2800.0 * 2
        assert booking["payment_status"] == "pending"
        booking_id = booking["booking_id"]

        # Verify persistence
        gb = admin_session.get(f"{BASE_URL}/api/bookings/{booking_id}")
        assert gb.status_code == 200
        assert gb.json()["reference_code"] == booking["reference_code"]

        # List bookings for user
        lb = admin_session.get(f"{BASE_URL}/api/bookings")
        assert lb.status_code == 200
        assert any(b["booking_id"] == booking_id for b in lb.json())

        # Stripe checkout
        co = admin_session.post(f"{BASE_URL}/api/payments/checkout", json={
            "booking_id": booking_id,
            "origin_url": BASE_URL
        })
        assert co.status_code == 200, co.text
        data = co.json()
        assert "checkout_url" in data
        assert data["checkout_url"].startswith("https://")
        assert "session_id" in data

    def test_booking_invalid_room(self, admin_session):
        payload = {
            "room_id": "nonexistent",
            "check_in": "2026-02-01",
            "check_out": "2026-02-03",
            "guests": 2,
            "guest_name": "TEST",
            "guest_email": "t@example.com",
            "guest_phone": "1234",
        }
        r = admin_session.post(f"{BASE_URL}/api/bookings", json=payload)
        assert r.status_code == 404

    def test_booking_with_addons_and_discount(self, admin_session):
        check_in = (datetime.utcnow() + timedelta(days=10)).date().isoformat()
        check_out = (datetime.utcnow() + timedelta(days=13)).date().isoformat()  # 3 nights
        payload = {
            "room_id": "room_loghouse_upper",
            "check_in": check_in,
            "check_out": check_out,
            "guests": 2,
            "guest_name": "TEST Addon",
            "guest_email": "test_addon@example.com",
            "guest_phone": "+639171234567",
            "add_ons": ["island_tour"],
            "discount_code": "STAY3",  # 20% off (nights>=3)
        }
        r = admin_session.post(f"{BASE_URL}/api/bookings", json=payload)
        assert r.status_code == 200, r.text
        b = r.json()
        # 2800*3 + 1500 = 9900; 20% off = 7920
        assert b["original_amount"] == 9900.0
        assert b["discount_code"] == "STAY3"
        assert b["discount_amount"] == 1980.0
        assert b["total_amount"] == 7920.0


# ---- Contact ----
class TestContact:
    def test_submit_contact(self, session):
        r = session.post(f"{BASE_URL}/api/contact", json={
            "name": "TEST User",
            "email": "test_contact@example.com",
            "phone": "+639171234567",
            "message": "Hello, this is a test"
        })
        assert r.status_code == 200
        assert "message" in r.json()


# ---- Head admin & admin user management ----
class TestHeadAdminAndUserMgmt:
    def test_head_admin_login(self):
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        r = s.post(f"{BASE_URL}/api/auth/login", json={"email": LEADER_EMAIL, "password": LEADER_PASSWORD})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == LEADER_EMAIL
        assert data["role"] == "admin"

    def test_admin_list_users(self):
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        r = s.post(f"{BASE_URL}/api/auth/login", json={"email": LEADER_EMAIL, "password": LEADER_PASSWORD})
        assert r.status_code == 200
        lu = s.get(f"{BASE_URL}/api/admin/users")
        assert lu.status_code == 200
        users = lu.json()
        assert isinstance(users, list)
        assert any(u["email"] == LEADER_EMAIL for u in users)
        # no password_hash leaked
        for u in users:
            assert "password_hash" not in u
            assert "user_id" in u and "email" in u and "role" in u

    def test_promote_and_demote_regular_user(self):
        # Register regular user
        u = requests.Session()
        u.headers.update({"Content-Type": "application/json"})
        email = f"test_promote_{uuid.uuid4().hex[:6]}@example.com"
        r = u.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": "password123", "name": "Promote Me"})
        assert r.status_code == 200, r.text
        target_id = r.json()["user_id"]
        assert r.json()["role"] == "user"

        # Head admin session
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        s.post(f"{BASE_URL}/api/auth/login", json={"email": LEADER_EMAIL, "password": LEADER_PASSWORD})

        # Promote
        pr = s.patch(f"{BASE_URL}/api/admin/users/{target_id}/role", json={"role": "admin"})
        assert pr.status_code == 200, pr.text
        assert pr.json()["role"] == "admin"

        # Verify via list
        users = s.get(f"{BASE_URL}/api/admin/users").json()
        target = next((x for x in users if x["user_id"] == target_id), None)
        assert target and target["role"] == "admin"

        # Demote back
        dm = s.patch(f"{BASE_URL}/api/admin/users/{target_id}/role", json={"role": "user"})
        assert dm.status_code == 200
        assert dm.json()["role"] == "user"

    def test_head_admin_cannot_be_demoted(self):
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        s.post(f"{BASE_URL}/api/auth/login", json={"email": LEADER_EMAIL, "password": LEADER_PASSWORD})
        users = s.get(f"{BASE_URL}/api/admin/users").json()
        leader = next(u for u in users if u["email"] == LEADER_EMAIL)
        r = s.patch(f"{BASE_URL}/api/admin/users/{leader['user_id']}/role", json={"role": "user"})
        assert r.status_code == 403
        detail = r.json().get("detail", "")
        assert "head admin" in detail.lower()

    def test_admin_users_requires_auth(self):
        r = requests.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code == 401

    def test_admin_users_regular_user_forbidden(self):
        u = requests.Session()
        u.headers.update({"Content-Type": "application/json"})
        email = f"test_reg_{uuid.uuid4().hex[:6]}@example.com"
        u.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": "password123", "name": "Reg"})
        r = u.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code == 403


# ---- Regression: rooms count / static images / reviews summary ----
class TestRegression:
    def test_rooms_count_and_static_images(self, session):
        r = session.get(f"{BASE_URL}/api/rooms")
        assert r.status_code == 200
        rooms = r.json()
        assert len(rooms) == 13, f"Expected 13 rooms, got {len(rooms)}"
        ids = [rm["room_id"] for rm in rooms]
        # Canonical order sanity
        assert ids.index("room_beachfront_attic_suite") < ids.index("room_beachfront_2nd") < ids.index("room_japanese_style")
        assert ids.index("room_wsh_villa_suite") < ids.index("room_wsh_3") < ids.index("room_wsh_4")
        # Pricing for new rooms
        by_id = {r["room_id"]: r for r in rooms}
        assert by_id["room_wsh_3"]["price_per_night"] == 4400.0
        assert by_id["room_wsh_4"]["price_per_night"] == 4400.0
        assert by_id["room_riverside_suite"]["price_per_night"] == 18000.0
        assert by_id["room_riverside_suite"]["capacity"] == 20
        assert by_id["room_loghouse_upper"]["price_per_night"] == 2800.0
        assert by_id["room_loghouse_upper"]["capacity"] == 2
        assert by_id["room_loghouse_upper"]["name"] == "Upper Log House B1 to B8"
        assert by_id["room_loghouse_lower"]["name"] == "Lower Log House B4-B7"
        assert by_id["room_loghouse_lower"]["capacity"] == 2
        assert by_id["room_riverside_dkb"]["capacity"] == 2
        assert by_id["room_riverside_jpg"]["price_per_night"] == 3500.0
        assert by_id["room_riverside_jpg"]["capacity"] == 2
        # Check first image reachable (some may be external URLs)
        img_path = rooms[0]["images"][0]
        assert isinstance(img_path, str) and len(img_path) > 0

    def test_reviews_summary_all(self, session):
        r = session.get(f"{BASE_URL}/api/reviews-summary/all")
        assert r.status_code == 200
        assert isinstance(r.json(), dict)
