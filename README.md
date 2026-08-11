# Potipot Gateway Resort

[![Backend Regression Tests](https://github.com/OWNER/REPO/actions/workflows/tests.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/tests.yml)

Full-stack booking site for Potipot Gateway Resort — team-building packages, customized accommodation quotes, and individual room reservations.

> **Badge setup:** after the first push to GitHub, run
> `bash scripts/set_repo_slug.sh <owner> <repo>` to swap the `OWNER/REPO` placeholders in the badge URL above.

## Going live — production Stripe

The preview / CI environments set `MOCK_STRIPE=true` so Stripe calls are stubbed. To accept real payments in production:

1. Copy `backend/.env.production.example` → `backend/.env` on the production host.
2. Fill in a **live** `STRIPE_SECRET_KEY` from https://dashboard.stripe.com/apikeys.
3. **Unset or delete** the `MOCK_STRIPE` line — with it removed, `_mock_stripe_enabled()` returns `False` and the real Stripe SDK is used.
4. Restart the backend. All 3 checkout flows will now redirect to Stripe Hosted Checkout for real credit-card capture.

## Stack

- **Frontend**: React + Tailwind + Shadcn UI + Framer Motion
- **Backend**: FastAPI + Motor (async MongoDB)
- **Payments**: Stripe (via `emergentintegrations`) — flip `MOCK_STRIPE=true` for tests
- **Auth**: JWT cookies + Emergent-managed Google OAuth

## Layout

```
backend/
  server.py        # Thin app composition (~60 lines)
  deps.py          # Mongo client, JWT/password helpers, current_user resolver
  models.py        # Pydantic request/response models
  catalog.py       # ADD_ON_CATALOG, PROMO_CODES, ROOMS_SEED, GALLERIES
  startup.py       # Admin seeding, indexes, room seed, Stripe config
  routers/
    auth.py bookings.py rooms.py admin.py payments.py contact.py reviews.py
  tests/
    test_regression.py   # 19 cases — rooms, bookings, auth, admin, payments
  static/rooms/    # Curated 720p room photos

frontend/
  src/lib/
    catalogs.js    # Shared ADDONS / ACCOMMODATIONS / PACKAGES — single source of truth
    pricing.js    # Pure pricing helpers (calculateAddonsBreakdown, serviceFee)
  src/pages/
    HomePage.js CustomizedBookingCheckoutPage.js TeamBuildingBookingPage.js BookingPage.js
```

## Running tests locally

```bash
cd backend
REACT_APP_BACKEND_URL=<preview-url> MOCK_STRIPE=true \
  pytest tests/test_regression.py -v
```

CI runs the same suite on every push and pull request via `.github/workflows/tests.yml`.

## Environment variables

| Var | Purpose |
|---|---|
| `MONGO_URL` | Mongo connection string |
| `DB_NAME` | Mongo database name |
| `JWT_SECRET` | Access/refresh token signing secret |
| `LEADER_PASSWORD` | Head admin bootstrap password |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Legacy demo admin (kept only if it already exists) |
| `STRIPE_SECRET_KEY` | Stripe API key (bypassed when `MOCK_STRIPE=true`) |
| `MOCK_STRIPE` | Set to `true` in CI / tests to stub Stripe endpoints |
| `SENDGRID_API_KEY` | Optional — enables booking-confirmation emails |
| `FRONTEND_URL` | CORS allowlist origin |
| `REACT_APP_BACKEND_URL` | Frontend → backend base URL |
