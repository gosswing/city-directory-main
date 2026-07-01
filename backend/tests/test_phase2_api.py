"""Phase 2 backend tests - Al Ain Visual Directory.

Covers:
- Object storage uploads (POST /api/uploads/image, GET /api/files/{path})
- Business owner self-signup, login, /business/me, /business/listings
- Owner submit, owner-only PATCH (with field whitelist enforcement)
- Admin endpoint protection vs. owner tokens
- Stripe checkout via emergentintegrations
"""
import io
import os
import uuid
import struct
import zlib

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://aain-guide.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@alain-directory.ae"
ADMIN_PASSWORD = "AlAin@2026"

TEST_PREFIX = "TEST_PHASE2_"


# ---------- helpers ----------
def _make_png(width: int = 4, height: int = 4) -> bytes:
    """Build a tiny but valid PNG (no external deps)."""
    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff))
    sig = b"\x89PNG\r\n\x1a\n"
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)  # 8-bit RGB
    raw = b"".join(b"\x00" + b"\xff\x00\x00" * width for _ in range(height))  # red pixels w/ filter byte
    idat = zlib.compress(raw)
    return sig + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


# ---------- fixtures ----------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Accept": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json()["token"]


@pytest.fixture(scope="session")
def owner_creds():
    return {
        "email": f"{TEST_PREFIX.lower()}{uuid.uuid4().hex[:8]}@example.com",
        "password": "test1234",
        "name": f"{TEST_PREFIX}Owner",
        "business_name": f"{TEST_PREFIX}Biz",
        "phone": "+971500000000",
    }


@pytest.fixture(scope="session")
def owner_token(session, owner_creds):
    r = session.post(f"{API}/business/register", json=owner_creds)
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def owner_headers(owner_token):
    return {"Authorization": f"Bearer {owner_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def owner2_creds():
    return {
        "email": f"{TEST_PREFIX.lower()}{uuid.uuid4().hex[:8]}@example.com",
        "password": "test1234",
        "name": f"{TEST_PREFIX}Owner2",
    }


@pytest.fixture(scope="session")
def owner2_token(session, owner2_creds):
    r = session.post(f"{API}/business/register", json=owner2_creds)
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="session")
def owner2_headers(owner2_token):
    return {"Authorization": f"Bearer {owner2_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def owned_listing_id(session, owner_token, owner_headers):
    """Create one owned listing for the test session (works across xdist workers)."""
    payload = _new_listing_payload("fixture")
    r = session.post(f"{API}/listings/submit", json=payload,
                     headers={"Authorization": f"Bearer {owner_token}"})
    assert r.status_code == 200, r.text
    return r.json()["id"]


# ====================================================================
# Object Storage
# ====================================================================
class TestUploads:
    def test_upload_png_and_fetch(self, session):
        png = _make_png()
        files = {"file": (f"{TEST_PREFIX}sample.png", png, "image/png")}
        r = session.post(f"{API}/uploads/image", files=files)
        assert r.status_code == 200, r.text
        body = r.json()
        for k in ("id", "path", "relative_url", "url"):
            assert k in body, f"missing key {k}"
        assert body["relative_url"].startswith("/api/files/")
        # Fetch through relative_url
        rel = body["relative_url"]
        g = session.get(f"{BASE_URL}{rel}")
        assert g.status_code == 200
        assert g.headers.get("content-type", "").startswith("image/")
        assert g.content[:8] == b"\x89PNG\r\n\x1a\n"

    def test_upload_rejects_oversize(self, session):
        big = b"\x89PNG\r\n\x1a\n" + b"0" * (5 * 1024 * 1024 + 100)
        files = {"file": (f"{TEST_PREFIX}big.png", big, "image/png")}
        r = session.post(f"{API}/uploads/image", files=files)
        assert r.status_code == 400, r.text

    def test_upload_rejects_non_image(self, session):
        files = {"file": (f"{TEST_PREFIX}bad.txt", b"hello", "text/plain")}
        r = session.post(f"{API}/uploads/image", files=files)
        assert r.status_code == 400, r.text

    def test_files_unknown_path_404(self, session):
        r = session.get(f"{API}/files/does/not/exist-{uuid.uuid4().hex}.png")
        assert r.status_code == 404


# ====================================================================
# Business owner auth
# ====================================================================
class TestBusinessAuth:
    def test_register_returns_token(self, session, owner_token):
        assert isinstance(owner_token, str) and len(owner_token) > 20

    def test_register_duplicate_email_400(self, session, owner_creds):
        r = session.post(f"{API}/business/register", json=owner_creds)
        assert r.status_code == 400, r.text

    def test_register_short_password_400(self, session):
        bad = {
            "email": f"{TEST_PREFIX.lower()}{uuid.uuid4().hex[:8]}@example.com",
            "password": "abc",
            "name": "x",
        }
        r = session.post(f"{API}/business/register", json=bad)
        assert r.status_code == 400, r.text

    def test_login_valid(self, session, owner_creds):
        r = session.post(f"{API}/business/login", json={
            "email": owner_creds["email"], "password": owner_creds["password"]
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and data["email"] == owner_creds["email"].lower()

    def test_login_invalid_401(self, session, owner_creds):
        r = session.post(f"{API}/business/login", json={
            "email": owner_creds["email"], "password": "wrongpass"
        })
        assert r.status_code == 401

    def test_me_without_token_401(self, session):
        r = session.get(f"{API}/business/me", headers={})
        assert r.status_code == 401

    def test_me_with_bearer(self, session, owner_headers, owner_creds):
        r = session.get(f"{API}/business/me", headers=owner_headers)
        assert r.status_code == 200, r.text
        assert r.json()["email"] == owner_creds["email"].lower()


# ====================================================================
# Listings: public submit + owner submit + owner CRUD
# ====================================================================
def _new_listing_payload(name_suffix: str = "biz") -> dict:
    return {
        "type": "business",
        "name": f"{TEST_PREFIX}{name_suffix}_{uuid.uuid4().hex[:6]}",
        "category": "Restaurants",
        "subcategory": "Indian",
        "description": "Phase2 listing",
        "short_description": "short",
        "tags": ["phase2"],
        "area": "Central Al Ain",
        "address": "Test address",
        "phone": "+971500000000",
    }


class TestOwnerListings:
    def test_public_submit_without_auth_no_owner(self, session):
        payload = _new_listing_payload("public")
        r = session.post(f"{API}/listings/submit", json=payload)
        assert r.status_code == 200, r.text
        lid = r.json()["id"]
        # Find via admin endpoint
        # (We won't expose admin token here; just store id for later cleanup via admin fixture in another test)
        TestOwnerListings._public_lid = lid

    def test_public_submit_with_owner_token_sets_owner(self, session, owner_headers, owner_token, owned_listing_id):
        # Verify the fixture-created owned listing surfaces under /business/listings
        m = session.get(f"{API}/business/listings", headers=owner_headers)
        assert m.status_code == 200
        match = [d for d in m.json() if d["id"] == owned_listing_id]
        assert match, "owned listing not found via /business/listings"
        match = match[0]
        assert match.get("status") == "pending"
        assert match.get("plan") == "free"
        assert match.get("owner_id")

    def test_business_listings_filters_by_owner(self, session, owner_headers, owner2_headers):
        r1 = session.get(f"{API}/business/listings", headers=owner_headers)
        r2 = session.get(f"{API}/business/listings", headers=owner2_headers)
        assert r1.status_code == 200 and r2.status_code == 200
        owner1_ids = {d["id"] for d in r1.json()}
        owner2_ids = {d["id"] for d in r2.json()}
        assert owner1_ids.isdisjoint(owner2_ids), "owners should not see each other's listings"

    def test_patch_own_listing_succeeds(self, session, owner_headers, owned_listing_id):
        r = session.patch(f"{API}/business/listings/{owned_listing_id}",
                          json={"description": "Updated by owner"},
                          headers=owner_headers)
        assert r.status_code == 200, r.text
        assert r.json()["description"] == "Updated by owner"

    def test_patch_other_owner_listing_403(self, session, owner2_headers, owned_listing_id):
        r = session.patch(f"{API}/business/listings/{owned_listing_id}",
                          json={"description": "Hacked"},
                          headers=owner2_headers)
        assert r.status_code == 403, r.text

    def test_patch_missing_listing_404(self, session, owner_headers):
        r = session.patch(f"{API}/business/listings/{uuid.uuid4().hex}",
                          json={"description": "x"}, headers=owner_headers)
        assert r.status_code == 404, r.text

    def test_owner_cannot_change_status_or_plan(self, session, owner_headers, owned_listing_id):
        # Send forbidden fields - they should be silently ignored
        r = session.patch(
            f"{API}/business/listings/{owned_listing_id}",
            json={"description": "again", "status": "approved", "plan": "featured"},
            headers=owner_headers,
        )
        assert r.status_code == 200, r.text
        doc = r.json()
        assert doc.get("status") == "pending", f"status escalated to {doc.get('status')}"
        assert doc.get("plan") == "free", f"plan escalated to {doc.get('plan')}"


# ====================================================================
# Admin endpoint protection
# ====================================================================
class TestAdminGuardAgainstOwner:
    def test_admin_patch_rejects_owner_token(self, session, owner_headers, owned_listing_id):
        r = session.patch(f"{API}/listings/{owned_listing_id}",
                          json={"status": "approved"},
                          headers=owner_headers)
        # Should be 401 (invalid admin token) or 403
        assert r.status_code in (401, 403), f"got {r.status_code}: {r.text}"

    def test_admin_delete_rejects_owner_token(self, session, owner_headers, owned_listing_id):
        r = session.delete(f"{API}/listings/{owned_listing_id}", headers=owner_headers)
        assert r.status_code in (401, 403)

    def test_admin_list_rejects_owner_token(self, session, owner_headers):
        r = session.get(f"{API}/admin/listings", headers=owner_headers)
        assert r.status_code in (401, 403)


# ====================================================================
# Payments
# ====================================================================
class TestPayments:
    def test_plans_returns_two(self, session):
        r = session.get(f"{API}/payments/plans")
        assert r.status_code == 200
        plans = r.json()
        ids = {p["id"]: p for p in plans}
        assert "premium" in ids and "featured" in ids
        assert ids["premium"]["amount"] == 99.0
        assert ids["premium"]["currency"].lower() == "aed"
        assert ids["featured"]["amount"] == 249.0
        assert ids["featured"]["currency"].lower() == "aed"

    def test_checkout_session_requires_auth(self, session):
        r = session.post(f"{API}/payments/checkout/session",
                         json={"listing_id": "xxx", "plan": "premium",
                               "origin_url": "https://example.com"})
        assert r.status_code == 401

    def test_checkout_invalid_plan_400(self, session, owner_headers, owned_listing_id):
        r = session.post(f"{API}/payments/checkout/session",
                         json={"listing_id": owned_listing_id, "plan": "gold",
                               "origin_url": "https://example.com"},
                         headers=owner_headers)
        # Literal validation -> 422, or backend's own 400
        assert r.status_code in (400, 422), r.text

    def test_checkout_unknown_listing_404(self, session, owner_headers):
        r = session.post(f"{API}/payments/checkout/session",
                         json={"listing_id": uuid.uuid4().hex, "plan": "premium",
                               "origin_url": "https://example.com"},
                         headers=owner_headers)
        assert r.status_code == 404, r.text

    def test_checkout_others_listing_403(self, session, owner2_headers, owned_listing_id):
        r = session.post(f"{API}/payments/checkout/session",
                         json={"listing_id": owned_listing_id, "plan": "premium",
                               "origin_url": "https://example.com"},
                         headers=owner2_headers)
        assert r.status_code == 403, r.text

    def test_checkout_own_listing_premium(self, session, owner_headers, owned_listing_id):
        r = session.post(f"{API}/payments/checkout/session",
                         json={"listing_id": owned_listing_id, "plan": "premium",
                               "origin_url": "https://example.com"},
                         headers=owner_headers)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "url" in body and "session_id" in body
        assert body["url"].startswith("http")
        # status check immediately after creation
        r2 = session.get(f"{API}/payments/checkout/status/{body['session_id']}")
        assert r2.status_code == 200, r2.text
        data = r2.json()
        assert data.get("listing_id") == owned_listing_id
        # Stripe-reported status string present
        assert isinstance(data.get("payment_status"), str)

    def test_webhook_invalid_signature_returns_200(self, session):
        r = session.post(f"{API}/webhook/stripe",
                         data=b'{"id":"evt_test","type":"checkout.session.completed"}',
                         headers={"Stripe-Signature": "t=1,v1=invalid",
                                  "Content-Type": "application/json"})
        # Spec: webhook should not crash, returns 200 even on invalid sig
        assert r.status_code == 200, r.text


# ====================================================================
# Cleanup
# ====================================================================
class TestZCleanup:
    """Best-effort cleanup of TEST_PHASE2_ data via admin."""

    def test_cleanup(self, session, admin_token):
        headers = {"Authorization": f"Bearer {admin_token}"}
        # delete any test listings
        r = session.get(f"{API}/admin/listings", headers=headers)
        if r.status_code != 200:
            pytest.skip("admin not reachable")
        for d in r.json():
            if d.get("name", "").startswith(TEST_PREFIX):
                session.delete(f"{API}/listings/{d['id']}", headers=headers)
        # also cover pending status filter
        r2 = session.get(f"{API}/admin/listings?status=pending", headers=headers)
        if r2.status_code == 200:
            for d in r2.json():
                if d.get("name", "").startswith(TEST_PREFIX):
                    session.delete(f"{API}/listings/{d['id']}", headers=headers)
        # Note: business_users and payment_transactions cleanup skipped (no admin endpoint).
