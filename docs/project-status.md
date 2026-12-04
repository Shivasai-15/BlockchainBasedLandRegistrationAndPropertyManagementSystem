# Project Status & Development Handoff

## 1. Project Architecture

The system is a **modular monolith** built around one FastAPI backend, a multi-page React/TypeScript SPA frontend, PostgreSQL/PostGIS as the primary system of record, IPFS (Kubo) for AES-256-GCM encrypted document storage, and a Solidity smart contract (`PropertyRegistry.sol`) accessed via Web3.py.

```text
React + TypeScript + Tailwind CSS + React Leaflet (frontend/)
                      |
                 REST API (/api/v1)
                      |
FastAPI modular backend (backend/app/)
  ├── auth, dashboard, properties, government, documents
  ├── blockchain, gis, verification, phase7 (marketplace/transfers/taxes/notices)
                      |
   +------------------+------------------+
   |                  |                  |
PostgreSQL 16      IPFS Kubo       Hardhat / EVM RPC
+ PostGIS 3.4   (AES-256-GCM      (PropertyRegistry.sol:
(system of       encrypted blobs)  opaque refs & hashes)
 record)
```

---

## 2. Existing Folder Structure

- `backend/`
  - `app/main.py` — FastAPI app & router registration (`/api/v1`)
  - `app/db.py` — SQLAlchemy engine, `SessionLocal`, `Base`, `get_db`
  - `app/models.py` — 10 ORM tables (`User`, `RevokedToken`, `Property`, `RegistrationApplication`, `PropertyDocument`, `MarketplaceListing`, `PurchaseInterest`, `OwnershipTransferRequest`, `PropertyTax`, `GovernmentNotice`, `BlockchainTransaction`, `AuditLog` — 12 models total)
  - `app/schemas.py` — Pydantic v2 request/response schemas and validators
  - `app/core/config.py`, `app/core/security.py` — `.env` settings, Argon2 password hashing, JWT creation
  - `app/api/dependencies.py` — `get_current_user`, `require_role`, `revoke_token`
  - `app/api/routes/` — `health.py`, `auth.py`, `dashboard.py`, `properties.py`, `government.py`, `documents.py`, `blockchain.py`, `gis.py`, `verification.py`, `phase7.py`
  - `app/services/` — `documents.py`, `blockchain.py`, `blockchain_transactions.py`, `gis.py`
  - `app/scripts/seed_official.py` — development-only government official seeder
  - `migrations/versions/` — Alembic migrations `0001` through `0005`
  - `tests/` — 8 pytest files (`32` collected tests)
- `frontend/`
  - `public/images/` — local property showcase images (`residential-villa.jpg`, `green-acres-plot.jpg`, `commercial-hub.jpg`, `agricultural-estate.jpg`)
  - `src/App.tsx`, `src/main.tsx`, `src/navigation.ts`, `src/router.tsx`, `src/api.ts`, `src/types.ts`
  - `src/components/` — `Navbar.tsx`, `Footer.tsx`, `StatusBadge.tsx`
  - `src/data/sampleData.ts` — showcase listings, image mapper, platform stats, FAQs
  - `src/pages/` — `PublicPages.tsx`, `CitizenPages.tsx`, `GovernmentPages.tsx`, `SettingsPage.tsx`
  - `src/Documents.tsx`, `src/PropertyMap.tsx`, `src/Verification.tsx`, `src/Phase7.tsx` (legacy unused module)
- `blockchain/`
  - `contracts/PropertyRegistry.sol` — Solidity `0.8.28` registry contract
  - `scripts/deploy.js` — Hardhat deployment script
  - `test/PropertyRegistry.js` — 4 Mocha/Chai contract tests
- `docs/` — `architecture.md`, `implementation-roadmap.md`, `project-status.md`
- `docker-compose.yml` — local `postgis/postgis:16-3.4` and `ipfs/kubo:latest`

---

## 3. Implemented Features (Verified in Code)

### Authentication & RBAC
- Citizen registration (`POST /api/v1/auth/citizen/register`), citizen/official logins (`/auth/citizen/login`, `/auth/government/login`), `/auth/me`, and `/auth/logout` with server-side `jti` revocation (`revoked_tokens`).
- Argon2 password hashing via `pwdlib[argon2]`; role enforcement via `require_role`.
- Development-only official creation CLI (`python -m app.scripts.seed_official`) guarded by `APP_ENV=development` and `ALLOW_DEV_SEED=true`.

### Property Management & Government Review
- Citizen CRUD for draft properties (`POST/GET /properties`, `PUT /properties/{id}`), submission (`POST /properties/{id}/registration`), and application listing (`GET /registration-applications/mine`).
- Official review queue (`GET /government/applications?status_filter=...`), detail view, approve/reject decision with required remarks (`POST /government/applications/{id}/decision`), and `AuditLog` recording.
- Audit log retrieval (`GET /government/audit-logs`).

### Encrypted IPFS Document Management
- Magic-byte signature & size validation for PDF, JPEG, and PNG (`<= 10 MB`).
- Server-side AES-256-GCM encryption (`12`-byte random IV + ciphertext/tag) and SHA-256 hash of encrypted bytes.
- Real Kubo HTTP API `/add` (with `pin=true`) and streaming `/cat` retrieval (`backend/app/services/documents.py`).
- Hash verification before decryption; authorized download restricted to property owner or government officials (after draft stage) with audit logging.

### Smart Contract & Blockchain Integration
- `PropertyRegistry.sol`: `registerProperty`, `transferOwnership`, `verifyProperty`, `getPropertyHistory`, `updateDocumentHash`, and `setRegistrar`.
- Opaque domain-separated `keccak256` property/owner references and deterministic SHA-256 document manifest hash (`backend/app/services/blockchain.py`).
- Approval- and document-gated registration, persistent `BlockchainTransaction` tracking (`pending`/`confirmed`/`failed`), raw signed transaction retention for safe pending retry, and receipt-gated PostgreSQL ownership updates (`backend/app/services/blockchain_transactions.py`).

### GIS & QR Verification
- PostGIS `geometry(Polygon, 4326)` storage with GiST index (`0004_gis_and_verification.py`).
- `ST_IsValid` validation and local UTM SRID overlap check rejecting overlaps `> 0.01 m²` while permitting shared edges.
- Owner-scoped citizen map and full-inventory official map (`GET /gis/properties`, `PUT /gis/properties/{id}/boundary`).
- Random `verification_token` per property, PNG QR endpoint (`GET /verification/{token}/qr`), and privacy-safe public verification endpoint/page (`/verify/{token}`) omitting owner PII, address, CIDs, and document hashes.

### Marketplace, Transfers, Taxes & Notices
- Marketplace listings for approved properties, listing closure (`DELETE`), buyer purchase interests (`POST`, `GET /my/interests`, `GET /{id}/interests`), and `409` duplicate/self-interest guards.
- Citizen ownership-transfer requests, official approval/rejection, blockchain-backed or off-chain completion, and automatic deactivation of active marketplace listings on transfer completion.
- Annual property tax creation, status updates (`unpaid`/`paid`/`overdue`), owner-scoped citizen tax view, and global or property-targeted government notices.

### Multi-Page Frontend UI
- Responsive sticky `Navbar`, `Footer`, and History API routing (`navigation.ts`, `router.tsx`).
- Public pages: `Home` (with hero, workflow steps, showcase cards, and quick QR token lookup), `About`, `Contact`, `Marketplace` (live API listings + search/filter + seller/buyer interest management + `Sample Showcase` cards with property images), and `Auth`.
- Dedicated Citizen pages: `Dashboard`, `Draft Property` (create/edit drafts, GIS boundary drawing, and submission), `My Properties` (filter tabs, on-chain integrity check, QR verification), `Documents`, `GIS Map`, `Marketplace`, `Transfers`, `Taxes`, `Notices`, and `Settings`.
- Dedicated Government pages: `Dashboard`, `Review Queue` (submitted/approved/rejected tabs), `Blockchain` (registration, transaction history, on-chain verification & history inspection), `GIS Inventory`, `Transfers`, `Taxes`, `Notices`, and `Audit Logs`.

---

## 4. Partially Implemented Features

- **Dashboard Statistics Endpoints (`backend/app/api/routes/dashboard.py`):** `/dashboard/citizen` and `/dashboard/government` return only `{role, full_name, generated_at}`. Frontend dashboards compute summary counts client-side from multiple endpoint calls.
- **User Settings (`frontend/src/pages/SettingsPage.tsx`):** Displays verified profile details from `/auth/me` and saves UI preferences to `localStorage`; backend profile-edit and password-change endpoints do not exist.
- **Contact Inquiry Form (`frontend/src/pages/PublicPages.tsx`):** Validates and shows a local confirmation message in the UI; there is no backend support-ticket endpoint.

---

## 5. Missing Features & Known Bugs / Gaps

1. **Document Hash Update Reachability (`backend/app/api/routes/documents.py` vs `blockchain.py`):** `upload_property_document` blocks adding documents once an application is `approved` or `rejected`, and there is no document delete/replace endpoint. Consequently, `POST /government/blockchain/properties/{property_id}/document-hash` will always see `on_chain_hash == document_hash` and return early without sending an update transaction unless documents are altered directly in the database.
2. **Failed Transfer Rejection (`backend/app/api/routes/phase7.py`):** Once an `OwnershipTransferRequest` moves to `APPROVED` and fails on-chain (`FAILED`), `decide_ownership_transfer` allows retrying `"approved"` but rejects `"rejected"` (`409 Only pending requests can be rejected`).
3. **Missing Audit Logs for Taxes & Notices (`backend/app/api/routes/phase7.py`):** `create_property_tax`, `update_property_tax_status`, and `create_government_notice` do not insert `AuditLog` entries.
4. **No Automated Frontend Tests:** `frontend/package.json` has `eslint` and `tsc -b && vite build`, but no unit/component (Vitest/Testing Library) or end-to-end (Playwright) tests.
5. **Legacy Unused File (`frontend/src/Phase7.tsx`):** Retained from the single-page implementation; currently unused after splitting into `CitizenPages.tsx` and `GovernmentPages.tsx`.
6. **Pytest Hang on Windows Python 3.14 Sandbox:** Running `pytest` (`TestClient(app)`) hung inside the agent sandbox environment (`task-97`, `task-113`, `task-127` canceled) while direct SQLite schema creation succeeded; requires verification in a standard local terminal.

---

## 6. Database and External Service Requirements

- **PostgreSQL 16 + PostGIS 3.4** (`docker compose up -d postgres`) — required for running the API, Alembic migrations (`0001`–`0005`), and PostGIS polygon validation/UTM overlap checks.
- **IPFS Kubo** (`docker compose up -d ipfs`, bound to `127.0.0.1:5001` and `127.0.0.1:8080`) — required for document upload/download.
- **Hardhat Local Node** (`npm run node` on `127.0.0.1:8545`, chain ID `31337`) + deployed `PropertyRegistry.sol` address & registrar key in `backend/.env` — required for blockchain registration, transfers, and on-chain verification.
- **Environment Files:** `.env`, `backend/.env` (with `DOCUMENT_ENCRYPTION_KEY`, `JWT_SECRET_KEY`, `BLOCKCHAIN_CONTRACT_ADDRESS`, `BLOCKCHAIN_PRIVATE_KEY`), `frontend/.env`, and `blockchain/.env` (all present locally; templates in `*.env.example`).

---

## 7. Exact Commands to Run & Verify

### Start Infrastructure
```powershell
docker compose up -d postgres ipfs
```

### Blockchain (Hardhat)
```powershell
Set-Location blockchain
npm install
npm run compile
npm test
npm run node                 # Terminal 1 (keep running)
npm run deploy:localhost     # Terminal 2; copy contract address to backend/.env
```

### Backend (FastAPI + Alembic)
```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
.\.venv\Scripts\python.exe -m ruff check .
.\.venv\Scripts\python.exe -m pytest -v
uvicorn app.main:app --reload --port 8000 --env-file .env
```

### Frontend (Vite + React + TypeScript)
```powershell
Set-Location frontend
npm install
npm run lint
npm run build
npm run dev
```

---

## 8. Recommended Next Development Steps (Phase 8)

1. **Verify Backend & PostGIS Tests in Local Terminal:** Run `pytest -v` and `GIS_TEST_DATABASE_URL=... pytest tests/test_gis_verification.py -q` against live Docker PostGIS, and check Python 3.14 compatibility with Starlette `TestClient` / `anyio`.
2. **End-to-End Integration Verification:** Test full citizen-to-official flow with live PostgreSQL, IPFS Kubo, and Hardhat node (draft property -> PostGIS boundary -> AES-256-GCM upload -> submit -> official approve -> register on chain -> marketplace listing -> transfer request -> official transfer -> QR public verification).
3. **Resolve Minor Backend Workflow Gaps:**
   - Decide whether officials/citizens can append post-approval supporting documents (so `updateDocumentHash` is reachable through the UI) or document it as administrative-only.
   - Allow rejecting a `FAILED` ownership-transfer request if the parties cancel after a failed on-chain attempt.
   - Add `AuditLog` entries for tax and notice mutations.
4. **Add Frontend Tests & Cleanup:** Add Vitest + React Testing Library smoke/route tests and remove unused `frontend/src/Phase7.tsx` once verified.
