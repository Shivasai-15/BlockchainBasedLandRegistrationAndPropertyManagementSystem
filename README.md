# Blockchain-Based Land Registration and Property Management

College major project using React/TypeScript/Vite, FastAPI, PostgreSQL/PostGIS,
Solidity/Hardhat, IPFS, and GIS. Citizen and official authentication, property
registration/review, encrypted IPFS documents, blockchain integration, GIS maps,
privacy-safe QR verification, marketplace listings, approved ownership transfers,
property taxes, and government notices are implemented.

## Repository structure

- `frontend/` — Vite React + TypeScript citizen and government portals, including
  property registration, document workflows, property maps, and public verification.
- `backend/` — modular FastAPI application, SQLAlchemy models, and Alembic migrations.
- `blockchain/` — Hardhat `PropertyRegistry` contract, development deployment
  script, and contract tests.
- `docs/architecture.md` — component responsibilities, data boundaries, and privacy
  rules.
- `docs/implementation-roadmap.md` — planned incremental delivery phases.
- `docs/project-status.md` — verified implementation inventory, known gaps, and
  verification notes.
- `docker-compose.yml` — local PostgreSQL 16 with PostGIS 3.4 and IPFS Kubo.
- `AGENTS.md` — engineering requirements and guardrails for contributors/agents.

## Prerequisites

- Node.js 20+ and npm
- Python 3.11+
- Docker Desktop (for PostgreSQL/PostGIS and IPFS Kubo)

## Run locally

All commands below assume you start from the repository root unless returning via
`Set-Location ..`.

### 1. Create and configure environment files

On a fresh clone, copy the example environment files without overwriting existing
files (do not overwrite an existing `backend/.env` that already holds
`DOCUMENT_ENCRYPTION_KEY`, because replacing that key makes previously uploaded
documents undecryptable):

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
if (-not (Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (-not (Test-Path blockchain/.env)) { Copy-Item blockchain/.env.example blockchain/.env }
```

If any `.env` file already existed from an earlier phase, compare it with its
`.env.example` template so newer keys (`PUBLIC_APP_URL`, `BLOCKCHAIN_*`) are present.

Generate unique development secrets for `backend/.env`:

```powershell
# Set output as JWT_SECRET_KEY in backend/.env
python -c "import secrets; print(secrets.token_urlsafe(32))"

# Set output as DOCUMENT_ENCRYPTION_KEY in backend/.env (keep backed up and unchanged)
python -c "import base64,secrets; print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

Verify these values in `backend/.env`:

- `IPFS_API_URL=http://127.0.0.1:5001/api/v0` (the IPFS API and gateway ports are
  bound to loopback only; do not expose the Kubo API to a public or untrusted
  network).
- `PUBLIC_APP_URL=http://localhost:5173` for local QR codes (set it to the
  frontend's externally reachable base URL when scanning QR codes from another
  device).

### 2. Start PostgreSQL/PostGIS and IPFS Kubo

From the repository root:

```powershell
docker compose up -d postgres ipfs
docker compose ps
curl.exe http://127.0.0.1:5001/api/v0/version -X POST
```

PostgreSQL uses the `postgis/postgis:16-3.4` image. The Alembic GIS migration
(`0004_gis_and_verification`) enables the PostGIS extension, adds a nullable
`geometry(Polygon,4326)` boundary column and spatial index, and creates unique
random verification tokens for existing properties.

### 3. Set up the backend and run database migrations

In Terminal 1 (from the repository root):

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
# Fresh database only. For an existing Phases 1-3 database, skip this command and use the stamp commands below.
alembic upgrade head
```

If PowerShell blocks `Activate.ps1` due to execution policy, run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first or invoke
`.\.venv\Scripts\python.exe` and `.\.venv\Scripts\alembic.exe` directly.

For an existing database created by the earlier `create_all()` startup, mark its
current schema as the migration baseline once, then apply all migrations:

```powershell
alembic stamp 0001_existing_schema
alembic upgrade head
```

If the database is already at `0003_blockchain_transactions`, run
`alembic upgrade head` to add GIS boundaries, verification tokens, and Phase 7
marketplace/civic-service tables. If it is already at `0004_gis_and_verification`,
`alembic upgrade head` applies only `0005_phase7_features`. Do not run the baseline
stamp against an empty database; use `alembic upgrade head` for a fresh database.

### 4. Seed a development government official (optional, for official portal)

Citizen accounts are created from the citizen sign-up screen; government accounts
cannot be self-registered. While in `backend/` with `APP_ENV=development` in
`backend/.env`, create a local authorized official:

```powershell
$env:ALLOW_DEV_SEED = "true"
.\.venv\Scripts\python.exe -m app.scripts.seed_official --name "Demo Official" --email "official@example.com" --password "Use-a-long-development-password"
Remove-Item Env:ALLOW_DEV_SEED
```

The command refuses to run outside development or without `ALLOW_DEV_SEED=true`. Do
not add `ALLOW_DEV_SEED=true` to a shared environment file.

### 5. Set up the local Hardhat blockchain (optional, for on-chain registration & transfers)

If you want to demonstrate on-chain property registration and ownership transfers,
compile and deploy `PropertyRegistry` before starting FastAPI (or restart FastAPI
after updating `backend/.env` with the deployed address and signer key):

In a dedicated blockchain terminal (from the repository root), install, compile, and
leave the local chain running:

```powershell
Set-Location blockchain
npm install
npm run compile
npm run node
```

Hardhat prints funded development accounts and their private keys in that terminal.
Copy one development-only private key into `blockchain/.env` as
`DEPLOYER_PRIVATE_KEY`; never use a real wallet key. In another terminal (from the
repository root), deploy:

```powershell
Set-Location blockchain
npm run deploy:localhost
```

Copy the printed contract address into `backend/.env` as
`BLOCKCHAIN_CONTRACT_ADDRESS`. Set `BLOCKCHAIN_PRIVATE_KEY` to the same local
development key and keep `BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545`,
`BLOCKCHAIN_CHAIN_ID=31337`, and
`BLOCKCHAIN_ABI_PATH=blockchain/artifacts/contracts/PropertyRegistry.sol/PropertyRegistry.json`.
The backend signer must be an authorized registrar; the deployment account starts
authorized.

### 6. Start the API and frontend

In the backend terminal (from `backend/`):

```powershell
uvicorn app.main:app --reload --port 8000 --env-file .env
```

Open `http://localhost:8000/docs` for OpenAPI docs or
`http://localhost:8000/api/v1/health` for the health response. Restart `uvicorn`
whenever you edit `backend/.env`.

In another terminal (from the repository root), start the frontend:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

## Encrypted property documents

Keep `DOCUMENT_ENCRYPTION_KEY` backed up and unchanged: losing or replacing it makes
existing documents undecryptable. Uploaded files are AES-256-GCM encrypted before
Kubo receives them; the API stores only document metadata, a CID, and the SHA-256
hash of the encrypted bytes in PostgreSQL.

Citizens can attach PDF, JPEG, or PNG files (up to 10 MB) to draft or submitted
properties and preview/download them from each property's card on the **Documents**
page (`/documents`; **Draft Property** links there for draft parcels). Government
officials see attached documents in the submitted-application review queue. The API
verifies encrypted content integrity before decrypting and returning a document to
an authorized user.

## Property maps and public verification

After signing in as a citizen, create a draft property and use **My property map**
(available on **Draft Property** and **GIS Map**): select the draft, click at least
three points around its parcel, then save the boundary. Points are stored in
GeoJSON/WGS84 order (`[longitude, latitude]`) as a PostGIS polygon. PostGIS
validates the polygon and checks it against saved parcels; overlap area is
calculated after transforming both boundaries into the local UTM zone. A positive
area above `0.01 m²` is rejected, so parcels that only share an edge are accepted.
Boundaries are optional for older/unmapped property records.

Citizens see only their own properties on the map. Government officials see the
property inventory. Selecting a parcel shows its title, type, address, area,
registration status, and (for officials) owner name. OpenStreetMap tiles are loaded
by the browser; property geometry is returned only by the authenticated API.

Each property card on **My Properties** displays its QR code and public verification
link. The public verification page (`/verify/{token}`) shows the property title,
type, area, registration status, and blockchain registration transaction details when
available. It deliberately omits owner identity, address, description, IPFS CIDs,
document hashes, and private documents. Verification tokens are random and unique;
treat the QR link as a public capability URL.

The corresponding APIs are:

- `GET /api/v1/gis/properties` — citizen-owned map records or government inventory.
- `PUT /api/v1/gis/properties/{property_id}/boundary` — citizen-owned draft polygon.
- `GET /api/v1/verification/{token}` — public verification data.
- `GET /api/v1/verification/{token}/qr` — public PNG QR image.

## Marketplace, transfers, taxes, and notices

Citizens can list officially approved properties with an asking price, browse active
listings, and submit one purchase-interest request per listing. The system does not
process payments. Citizens can also request a transfer to another citizen by email;
the requester and recipient can see the request status.

Government officials review transfer requests in the portal. For a property with a
confirmed blockchain registration, the transfer is sent by the authorized backend
signer after approval, and PostgreSQL ownership changes only after a successful
transaction receipt. Pending transactions are safely retried using the same signed
transaction; failed transactions can be resubmitted for a new attempt. For a property
not registered on-chain, ownership changes after official approval without claiming a
blockchain transaction. The former direct-transfer endpoint is no longer available.

Officials can add an annual tax record for a property and update its payment status.
Citizens see only tax records belonging to properties they currently own. Officials
can publish a notice for all citizens or target a single property; targeted notices
are visible only to that property's current owner.

The relevant API paths are:

- `GET /api/v1/marketplace/listings` and `POST /api/v1/marketplace/listings`
- `POST /api/v1/marketplace/listings/{listing_id}/interest`
- `POST /api/v1/ownership-transfers`
- `GET /api/v1/government/ownership-transfers`
- `POST /api/v1/government/ownership-transfers/{request_id}/decision`
- `GET /api/v1/taxes/mine` and `POST /api/v1/government/taxes`
- `GET /api/v1/notices` and `POST /api/v1/government/notices`

In the demonstration, approve a property, publish a listing from the citizen portal,
sign in as another citizen to express interest, then submit an ownership-transfer
request. As an official, approve it and confirm the request status and (for
blockchain-registered properties) transaction hash in the portal. Use the government
tax form and notice form to create records and verify their owner-scoped visibility in
the citizen portal.

## Blockchain workflow notes

The contract stores only domain-separated opaque references and a commitment to
encrypted document hashes, never names, email addresses, or document contents.

In the official portal, approve a submitted application that has at least one uploaded
document, then use **Register on chain** in the **Blockchain** console. The official
portal shows transaction state and history; the citizen portal shows registration
status and the transaction hash. To demonstrate a transfer, create a second citizen
account, request a transfer from the current owner, and approve it in the government's
transfer-review panel. PostgreSQL ownership changes only after a successful
transaction receipt.

The **Blockchain** console also exposes **Sync document hash**
(`POST /api/v1/government/blockchain/properties/{property_id}/document-hash`), though
citizen document uploads are locked once an application is `approved` or `rejected`
(`409`), so that action returns the existing registration transaction early unless
document records change out-of-band.

The local Hardhat chain is ephemeral: keep its node process running throughout a
demo. Restarting it resets its contract state; redeploy the contract, update
`BLOCKCHAIN_CONTRACT_ADDRESS` in `backend/.env`, restart FastAPI, and use a clean
development database before starting a new demo session. The deployment signer, API
signer, and local chain must all refer to the same Hardhat network and contract.

## Verification commands

Run from the repository root (ensure PostgreSQL is running via `docker compose up -d postgres`
for `alembic upgrade head`; the normal `pytest` suite runs on SQLite):

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
ruff check .
pytest
alembic upgrade head

Set-Location ..\frontend
npm run lint
npm run build

Set-Location ..\blockchain
npm run compile
npm test

Set-Location ..
```

The normal backend suite runs GIS validation, role scoping, QR generation, and
public-data privacy tests on SQLite. To run the projected PostGIS shared-edge and
overlap-area integration test from the repository root, set `GIS_TEST_DATABASE_URL`
to your running PostGIS database URL (substitute custom credentials if you changed
`.env`); that test only executes a read-only spatial query:

```powershell
$env:GIS_TEST_DATABASE_URL = "postgresql+psycopg://land_registry:change-me-local-only@localhost:5432/land_registry"
Set-Location backend
.\.venv\Scripts\python.exe -m pytest tests/test_gis_verification.py -q
Remove-Item Env:GIS_TEST_DATABASE_URL
Set-Location ..
```

## Development notes

Use `.env.example` as the configuration template and never commit real credentials.
Do not represent an IPFS operation or a blockchain transaction as successful until a
real upload response or confirmed transaction receipt exists. See `AGENTS.md` before
starting a feature phase.
