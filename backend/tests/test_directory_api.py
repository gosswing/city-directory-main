"""
Backend tests for Al Ain Visual Directory API.
Covers: health, categories, listings (public/admin), auth, reviews, contact,
search suggestions, tags, and filters.
"""

import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://aain-guide.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@alain-directory.ae"
ADMIN_PASSWORD = "AlAin@2026"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json().get("token")


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ---------- Health ----------
class TestHealth:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert data.get("ok") is True


# ---------- Categories ----------
class TestCategories:
    def test_list_categories_returns_13(self, session):
        r = session.get(f"{API}/categories")
        assert r.status_code == 200
        cats = r.json()
        assert isinstance(cats, list)
        assert len(cats) == 13, f"Expected 13 categories got {len(cats)}: {[c.get('slug') for c in cats]}"
        slugs = {c["slug"] for c in cats}
        for expected in ["places", "restaurants", "shops", "real-estate", "healthcare"]:
            assert expected in slugs


# ---------- Public Listings ----------
class TestPublicListings:
    def test_listings_default_approved_only(self, session):
        r = session.get(f"{API}/listings")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list) and len(items) > 0
        # All should be approved
        for it in items:
            assert it.get("status") == "approved", f"Non-approved leaked: {it.get('name')} -> {it.get('status')}"

    def test_listings_sorted_featured_premium_free(self, session):
        items = session.get(f"{API}/listings").json()
        order = {"featured": 0, "premium": 1, "free": 2}
        prev = -1
        for it in items:
            cur = order.get(it.get("plan", "free"), 3)
            assert cur >= prev, f"Sort violated at {it.get('name')} plan={it.get('plan')}"
            prev = cur

    def test_featured_endpoint(self, session):
        r = session.get(f"{API}/listings/featured")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        for it in items:
            assert it.get("plan") in ("featured", "premium"), f"Bad plan {it.get('plan')}"
            assert it.get("status") == "approved"

    def test_recent_endpoint_sorted_desc(self, session):
        r = session.get(f"{API}/listings/recent")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list) and len(items) > 0
        created = [it.get("created_at", "") for it in items]
        assert created == sorted(created, reverse=True), "recent not sorted desc"

    @pytest.mark.parametrize("query,min_count,must_match_kw", [
        ("biryani", 1, "biryani"),
        ("flat for rent", 1, "flat"),
        ("mobile repair", 1, "mobile"),
        ("Jebel Hafeet", 1, "jebel"),
    ])
    def test_search_queries(self, session, query, min_count, must_match_kw):
        r = session.get(f"{API}/listings", params={"q": query})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= min_count, f"q='{query}' returned {len(items)}"
        # At least one item should reference the keyword somewhere
        blob = " ".join(
            (it.get("name", "") + " " + it.get("description", "") + " " +
             " ".join(it.get("tags", [])) + " " + (it.get("subcategory") or "") + " " +
             (it.get("category") or "")).lower()
            for it in items
        )
        assert must_match_kw in blob, f"Keyword '{must_match_kw}' not present in q='{query}' results"

    def test_biryani_returns_two(self, session):
        # Spec says 2 matching restaurants
        items = session.get(f"{API}/listings", params={"q": "biryani"}).json()
        assert len(items) >= 2, f"Expected >=2 biryani results, got {len(items)}"

    def test_filter_category(self, session):
        items = session.get(f"{API}/listings", params={"category": "restaurants"}).json()
        assert len(items) > 0
        assert all(it.get("category") == "restaurants" for it in items)

    def test_filter_plan(self, session):
        items = session.get(f"{API}/listings", params={"plan": "featured"}).json()
        assert all(it.get("plan") == "featured" for it in items)

    def test_filter_min_rating(self, session):
        items = session.get(f"{API}/listings", params={"min_rating": 4.5}).json()
        assert all(it.get("rating", 0) >= 4.5 for it in items)

    def test_filter_area(self, session):
        # find an area in use first
        all_items = session.get(f"{API}/listings").json()
        area = next((it.get("area") for it in all_items if it.get("area")), None)
        assert area, "No area found in seed data"
        items = session.get(f"{API}/listings", params={"area": area}).json()
        assert len(items) > 0
        assert all(it.get("area") == area for it in items)

    def test_by_category_valid_slug(self, session):
        # Spec mentions aain-guide which doesn't exist; test real category
        r = session.get(f"{API}/listings/by-category/restaurants")
        assert r.status_code == 200
        items = r.json()
        assert len(items) > 0
        assert all(it.get("category") == "restaurants" for it in items)

    def test_by_category_unknown_returns_empty(self, session):
        r = session.get(f"{API}/listings/by-category/aain-guide")
        assert r.status_code == 200
        assert r.json() == []

    def test_listing_detail_and_404(self, session):
        items = session.get(f"{API}/listings").json()
        lid = items[0]["id"]
        r = session.get(f"{API}/listings/{lid}")
        assert r.status_code == 200
        assert r.json()["id"] == lid
        r2 = session.get(f"{API}/listings/non-existent-id-xyz")
        assert r2.status_code == 404

    def test_nearby_excludes_self(self, session):
        items = session.get(f"{API}/listings").json()
        # Find listing with area
        target = next((it for it in items if it.get("area")), None)
        assert target, "Need a listing with area"
        r = session.get(f"{API}/listings/{target['id']}/nearby")
        assert r.status_code == 200
        nb = r.json()
        ids = [it["id"] for it in nb]
        assert target["id"] not in ids
        # Same area
        for it in nb:
            assert it.get("area") == target.get("area")


# ---------- Public Submission ----------
class TestPublicSubmission:
    def test_submit_creates_pending(self, session):
        payload = {
            "type": "business",
            "name": "TEST_Public Submission Co",
            "category": "services",
            "description": "test pending submission",
            "area": "Al Jimi",
        }
        r = session.post(f"{API}/listings/submit", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert data.get("ok") is True
        assert "id" in data
        new_id = data["id"]
        # Should NOT appear in default public listings
        public = session.get(f"{API}/listings").json()
        assert new_id not in [it["id"] for it in public], "Pending leaked to public listings"
        # Should be retrievable by direct GET (regardless of status)
        det = session.get(f"{API}/listings/{new_id}")
        assert det.status_code == 200
        assert det.json()["status"] == "pending"


# ---------- Auth ----------
class TestAuth:
    def test_login_valid(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and isinstance(data["token"], str)
        assert data["email"] == ADMIN_EMAIL.lower()
        assert data.get("role") == "admin"

    def test_login_invalid(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
        assert r.status_code == 401

    def test_me_with_bearer(self, session, admin_token):
        r = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == ADMIN_EMAIL.lower()

    def test_me_without_auth(self, session):
        # Use fresh session without cookies/headers
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401


# ---------- Admin authorization ----------
class TestAdminAuthRequired:
    @pytest.mark.parametrize("method,path,body", [
        ("POST", "/listings", {"name": "x", "category": "services"}),
        ("PATCH", "/listings/some-id", {"status": "approved"}),
        ("DELETE", "/listings/some-id", None),
        ("GET", "/admin/stats", None),
        ("GET", "/admin/listings", None),
        ("GET", "/contact", None),
        ("POST", "/categories", {"slug": "x", "name": "X"}),
        ("DELETE", "/categories/some-id", None),
    ])
    def test_requires_auth(self, method, path, body):
        # Use fresh requests (no shared headers)
        r = requests.request(method, f"{API}{path}", json=body)
        assert r.status_code == 401, f"{method} {path} expected 401 got {r.status_code}"


# ---------- Admin CRUD flow ----------
class TestAdminCRUD:
    def test_stats(self, session, admin_headers):
        r = session.get(f"{API}/admin/stats", headers=admin_headers)
        assert r.status_code == 200
        data = r.json()
        for k in ("total_listings", "pending", "approved", "premium", "featured", "messages", "reviews"):
            assert k in data
            assert isinstance(data[k], int)
        assert data["total_listings"] >= data["approved"]

    def test_admin_pending_listings(self, session, admin_headers):
        # Create a public submission first to ensure pending exists
        session.post(f"{API}/listings/submit", json={
            "name": "TEST_Pending Item", "category": "services", "type": "business"
        })
        r = session.get(f"{API}/admin/listings", params={"status": "pending"}, headers=admin_headers)
        assert r.status_code == 200
        items = r.json()
        assert all(it.get("status") == "pending" for it in items)
        assert len(items) >= 1

    def test_create_patch_delete_flow(self, session, admin_headers):
        # CREATE via admin (auto-approved)
        create = {
            "name": "TEST_AdminCreated Service",
            "category": "services",
            "type": "business",
            "description": "admin created",
            "plan": "free",
            "area": "Al Jimi",
        }
        r = session.post(f"{API}/listings", json=create, headers=admin_headers)
        assert r.status_code == 200, r.text
        created = r.json()
        lid = created["id"]
        assert created["status"] == "approved"
        # Verify it appears in public listings (approved)
        public_ids = [it["id"] for it in session.get(f"{API}/listings").json()]
        assert lid in public_ids

        # PATCH name + status
        r2 = session.patch(f"{API}/listings/{lid}", json={"name": "TEST_AdminCreated Service Updated"}, headers=admin_headers)
        assert r2.status_code == 200
        assert r2.json()["name"] == "TEST_AdminCreated Service Updated"

        # DELETE
        r3 = session.delete(f"{API}/listings/{lid}", headers=admin_headers)
        assert r3.status_code == 200
        # Verify gone
        assert session.get(f"{API}/listings/{lid}").status_code == 404

    def test_pending_to_approved_flow(self, session, admin_headers):
        # Submit pending
        sub = session.post(f"{API}/listings/submit", json={
            "name": "TEST_Pending To Approved",
            "category": "services",
            "type": "business",
            "area": "Al Jimi",
        }).json()
        lid = sub["id"]
        # Not in public
        public_ids = [it["id"] for it in session.get(f"{API}/listings").json()]
        assert lid not in public_ids
        # Approve via PATCH
        r = session.patch(f"{API}/listings/{lid}", json={"status": "approved"}, headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["status"] == "approved"
        # Now in public
        public_ids = [it["id"] for it in session.get(f"{API}/listings").json()]
        assert lid in public_ids
        # Cleanup
        session.delete(f"{API}/listings/{lid}", headers=admin_headers)


# ---------- Reviews ----------
class TestReviews:
    def test_create_review_updates_listing(self, session):
        items = session.get(f"{API}/listings").json()
        lid = items[0]["id"]
        review = {"listing_id": lid, "author": "TEST_Reviewer", "rating": 5, "comment": "great"}
        r = session.post(f"{API}/reviews", json=review)
        assert r.status_code == 200
        # Fetch reviews and ensure ours is persisted
        rev_list = session.get(f"{API}/reviews", params={"listing_id": lid}).json()
        assert any(rv.get("author") == "TEST_Reviewer" for rv in rev_list)
        # Listing aggregated rating/review_count should match the actual reviews aggregate
        after = session.get(f"{API}/listings/{lid}").json()
        actual_count = len(rev_list)
        actual_avg = round(sum(rv["rating"] for rv in rev_list) / actual_count, 1)
        assert after["review_count"] == actual_count
        assert after["rating"] == actual_avg

    def test_invalid_rating(self, session):
        items = session.get(f"{API}/listings").json()
        lid = items[0]["id"]
        r = session.post(f"{API}/reviews", json={"listing_id": lid, "author": "x", "rating": 9})
        assert r.status_code == 400


# ---------- Contact ----------
class TestContact:
    def test_create_and_admin_list(self, session, admin_headers):
        payload = {
            "name": "TEST_Contact User",
            "email": "test@example.com",
            "subject": "Test",
            "message": "hello world",
        }
        r = session.post(f"{API}/contact", json=payload)
        assert r.status_code == 200
        # Admin GET
        r2 = session.get(f"{API}/contact", headers=admin_headers)
        assert r2.status_code == 200
        msgs = r2.json()
        assert any(m.get("name") == "TEST_Contact User" for m in msgs)


# ---------- Search Suggest ----------
class TestSuggest:
    def test_suggest_returns_max_8(self, session):
        r = session.get(f"{API}/search/suggest", params={"q": "a"})
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) <= 8

    def test_suggest_relevant(self, session):
        r = session.get(f"{API}/search/suggest", params={"q": "biryani"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 1


# ---------- Tags ----------
class TestTags:
    def test_tags_aggregation(self, session):
        r = session.get(f"{API}/tags")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list) and len(items) > 0
        for it in items[:3]:
            assert "tag" in it and "count" in it
            assert isinstance(it["count"], int) and it["count"] > 0
