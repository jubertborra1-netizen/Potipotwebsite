"""Regression tests for menu items CRUD.

Public list is always visible. CRUD requires admin cookie session.
"""
import os
import pytest
import requests

BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "jubertborra1@gmail.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "PotipotAdmin2026!")


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(
        f"{BASE}/api/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        timeout=15,
    )
    assert r.status_code == 200, r.text
    return s


class TestMenuPublic:
    def test_list_menu_items_grouped(self):
        r = requests.get(f"{BASE}/api/menu-items", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        # Should have restaurant/meals/bar tabs after seeding
        assert "restaurant" in data
        assert "meals" in data
        assert "bar" in data
        assert data["restaurant"]["label"] == "Restaurant"
        # Each tab has non-empty sections
        for tab_key in ("restaurant", "meals", "bar"):
            sections = data[tab_key]["sections"]
            assert isinstance(sections, list) and len(sections) > 0
            for sec in sections:
                assert "title" in sec and "items" in sec
                for it in sec["items"]:
                    assert it["name"] and it["price"] >= 0 and it["item_id"]


class TestMenuAdminCrud:
    def test_create_patch_delete_menu_item(self, admin_session):
        # 1. Create
        r = admin_session.post(
            f"{BASE}/api/admin/menu-items",
            json={"tab": "bar", "section": "Test Section", "name": "Test Cocktail", "price": 199},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        item = r.json()
        assert item["tab"] == "bar" and item["price"] == 199
        item_id = item["item_id"]

        # 2. It appears in public list
        r = requests.get(f"{BASE}/api/menu-items", timeout=15)
        all_names = [i["name"] for s in r.json()["bar"]["sections"] for i in s["items"]]
        assert "Test Cocktail" in all_names

        # 3. Patch price
        r = admin_session.patch(
            f"{BASE}/api/admin/menu-items/{item_id}",
            json={"price": 249},
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json()["price"] == 249

        # 4. Delete
        r = admin_session.delete(f"{BASE}/api/admin/menu-items/{item_id}", timeout=15)
        assert r.status_code == 200
        assert r.json()["deleted"] is True

        # 5. Public list no longer contains it
        r = requests.get(f"{BASE}/api/menu-items", timeout=15)
        all_names = [i["name"] for s in r.json()["bar"]["sections"] for i in s["items"]]
        assert "Test Cocktail" not in all_names

    def test_create_rejects_bad_tab(self, admin_session):
        r = admin_session.post(
            f"{BASE}/api/admin/menu-items",
            json={"tab": "not-a-tab", "section": "x", "name": "y", "price": 1},
            timeout=15,
        )
        assert r.status_code == 400

    def test_patch_missing_item_returns_404(self, admin_session):
        r = admin_session.patch(
            f"{BASE}/api/admin/menu-items/menu_does_not_exist",
            json={"price": 100},
            timeout=15,
        )
        assert r.status_code == 404

    def test_delete_missing_item_returns_404(self, admin_session):
        r = admin_session.delete(
            f"{BASE}/api/admin/menu-items/menu_does_not_exist",
            timeout=15,
        )
        assert r.status_code == 404

    def test_unauthenticated_cannot_create(self):
        r = requests.post(
            f"{BASE}/api/admin/menu-items",
            json={"tab": "bar", "section": "x", "name": "y", "price": 1},
            timeout=15,
        )
        # 401 (no cookie) or 403 (non-admin) — both indicate protection
        assert r.status_code in (401, 403)
