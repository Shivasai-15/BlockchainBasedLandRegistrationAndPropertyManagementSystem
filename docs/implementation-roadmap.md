# Implementation roadmap

Each phase ends with formatting, focused tests, and a documented result before the
next begins.

1. **Foundation (current):** repository guidance, React/Vite shell, FastAPI health
   API, Docker Compose PostGIS, and Hardhat workspace.
2. **Backend core:** settings, database connection, Alembic migrations, base models,
   API versioning, error handling, and test database strategy.
3. **Identity and access (complete):** PostgreSQL-backed users, Argon2 password
   hashing, JWT access tokens with server-side logout revocation, role guards,
   citizen/official portal sections, and a gated development-official seed command.
4. **Property management (complete):** protected property CRUD for citizens,
   PostgreSQL persistence, draft/submitted registration tracking, input validation,
   ownership isolation, and responsive citizen forms. GIS boundaries, overlap checks,
   and Leaflet map views remain a later GIS sub-phase.
5. **Application review (complete) / documents next:** official pending-review queue,
   approval/rejection remarks, role enforcement, citizen status updates, and audit
   logs are complete. The encrypted upload pipeline, verified IPFS adapter, and
   CID/hash persistence remain the next document sub-phase.
6. **Blockchain:** `PropertyRegistry.sol`, Hardhat contract tests/deployment, Web3.py
   adapter, receipt confirmation, transaction persistence, and public verification.
7. **Transfers and marketplace:** ownership-transfer approval flow, listings, safe
   browse/search views, and transaction history.
8. **Taxes, notices, QR, and auditing:** official administration, citizen views,
   privacy-safe QR pages, and full audit-history UI.
9. **Hardening and delivery:** authorization review, validation/security tests,
   accessibility, Docker deployment guidance, seed/demo data, and final documentation.

No phase may simulate a successful IPFS upload or confirmed blockchain transaction.
