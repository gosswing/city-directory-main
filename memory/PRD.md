# Al Ain Visual Directory — PRD

## Problem Statement
Modern, responsive visual city directory for Al Ain (UAE) where users discover and search places, restaurants, services, shops, products, real estate, events and local businesses.

## Architecture
- **Backend:** FastAPI + Motor (MongoDB), JWT admin + business owner auth (bcrypt + PyJWT)
- **Frontend:** React 19 + react-router 7 + Tailwind + shadcn/ui + lucide-react + sonner
- **Integrations:** Emergent Object Storage (image uploads), Stripe via `emergentintegrations.payments.stripe.checkout`
- **Collections:** `admin_users`, `business_users`, `categories`, `listings` (unified), `reviews`, `contact_messages`, `files`, `payment_transactions`
- **Design:** Oasis Green #1E3F20 + Sand Gold #D4AF37 on warm cream #FCFBF8; Outfit headings + DM Sans body

## User Personas
1. **Visitor** — searches/browses, no login; localStorage favourites
2. **Business Owner** — self-signup, manages own listings, upgrades via Stripe
3. **Admin** — single seeded account, full control

## What's Implemented

### Phase 1 (Feb 2026)
- ✅ Admin JWT auth + seeded account
- ✅ 31 sample listings across 13 categories (Jebel Hafeet, Al Ain Oasis, Al Jahili Fort, restaurants, real estate, services, hotels, etc.)
- ✅ Smart multi-word tokenized search (name/tags/category/dishes/products/services)
- ✅ Home (hero + bento categories + featured + top places + food chips + real estate + recent + CTA)
- ✅ Search results with sidebar filters + sorting
- ✅ Category pages with featured-first
- ✅ Listing details (cover, gallery lightbox, tabs: About / Gallery / Reviews, contact sidebar, nearby)
- ✅ Public submit listing form
- ✅ Pricing page (3 tiers)
- ✅ Admin dashboard (stats, approval queue, plan switcher, edit, delete, messages, categories)
- ✅ Reviews + rating aggregation
- ✅ Contact form
- ✅ Favourites via localStorage

### Phase 2 (Feb 2026)
- ✅ **Object-storage image uploads** — `/api/uploads/image` (5MB limit, JPG/PNG/WEBP/GIF) integrated into Submit Listing and Business Dashboard editor; URL inputs preserved
- ✅ **Business owner self-signup, login, dashboard** — `/business/register`, `/business/login`, `/business/dashboard` with own-listings view, in-place edit (cannot change plan/status), upgrade dialog
- ✅ **Stripe checkout** — Premium AED 99 / Featured AED 249 for 30 days; checkout via emergentintegrations; success page polls `/api/payments/checkout/status/{id}`; idempotent upgrade applied on first paid status; webhook endpoint `/api/webhook/stripe` for redundancy
- ✅ Owner-aware navbar (Business sign-in / Dashboard)
- ✅ Submit Listing recognises logged-in owner and links new listing to them

## Test Coverage
- Backend: **71/71 pytest tests pass (100%)** — Phase 1 (42 tests) + Phase 2 (29 tests)
- Real Stripe test session created end-to-end (cs_test_…)
- Multi-word search verified for "mobile repair", "flat for rent", "biryani"

## Prioritized Backlog
**P1**
- Auto-downgrade listings when `plan_expires_at` passes (cron / background task)
- Webhook deliverability — backend constructs webhook URL from `request.base_url` which resolves to internal host; for production Stripe webhook delivery, configure a `PUBLIC_WEBHOOK_URL` env var

**P2**
- Interactive embedded Google Maps with markers
- Arabic / English i18n
- Listing renewal reminder emails (3 days before expiry)
- Forgot-password flow for business owners

**P3**
- Rate-limiting on `/business/register` and `/business/login`
- Stripe subscription mode (auto-renewal) instead of 30-day prepay
- SEO meta tags + sitemap
- Analytics dashboard with search trends
