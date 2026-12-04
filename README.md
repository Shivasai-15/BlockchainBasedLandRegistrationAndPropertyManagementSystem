# Blockchain-Based Land Registration and Property Management

Initial foundation for a college major project using React/TypeScript/Vite,
FastAPI, PostgreSQL/PostGIS, Solidity/Hardhat, IPFS, and GIS. This phase contains
only the runnable application shells and local development infrastructure; it does
not yet contain authentication, property data, IPFS uploads, map features, QR codes,
or smart-contract behavior.

## Repository structure

- `frontend/` — Vite React + TypeScript application shell. Citizen and government
  sections will be introduced in later phases.
- `backend/` — modular FastAPI application. The current `/api/v1/health` endpoint
  verifies that the service is running.
- `blockchain/` — Hardhat workspace with reserved contract, script, and test
  directories. No contract is implemented yet.
- `docs/architecture.md` — component responsibilities, data boundaries, and privacy
  rules.
- `docs/implementation-roadmap.md` — planned incremental delivery phases.
- `docker-compose.yml` — local PostgreSQL 16 with PostGIS 3.4.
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

Start the database (optional for this initial health-only API, required by later
phases):

```powershell
docker compose up -d postgres
```

Start the API in one terminal:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000 --env-file .env
```

Open `http://localhost:8000/docs` for OpenAPI docs or
`http://localhost:8000/api/v1/health` for the health response.

Start the frontend in a second terminal:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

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

Prepare the blockchain workspace in a third terminal. Compilation will not be useful
until the contract phase adds `PropertyRegistry.sol`, but this installs the intended
Hardhat toolchain:

```powershell
Set-Location blockchain
npm install
```

## Verification commands

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
pytest

Set-Location ..\frontend
npm run lint
npm run build

Set-Location ..\blockchain
npm run compile
```

## Development notes

Use `.env.example` as the configuration template and never commit real credentials.
Do not represent an IPFS operation or a blockchain transaction as successful until a
real upload response or confirmed transaction receipt exists. See `AGENTS.md` before
starting a feature phase.
