# Implementation roadmap

Each phase ends with formatting, focused tests, and a documented result before the
next begins.

1. **Foundation (complete):** repository guidance, React/Vite shell, FastAPI health
   API, Docker Compose PostGIS, and Hardhat workspace.
2. **Backend core (complete):** settings, database connection, Alembic migrations
   (`0001`–`0005`), ORM models, API versioning (`/api/v1`), Pydantic validation, and
   SQLite/PostGIS test setup.
3. **Identity and access (complete):** PostgreSQL-backed users, Argon2 password
   hashing, JWT access tokens with server-side logout revocation, role guards,
   citizen/official portal routes, and a gated development-official seed command.
4. **Property management, application review, and documents (complete):** protected
   citizen property CRUD, draft/submitted tracking, official approval/rejection,
   audit logs, and AES-256-GCM encrypted IPFS Kubo document upload/retrieval.
5. **Blockchain integration (complete):** `PropertyRegistry.sol`, Hardhat contract
   tests/deployment, Web3.py adapter, approval-gated official registration and
   transfers, receipt confirmation, transaction persistence, and role-protected
   verification/history.
6. **GIS and QR verification (complete):** PostGIS polygon boundaries, citizen-owned
   and government-inventory React Leaflet maps, validation and projected-UTM overlap
   checks that permit shared edges, random per-property verification tokens, QR
   generation, and a public page that omits identity and private document data.
7. **Marketplace, transfers, taxes, notices, and multi-page UI (complete in code;
   pending full live E2E verification):** citizen marketplace listings, purchase
   interests, official-reviewed ownership transfers, annual property taxes, global
   and targeted notices, plus multi-page frontend navigation (Navbar, Home, About,
   Contact, Draft Property workspace, Citizen/Government portals, Audit Logs UI,
   and User Settings).
8. **System testing, bug fixing, and delivery (next / in progress):** live E2E
   verification against PostgreSQL/PostGIS + IPFS Kubo + Hardhat node, resolving
   minor workflow gaps (post-approval document updates, rejecting failed transfers,
   tax/notice audit logging), frontend automated tests, and final documentation.

No phase may simulate a successful IPFS upload or confirmed blockchain transaction.
