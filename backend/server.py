from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Query, UploadFile, File, Header
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, EmailStr
import requests as _requests

# ---------- Setup ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@alain-directory.ae")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "AlAin@2026")
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "")
APP_NAME = os.environ.get("APP_NAME", "alain-directory")
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
_storage_key: Optional[str] = None

# Plan pricing in AED (server-side fixed, never trust frontend)
PLAN_PRICES = {
    "premium": {"amount": 99.0, "currency": "aed", "label": "Premium · 30 days"},
    "featured": {"amount": 249.0, "currency": "aed", "label": "Featured · 30 days"},
}

app = FastAPI(title="Al Ain Visual Directory API")
api = APIRouter(prefix="/api")


# ---------- Helpers ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(hours=12),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_admin(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.admin_users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ---------- Models ----------
class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class Listing(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: Literal["business", "place", "restaurant", "real_estate"] = "business"
    name: str
    category: str
    subcategory: Optional[str] = None
    description: str = ""
    short_description: Optional[str] = ""
    tags: List[str] = []
    area: Optional[str] = None
    address: Optional[str] = ""
    lat: Optional[float] = None
    lng: Optional[float] = None
    maps_url: Optional[str] = ""
    phone: Optional[str] = ""
    whatsapp: Optional[str] = ""
    email: Optional[str] = ""
    website: Optional[str] = ""
    logo: Optional[str] = ""
    cover_photo: Optional[str] = ""
    gallery: List[str] = []
    opening_hours: Optional[str] = ""
    price_range: Optional[str] = ""
    plan: Literal["free", "premium", "featured"] = "free"
    rating: float = 0.0
    review_count: int = 0
    status: Literal["pending", "approved", "rejected"] = "approved"
    services: List[str] = []
    products: List[str] = []
    dishes: List[str] = []
    cuisine: Optional[str] = None
    entry_fee: Optional[str] = None
    best_time: Optional[str] = None
    # real estate
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    price: Optional[float] = None
    offer: Optional[str] = ""
    owner_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ListingCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    type: str = "business"
    name: str
    category: str
    subcategory: Optional[str] = None
    description: Optional[str] = ""
    short_description: Optional[str] = ""
    tags: List[str] = []
    area: Optional[str] = None
    address: Optional[str] = ""
    lat: Optional[float] = None
    lng: Optional[float] = None
    maps_url: Optional[str] = ""
    phone: Optional[str] = ""
    whatsapp: Optional[str] = ""
    email: Optional[str] = ""
    website: Optional[str] = ""
    logo: Optional[str] = ""
    cover_photo: Optional[str] = ""
    gallery: List[str] = []
    opening_hours: Optional[str] = ""
    price_range: Optional[str] = ""
    plan: str = "free"
    services: List[str] = []
    products: List[str] = []
    dishes: List[str] = []
    cuisine: Optional[str] = None
    entry_fee: Optional[str] = None
    best_time: Optional[str] = None
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    price: Optional[float] = None
    offer: Optional[str] = ""


class ListingUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    tags: Optional[List[str]] = None
    area: Optional[str] = None
    address: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    maps_url: Optional[str] = None
    phone: Optional[str] = None
    whatsapp: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    logo: Optional[str] = None
    cover_photo: Optional[str] = None
    gallery: Optional[List[str]] = None
    opening_hours: Optional[str] = None
    price_range: Optional[str] = None
    plan: Optional[str] = None
    status: Optional[str] = None
    services: Optional[List[str]] = None
    products: Optional[List[str]] = None
    dishes: Optional[List[str]] = None
    cuisine: Optional[str] = None
    entry_fee: Optional[str] = None
    best_time: Optional[str] = None
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    price: Optional[float] = None
    offer: Optional[str] = None


class Review(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    listing_id: str
    author: str
    rating: float
    comment: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ReviewCreate(BaseModel):
    listing_id: str
    author: str
    rating: float
    comment: str = ""


class ContactMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: Optional[str] = ""
    subject: Optional[str] = ""
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ContactCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = ""
    subject: Optional[str] = ""
    message: str


class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    slug: str
    name: str
    icon: str = ""
    image: str = ""
    description: str = ""
    order: int = 0


class CategoryCreate(BaseModel):
    slug: str
    name: str
    icon: str = ""
    image: str = ""
    description: str = ""
    order: int = 0


# ---------- Utilities ----------
def to_doc(obj: BaseModel) -> dict:
    d = obj.model_dump()
    if "created_at" in d and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    return d


def from_doc(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    return doc


PLAN_ORDER = {"featured": 0, "premium": 1, "free": 2}


def sort_listings(listings: list, sort: str = "relevance") -> list:
    if sort == "rating":
        return sorted(listings, key=lambda x: (-x.get("rating", 0), PLAN_ORDER.get(x.get("plan", "free"), 3)))
    if sort == "newest":
        return sorted(listings, key=lambda x: x.get("created_at", ""), reverse=True)
    if sort == "featured":
        return sorted(listings, key=lambda x: PLAN_ORDER.get(x.get("plan", "free"), 3))
    # relevance: featured first then premium then free, then rating
    return sorted(listings, key=lambda x: (PLAN_ORDER.get(x.get("plan", "free"), 3), -x.get("rating", 0)))


# ---------- Auth endpoints ----------
@api.post("/auth/login")
async def admin_login(payload: AdminLogin, response: Response):
    email = payload.email.lower().strip()
    user = await db.admin_users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"])
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=43200,
        path="/",
    )
    return {"id": user["id"], "email": user["email"], "name": user.get("name", "Admin"), "role": "admin", "token": token}


@api.post("/auth/logout")
async def admin_logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def auth_me(current=Depends(get_current_admin)):
    return current


# ---------- Categories ----------
@api.get("/categories")
async def list_categories():
    docs = await db.categories.find({}, {"_id": 0}).sort("order", 1).to_list(1000)
    return docs


@api.post("/categories")
async def create_category(payload: CategoryCreate, current=Depends(get_current_admin)):
    cat = Category(**payload.model_dump())
    await db.categories.insert_one(cat.model_dump())
    return cat


@api.delete("/categories/{cat_id}")
async def delete_category(cat_id: str, current=Depends(get_current_admin)):
    res = await db.categories.delete_one({"id": cat_id})
    return {"deleted": res.deleted_count}


# ---------- Tags ----------
@api.get("/tags")
async def list_tags():
    # collect distinct tags from approved listings
    pipeline = [
        {"$match": {"status": "approved"}},
        {"$unwind": "$tags"},
        {"$group": {"_id": "$tags", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 80},
    ]
    docs = await db.listings.aggregate(pipeline).to_list(200)
    return [{"tag": d["_id"], "count": d["count"]} for d in docs]


# ---------- Listings ----------
@api.get("/listings")
async def get_listings(
    q: Optional[str] = None,
    type: Optional[str] = None,
    category: Optional[str] = None,
    area: Optional[str] = None,
    plan: Optional[str] = None,
    min_rating: Optional[float] = None,
    price_range: Optional[str] = None,
    status: str = "approved",
    sort: str = "relevance",
    limit: int = 60,
):
    filt: dict = {}
    if status:
        filt["status"] = status
    if type:
        filt["type"] = type
    if category:
        filt["category"] = category
    if area:
        filt["area"] = area
    if plan:
        filt["plan"] = plan
    if min_rating is not None:
        filt["rating"] = {"$gte": min_rating}
    if price_range:
        filt["price_range"] = price_range
    if q:
        SEARCH_FIELDS = [
            "name", "description", "short_description", "category", "subcategory",
            "area", "tags", "services", "products", "dishes", "cuisine", "property_type",
        ]
        # Escape regex special chars per token, then require ALL tokens to match across fields
        import re as _re
        tokens = [t for t in q.split() if t.strip()]
        if tokens:
            filt["$and"] = [
                {"$or": [{f: {"$regex": _re.escape(t), "$options": "i"}} for f in SEARCH_FIELDS]}
                for t in tokens
            ]
    docs = await db.listings.find(filt, {"_id": 0}).limit(limit * 2).to_list(limit * 2)
    docs = sort_listings(docs, sort)[:limit]
    return docs


@api.get("/listings/featured")
async def get_featured(limit: int = 8):
    docs = await db.listings.find({"status": "approved", "plan": {"$in": ["featured", "premium"]}}, {"_id": 0}).to_list(200)
    docs = sort_listings(docs, "relevance")[:limit]
    return docs


@api.get("/listings/recent")
async def get_recent(limit: int = 8):
    docs = await db.listings.find({"status": "approved"}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return docs


@api.get("/listings/by-category/{category}")
async def by_category(category: str, limit: int = 24):
    docs = await db.listings.find({"status": "approved", "category": category}, {"_id": 0}).to_list(limit * 2)
    return sort_listings(docs, "relevance")[:limit]


@api.get("/listings/{listing_id}")
async def get_listing(listing_id: str):
    doc = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Listing not found")
    return doc


@api.get("/listings/{listing_id}/nearby")
async def get_nearby(listing_id: str, limit: int = 6):
    base = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not base:
        raise HTTPException(status_code=404, detail="Listing not found")
    area = base.get("area")
    filt = {"status": "approved", "id": {"$ne": listing_id}}
    if area:
        filt["area"] = area
    docs = await db.listings.find(filt, {"_id": 0}).limit(limit * 2).to_list(limit * 2)
    return sort_listings(docs, "relevance")[:limit]


@api.post("/listings")
async def create_listing(payload: ListingCreate, current=Depends(get_current_admin)):
    listing = Listing(**payload.model_dump(), status="approved")
    doc = to_doc(listing)
    await db.listings.insert_one(doc)
    return from_doc(doc)


@api.post("/listings/submit")
async def submit_listing(request: Request, payload: ListingCreate):
    # Public submission - always pending, force plan to free
    data = payload.model_dump()
    data["status"] = "pending"
    data["plan"] = "free"
    # Associate owner if a valid owner token is present
    token = request.cookies.get("owner_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if token:
        try:
            payload_jwt = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            if payload_jwt.get("role") == "owner":
                data["owner_id"] = payload_jwt.get("sub")
        except Exception:
            pass
    listing = Listing(**data)
    doc = to_doc(listing)
    await db.listings.insert_one(doc)
    return {"ok": True, "id": listing.id, "message": "Your listing has been submitted for review. Our team will contact you soon."}


@api.patch("/listings/{listing_id}")
async def update_listing(listing_id: str, payload: ListingUpdate, current=Depends(get_current_admin)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = await db.listings.update_one({"id": listing_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Listing not found")
    doc = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    return doc


@api.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, current=Depends(get_current_admin)):
    res = await db.listings.delete_one({"id": listing_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Listing not found")
    return {"ok": True}


@api.get("/admin/listings")
async def admin_list(status: Optional[str] = None, current=Depends(get_current_admin)):
    filt: dict = {}
    if status:
        filt["status"] = status
    docs = await db.listings.find(filt, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return docs


@api.get("/admin/stats")
async def admin_stats(current=Depends(get_current_admin)):
    total = await db.listings.count_documents({})
    pending = await db.listings.count_documents({"status": "pending"})
    approved = await db.listings.count_documents({"status": "approved"})
    premium = await db.listings.count_documents({"plan": "premium", "status": "approved"})
    featured = await db.listings.count_documents({"plan": "featured", "status": "approved"})
    messages = await db.contact_messages.count_documents({})
    reviews = await db.reviews.count_documents({})
    return {
        "total_listings": total,
        "pending": pending,
        "approved": approved,
        "premium": premium,
        "featured": featured,
        "messages": messages,
        "reviews": reviews,
    }


# ---------- Reviews ----------
@api.get("/reviews")
async def get_reviews(listing_id: str):
    docs = await db.reviews.find({"listing_id": listing_id}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api.post("/reviews")
async def create_review(payload: ReviewCreate):
    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    listing = await db.listings.find_one({"id": payload.listing_id}, {"_id": 0, "id": 1})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    review = Review(**payload.model_dump())
    doc = to_doc(review)
    await db.reviews.insert_one(doc)
    # Recompute aggregate rating
    pipeline = [
        {"$match": {"listing_id": payload.listing_id}},
        {"$group": {"_id": "$listing_id", "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}},
    ]
    agg = await db.reviews.aggregate(pipeline).to_list(1)
    if agg:
        await db.listings.update_one(
            {"id": payload.listing_id},
            {"$set": {"rating": round(agg[0]["avg"], 1), "review_count": agg[0]["count"]}},
        )
    return review


@api.delete("/reviews/{review_id}")
async def delete_review(review_id: str, current=Depends(get_current_admin)):
    res = await db.reviews.delete_one({"id": review_id})
    return {"deleted": res.deleted_count}


# ---------- Contact ----------
@api.post("/contact")
async def create_contact(payload: ContactCreate):
    msg = ContactMessage(**payload.model_dump())
    await db.contact_messages.insert_one(to_doc(msg))
    return {"ok": True}


@api.get("/contact")
async def list_contact(current=Depends(get_current_admin)):
    docs = await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return docs


# ---------- Object Storage ----------
def init_storage() -> Optional[str]:
    global _storage_key
    if _storage_key:
        return _storage_key
    if not EMERGENT_LLM_KEY:
        return None
    try:
        r = _requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
        r.raise_for_status()
        _storage_key = r.json()["storage_key"]
        return _storage_key
    except Exception as e:
        logging.getLogger(__name__).error(f"Storage init failed: {e}")
        return None


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(status_code=503, detail="Storage unavailable")
    r = _requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120,
    )
    if r.status_code == 403:
        # Re-init and retry once
        globals()["_storage_key"] = None
        key = init_storage()
        r = _requests.put(
            f"{STORAGE_URL}/objects/{path}",
            headers={"X-Storage-Key": key, "Content-Type": content_type},
            data=data, timeout=120,
        )
    r.raise_for_status()
    return r.json()


def get_object(path: str):
    key = init_storage()
    if not key:
        raise HTTPException(status_code=503, detail="Storage unavailable")
    r = _requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60,
    )
    if r.status_code == 403:
        globals()["_storage_key"] = None
        key = init_storage()
        r = _requests.get(
            f"{STORAGE_URL}/objects/{path}",
            headers={"X-Storage-Key": key}, timeout=60,
        )
    r.raise_for_status()
    return r.content, r.headers.get("Content-Type", "application/octet-stream")


MIME = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
    "gif": "image/gif", "webp": "image/webp",
}
ALLOWED_IMAGE_TYPES = set(MIME.values())
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5MB


def _public_file_url(request: Request, storage_path: str) -> str:
    base = str(request.base_url).rstrip("/")
    return f"{base}/api/files/{storage_path}"


@api.post("/uploads/image")
async def upload_image(request: Request, file: UploadFile = File(...)):
    """Public image upload — used by Submit Listing form and business dashboard.
    Returns a public URL the frontend can put into <img src>."""
    ext = (file.filename or "image").rsplit(".", 1)[-1].lower()
    content_type = MIME.get(ext, file.content_type or "")
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, WEBP or GIF images are allowed")
    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Image is too large (max 5 MB)")
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Empty file")
    path = f"{APP_NAME}/uploads/{uuid.uuid4().hex}.{ext}"
    result = put_object(path, data, content_type)
    file_id = str(uuid.uuid4())
    await db.files.insert_one({
        "id": file_id,
        "storage_path": result["path"],
        "original_filename": file.filename or path,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    # Return both the relative path (preferred) and a best-effort absolute URL
    return {
        "id": file_id,
        "path": result["path"],
        "relative_url": f"/api/files/{result['path']}",
        "url": _public_file_url(request, result["path"]),
    }


@api.get("/files/{path:path}")
async def serve_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        data, ct = get_object(path)
    except Exception:
        raise HTTPException(status_code=404, detail="File not found")
    headers = {"Cache-Control": "public, max-age=86400"}
    return Response(content=data, media_type=record.get("content_type") or ct, headers=headers)


# ---------- Business Owner Auth ----------
class BusinessRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    business_name: Optional[str] = ""
    phone: Optional[str] = ""


class BusinessLogin(BaseModel):
    email: EmailStr
    password: str


def create_owner_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id, "email": email, "type": "access", "role": "owner",
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_owner(request: Request) -> dict:
    token = request.cookies.get("owner_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "owner":
            raise HTTPException(status_code=401, detail="Invalid token role")
        user = await db.business_users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


@api.post("/business/register")
async def business_register(payload: BusinessRegister):
    email = payload.email.lower().strip()
    if await db.business_users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    uid = str(uuid.uuid4())
    doc = {
        "id": uid, "email": email, "name": payload.name.strip(),
        "business_name": payload.business_name or "",
        "phone": payload.phone or "",
        "password_hash": hash_password(payload.password),
        "role": "owner",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.business_users.insert_one(doc)
    token = create_owner_token(uid, email)
    return {"id": uid, "email": email, "name": doc["name"], "business_name": doc["business_name"], "token": token}


@api.post("/business/login")
async def business_login(payload: BusinessLogin):
    email = payload.email.lower().strip()
    user = await db.business_users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_owner_token(user["id"], user["email"])
    return {
        "id": user["id"], "email": user["email"], "name": user.get("name", ""),
        "business_name": user.get("business_name", ""), "token": token,
    }


@api.get("/business/me")
async def business_me(current=Depends(get_current_owner)):
    return current


@api.post("/business/logout")
async def business_logout():
    return {"ok": True}


# ---------- Business: own listings ----------
class OwnerListingUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: Optional[str] = None
    subcategory: Optional[str] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    tags: Optional[List[str]] = None
    area: Optional[str] = None
    address: Optional[str] = None
    maps_url: Optional[str] = None
    phone: Optional[str] = None
    whatsapp: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    logo: Optional[str] = None
    cover_photo: Optional[str] = None
    gallery: Optional[List[str]] = None
    opening_hours: Optional[str] = None
    price_range: Optional[str] = None
    services: Optional[List[str]] = None
    products: Optional[List[str]] = None
    dishes: Optional[List[str]] = None
    cuisine: Optional[str] = None
    offer: Optional[str] = None


@api.get("/business/listings")
async def my_listings(current=Depends(get_current_owner)):
    docs = await db.listings.find({"owner_id": current["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api.post("/business/listings")
async def my_create_listing(payload: ListingCreate, current=Depends(get_current_owner)):
    data = payload.model_dump()
    data["status"] = "pending"
    data["plan"] = "free"
    data["owner_id"] = current["id"]
    listing = Listing(**data)
    await db.listings.insert_one(to_doc(listing))
    return {"ok": True, "id": listing.id, "message": "Submitted for review"}


@api.patch("/business/listings/{listing_id}")
async def my_update_listing(listing_id: str, payload: OwnerListingUpdate, current=Depends(get_current_owner)):
    existing = await db.listings.find_one({"id": listing_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if existing.get("owner_id") != current["id"]:
        raise HTTPException(status_code=403, detail="You don't own this listing")
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.listings.update_one({"id": listing_id}, {"$set": update})
    doc = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    return doc


# ---------- Payments (Stripe) ----------
class CheckoutCreate(BaseModel):
    listing_id: str
    plan: Literal["premium", "featured"]
    origin_url: str  # e.g. https://example.com  (from window.location.origin)


@api.post("/payments/checkout/session")
async def create_checkout_session(payload: CheckoutCreate, request: Request, current=Depends(get_current_owner)):
    if payload.plan not in PLAN_PRICES:
        raise HTTPException(status_code=400, detail="Invalid plan")
    listing = await db.listings.find_one({"id": payload.listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing.get("owner_id") != current["id"]:
        raise HTTPException(status_code=403, detail="You don't own this listing")

    if not STRIPE_API_KEY:
        raise HTTPException(status_code=500, detail="Payments not configured")

    # Server-side fixed price
    price = PLAN_PRICES[payload.plan]

    # Build success / cancel URLs from frontend origin
    origin = payload.origin_url.rstrip("/")
    success_url = f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/business/dashboard"

    # Webhook URL from request base
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"

    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)

    metadata = {
        "listing_id": payload.listing_id,
        "plan": payload.plan,
        "owner_id": current["id"],
        "owner_email": current["email"],
    }
    req = CheckoutSessionRequest(
        amount=float(price["amount"]),
        currency=price["currency"],
        success_url=success_url,
        cancel_url=cancel_url,
        metadata=metadata,
    )
    session = await stripe_checkout.create_checkout_session(req)

    # Create pending transaction
    await db.payment_transactions.insert_one({
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "listing_id": payload.listing_id,
        "owner_id": current["id"],
        "owner_email": current["email"],
        "plan": payload.plan,
        "amount": price["amount"],
        "currency": price["currency"],
        "status": "initiated",
        "payment_status": "pending",
        "metadata": metadata,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"url": session.url, "session_id": session.session_id}


async def _apply_paid_upgrade(session_id: str) -> dict:
    """Idempotently upgrade the listing if the session is paid and not yet applied."""
    txn = await db.payment_transactions.find_one({"session_id": session_id})
    if not txn:
        return {"ok": False, "reason": "Unknown session"}
    if txn.get("payment_status") == "paid" and txn.get("plan_applied"):
        return {"ok": True, "already_applied": True}
    # Re-check Stripe
    if not STRIPE_API_KEY:
        return {"ok": False, "reason": "Payments not configured"}
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    status_resp = await stripe_checkout.get_checkout_status(session_id)
    update = {
        "status": status_resp.status,
        "payment_status": status_resp.payment_status,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    if status_resp.payment_status == "paid" and not txn.get("plan_applied"):
        plan = txn["plan"]
        expires = datetime.now(timezone.utc) + timedelta(days=30)
        await db.listings.update_one(
            {"id": txn["listing_id"]},
            {"$set": {"plan": plan, "plan_expires_at": expires.isoformat()}},
        )
        update["plan_applied"] = True
    await db.payment_transactions.update_one({"session_id": session_id}, {"$set": update})
    return {"ok": True, "payment_status": status_resp.payment_status, "applied": update.get("plan_applied", False)}


@api.get("/payments/checkout/status/{session_id}")
async def get_checkout_status(session_id: str):
    if not STRIPE_API_KEY:
        raise HTTPException(status_code=500, detail="Payments not configured")
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    status_resp = await stripe_checkout.get_checkout_status(session_id)
    # Apply upgrade if paid (idempotent)
    if status_resp.payment_status == "paid":
        await _apply_paid_upgrade(session_id)
    txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    return {
        "status": status_resp.status,
        "payment_status": status_resp.payment_status,
        "amount_total": status_resp.amount_total,
        "currency": status_resp.currency,
        "metadata": status_resp.metadata,
        "plan_applied": (txn or {}).get("plan_applied", False),
        "listing_id": (txn or {}).get("listing_id"),
    }


@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    if not STRIPE_API_KEY:
        return {"ok": False}
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    body = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    try:
        ev = await stripe_checkout.handle_webhook(body, sig)
    except Exception as e:
        logging.getLogger(__name__).warning(f"Webhook error: {e}")
        return {"ok": False}
    if ev and getattr(ev, "session_id", None):
        await _apply_paid_upgrade(ev.session_id)
    return {"ok": True}


@api.get("/payments/plans")
async def get_plans():
    return [
        {"id": k, **v} for k, v in PLAN_PRICES.items()
    ]



@api.get("/search/suggest")
async def suggest(q: str = Query(..., min_length=1)):
    regex = {"$regex": q, "$options": "i"}
    docs = await db.listings.find(
        {"status": "approved", "$or": [{"name": regex}, {"tags": regex}, {"category": regex}]},
        {"_id": 0, "id": 1, "name": 1, "category": 1, "type": 1},
    ).limit(8).to_list(8)
    return docs


# ---------- Health ----------
@api.get("/")
async def root():
    return {"app": "Al Ain Visual Directory", "ok": True}


# ---------- Mount ----------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_origin_regex=".*",
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


# ---------- Startup: seed admin + data ----------
@app.on_event("startup")
async def startup_event():
    # Indexes
    await db.admin_users.create_index("email", unique=True)
    try:
        await db.business_users.create_index("email", unique=True)
    except Exception:
        pass
    await db.listings.create_index("category")
    await db.listings.create_index("status")
    await db.listings.create_index("plan")
    await db.listings.create_index("type")
    await db.listings.create_index("owner_id")
    await db.payment_transactions.create_index("session_id", unique=True)

    # Initialize object storage (non-blocking)
    try:
        if init_storage():
            logger.info("Object storage initialized")
        else:
            logger.warning("Object storage init skipped (missing EMERGENT_LLM_KEY)")
    except Exception as e:
        logger.error(f"Storage init error: {e}")

    # Seed admin
    existing = await db.admin_users.find_one({"email": ADMIN_EMAIL.lower()})
    if not existing:
        admin_id = str(uuid.uuid4())
        await db.admin_users.insert_one({
            "id": admin_id,
            "email": ADMIN_EMAIL.lower(),
            "name": "Admin",
            "role": "admin",
            "password_hash": hash_password(ADMIN_PASSWORD),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user: {ADMIN_EMAIL}")
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.admin_users.update_one(
            {"email": ADMIN_EMAIL.lower()},
            {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}},
        )
        logger.info("Updated admin password from env")

    # Seed sample data (idempotent)
    from seed_data import seed_categories, seed_listings
    if await db.categories.count_documents({}) == 0:
        for c in seed_categories():
            cat = Category(**c)
            await db.categories.insert_one(cat.model_dump())
        logger.info("Seeded categories")
    if await db.listings.count_documents({}) == 0:
        for item in seed_listings():
            listing = Listing(**item)
            await db.listings.insert_one(to_doc(listing))
        logger.info("Seeded listings")


@app.on_event("shutdown")
async def shutdown_event():
    client.close()
