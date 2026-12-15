# SmartPromo AI

SmartPromo AI is a retail inventory, customer insight, demand forecast, and promotion planning demo. The existing React/Vite dashboard remains the frontend; a FastAPI service and SQLite database provide persistent sample data and API-backed operations.

## Run locally on Windows

Configure the backend demo accounts once, then start the backend in one PowerShell window:

```powershell
cd backend
Copy-Item .env.example .env
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The backend creates and seeds `backend\smartpromo.db` and four demo accounts on first startup. API docs are available at [http://localhost:8000/docs](http://localhost:8000/docs).

Start the existing frontend in another PowerShell window from the project root:

```powershell
npm install
npm run dev
```

By default, the frontend calls `http://localhost:8000`. To override it, copy `.env.example` to `.env.local` and set `VITE_API_URL`. To customize backend settings, copy `backend\.env.example` to `backend\.env`. Backend CORS is configured for `http://localhost:5173` and `http://127.0.0.1:5173`; `FRONTEND_ORIGINS` can override these origins.

## What is connected

- Sign-in uses backend-verified email/password/role credentials. Passwords are Argon2-hashed; JWTs are held in an HTTP-only, SameSite cookie and never placed in browser storage.
- The frontend restores the authenticated user from the optional `/api/auth/session` endpoint, protects application routes, displays the user's name and role, and clears the session through logout. `/api/auth/me` remains a protected endpoint and returns 401 when unauthenticated.
- Dashboard metrics, inventory CRUD and stock updates, customer records and segmentation, recommendation generation, forecasts, and campaign CRUD/status changes use authenticated REST endpoints.
- Admins have system-wide access and can manage user accounts and roles. Store Managers have assigned-region access and can create/manage pending campaigns, but cannot approve or reject them. Inventory Staff can view, add, and update assigned-store stock and recommendations; they cannot delete products, view customers, or manage campaigns. Customers only see their own linked profile, matching active offers, and preferred-category products.
- Store assignments currently use the existing product/customer `region` field (for example `Bengaluru`) as the store key; no separate store directory exists yet.
- If the API is offline, only the Admin view falls back to in-memory demonstration data. Scoped roles do not load cached cross-store records.
- Customer groups use scikit-learn KMeans when there are at least five customers and twenty transactions; otherwise the API reports a transparent rule-based fallback.
- Promotion recommendations are explainable rule-based estimates, not trained AI. Discounts are capped at unit break-even, and critical/low stock products are marked “Restock First.”
- Demand forecasts use a simple scikit-learn linear trend when recent transaction history is sufficient, otherwise a labeled historical-sales/demand baseline. Forecast accuracy is not measured by this demo.

## Demo sign-in accounts

The credentials below are for local hackathon demonstrations only. They are stored in the ignored `backend\.env` file after copying `backend\.env.example`; change every demo password and `JWT_SECRET_KEY` before deploying anywhere outside a local demo.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@smartpromo.demo` | `AdminDemo!2026` |
| Store Manager | `manager@smartpromo.demo` | `StoreManager!2026` |
| Inventory Staff | `inventory@smartpromo.demo` | `InventoryStaff!2026` |
| Customer | `customer@smartpromo.demo` | `CustomerDemo!2026` |

The login role is checked against the role stored in the database. New users can only be created by an Admin from **User Management**; passwords must be at least 12 characters. Password hashes are never returned by APIs.

The backend uses a JWT cookie. For HTTPS deployments, set `AUTH_COOKIE_SECURE=true`, configure a unique random `JWT_SECRET_KEY`, replace the demo passwords, and set `APP_ENV=production`. If the frontend and API are on different sites, also set `AUTH_COOKIE_SAMESITE=none` (which requires Secure cookies); use the same hostname for local development.

## Main endpoints

- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET|POST /api/users`, `PATCH /api/users/{id}/role` (Admin only)
- `GET /api/customer/dashboard` (the signed-in customer's own data)
- `GET /api/dashboard`
- `GET|POST /api/inventory`, `GET|PUT|DELETE /api/inventory/{id}`, `PATCH /api/inventory/{id}/stock`
- `GET /api/customers`, `GET /api/customers/{id}`, `GET /api/customers/segments`
- `GET /api/recommendations`, `POST /api/recommendations/generate`
- `GET /api/forecast?days=7|15|30`, `GET /api/forecast/{product_id}?days=7|15|30`
- `GET|POST /api/campaigns`, `GET|PUT|DELETE /api/campaigns/{id}`, `PATCH /api/campaigns/{id}/status`
- `GET /health`

## Build check

```powershell
npm run build
```

Run the backend role/access regression tests from the project root:

```powershell
cd backend
pip install -r requirements-test.txt
python -m pytest -q
```
"# SmartPromo-AI" 
