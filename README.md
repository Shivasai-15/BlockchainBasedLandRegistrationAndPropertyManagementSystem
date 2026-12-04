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
- `docker-compose.yml` — local PostgreSQL 16 with PostGIS 3.4 and IPFS Kubo.
- `AGENTS.md` — engineering requirements and guardrails for contributors/agents.

## Prerequisites

- Node.js 20+ and npm
- Python 3.11+
- Docker Desktop (for PostgreSQL/PostGIS)

## Run locally

From the repository root, create local environment files (PowerShell):

```powershell
Copy-Item .env.example .env
Copy-Item frontend/.env.example frontend/.env
Copy-Item backend/.env.example backend/.env
Copy-Item blockchain/.env.example blockchain/.env
```

Start PostgreSQL:

```powershell
docker compose up -d postgres
```

Generate a private AES-256 key and put its output in `backend/.env` as
`DOCUMENT_ENCRYPTION_KEY`:

```powershell
python -c "import base64,secrets; print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

Set `IPFS_API_URL=http://127.0.0.1:5001/api/v0` in `backend/.env`. The IPFS API and
gateway ports are bound to loopback only; do not expose the Kubo API to a public or
untrusted network. Start Kubo with:

```powershell
docker compose up -d ipfs
docker compose ps
curl.exe http://127.0.0.1:5001/api/v0/version -X POST
```

PostgreSQL uses the `postgis/postgis` image. The Alembic GIS migration enables the
PostGIS extension, adds a nullable `geometry(Polygon,4326)` boundary column and
spatial index, and creates unique random verification tokens for existing properties.
Keep `PUBLIC_APP_URL=http://localhost:5173` in `backend/.env` for local QR codes.
Set it to the frontend's externally reachable base URL when scanning QR codes from
another device.

Start the API in one terminal:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
# Fresh database only. For an existing Phases 1-3 database, skip this command and use the stamp commands below.
alembic upgrade head
uvicorn app.main:app --reload --port 8000 --env-file .env
```

Open `http://localhost:8000/docs` for OpenAPI docs or
`http://localhost:8000/api/v1/health` for the health response.

For an existing database created by the earlier `create_all()` startup, mark its
current schema as the migration baseline once, then apply all migrations:

```powershell
alembic stamp 0001_existing_schema
alembic upgrade head
```

If the database is already at `0003_blockchain_transactions`, run
`alembic upgrade head` to add GIS boundaries, verification tokens, and Phase 7
marketplace/civic-service tables. If it is already at
`0004_gis_and_verification`, `alembic upgrade head` applies only the Phase 7
migration. Do not run the
baseline stamp against an empty database; use `alembic upgrade head` for a fresh
database. Keep `DOCUMENT_ENCRYPTION_KEY` backed up and unchanged: losing or
replacing it makes existing documents undecryptable. Uploaded files are AES-256-GCM
encrypted before Kubo receives them; the API stores only document metadata, a CID,
and the SHA-256 hash of the encrypted bytes in PostgreSQL.

Start the frontend in a second terminal:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

Citizens can attach PDF, JPEG, or PNG files to draft or submitted properties and
preview/download them from the property card. Government officials see attached
documents in the submitted-application review queue. The API verifies encrypted
content integrity before decrypting and returning a document to an authorized user.

## Property maps and public verification

After signing in as a citizen, create a draft property and use **My property map**:
select the draft, click at least three points around its parcel, then save the
boundary. Points are stored in GeoJSON/WGS84 order (`[longitude, latitude]`) as a
PostGIS polygon. PostGIS validates the polygon and checks it against saved parcels;
overlap area is calculated after transforming both boundaries into the local UTM
zone. A positive area above `0.01 m²` is rejected, so parcels that only share an
edge are accepted. Boundaries are optional for older/unmapped property records.

Citizens see only their own properties on the map. Government officials see the
property inventory. Selecting a parcel shows its title, type, address, area,
registration status, and (for officials) owner name. OpenStreetMap tiles are loaded
by the browser; property geometry is returned only by the authenticated API.

Each property card displays its QR code and public verification link. The page shows
the property title, type, area, registration status, and blockchain registration
transaction details when available. It deliberately omits owner identity, address,
description, IPFS CIDs, document hashes, and private documents. Verification tokens
are random and unique; treat the QR link as a public capability URL.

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

## Authentication development workflow

Citizen accounts are created from the citizen sign-up screen. Government accounts
cannot be self-registered. To create a local, authorized official, set
`ALLOW_DEV_SEED=true` for one command while `APP_ENV=development` is present in
`backend/.env`:

```powershell
Set-Location backend
$env:ALLOW_DEV_SEED = "true"
.\.venv\Scripts\python.exe -m app.scripts.seed_official --name "Demo Official" --email "official@example.com" --password "Use-a-long-development-password"
Remove-Item Env:ALLOW_DEV_SEED
```

The command refuses to run outside development or without the explicit environment
flag. Do not add `ALLOW_DEV_SEED=true` to a shared environment file.

## Local Hardhat blockchain

Install and compile the contract:

```powershell
Set-Location blockchain
npm install
npm run compile
```

Start the local development chain in its own terminal and leave it running during
the demo:

```powershell
Set-Location blockchain
npm run node
```

Hardhat prints funded development accounts and their private keys in that terminal.
Copy one development-only private key into `blockchain/.env` as
`DEPLOYER_PRIVATE_KEY`; never use a real wallet key. In another terminal, deploy:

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
authorized. The contract stores only domain-separated opaque references and a
commitment to encrypted document hashes, never names, email addresses, or document
contents.

Restart the FastAPI server after changing its environment. In the official portal,
approve a submitted application that has at least one uploaded document, then use
**Register on chain**. The official portal shows transaction state and history; the
citizen portal shows registration status and the transaction hash. To demonstrate a
transfer, create a second citizen account, request a transfer from the current owner,
and approve it in the government's transfer-review panel. PostgreSQL ownership
changes only after a successful transaction receipt. The blockchain panel continues
to expose official document-hash updates.

The local Hardhat chain is ephemeral: keep its node process running throughout a
demo. Restarting it resets its contract state; redeploy the contract and use a
clean development database before starting a new demo session.

For an end-to-end demo, start Kubo and PostgreSQL using the commands above, run
`alembic upgrade head` from `backend/`, start FastAPI and the frontend, then follow
the citizen upload/submission and government approval/registration/transfer flow.
The deployment signer, API signer, and local chain must all refer to the same
Hardhat network and contract.

## Verification commands

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
pytest
alembic upgrade head

Set-Location ..\frontend
npm run lint
npm run build

Set-Location ..\blockchain
npm run compile
npm test
```

The normal backend suite runs GIS validation, role scoping, QR generation, and
public-data privacy tests on SQLite. To run the projected PostGIS shared-edge and
overlap-area integration test, set `GIS_TEST_DATABASE_URL` to a PostGIS-enabled
database URL; that test only executes a read-only spatial query:

```powershell
$env:GIS_TEST_DATABASE_URL = "postgresql+psycopg://user:password@localhost:5432/land_registry"
Set-Location backend
.\.venv\Scripts\python.exe -m pytest tests/test_gis_verification.py -q
Remove-Item Env:GIS_TEST_DATABASE_URL
```

## Development notes

Use `.env.example` as the configuration template and never commit real credentials.
Do not represent an IPFS operation or a blockchain transaction as successful until a
real upload response or confirmed transaction receipt exists. See `AGENTS.md` before
starting a feature phase.
