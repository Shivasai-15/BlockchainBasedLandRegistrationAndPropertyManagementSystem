# Blockchain Land Management — Contributor Guide

## Project scope

Build a college major project: a **Blockchain-Based Land Registration and Property
Management System** using smart contracts, IPFS, and GIS. The architecture is one
modular FastAPI backend, a React frontend with separate citizen and government
sections, PostgreSQL/PostGIS, Solidity/Hardhat, Web3.py, IPFS, React Leaflet, and
Python QR-code generation. It is not a microservices or AI project.

## Product requirements

### Citizen portal

- Registration, JWT login, and dashboard.
- Create, view, and manage properties; upload documents; submit registrations;
  track status; view locations; and generate verification QR codes.
- View tax details/notices, browse and list marketplace properties, and request
  ownership transfers.

### Government portal

- Secure official login and statistics dashboard.
- Property/application review, approve/reject remarks, blockchain initiation only
  after approval, transfer review, transaction/map/audit views, and tax/notice
  administration.

### Registration workflow and privacy

1. A citizen uploads property documents and submits an application.
2. The backend encrypts documents before IPFS storage.
3. Store CID and document hash in PostgreSQL; do not store document contents on
   chain.
4. An official reviews and approves or rejects with remarks.
5. Only approved records may initiate blockchain registration.
6. Mark blockchain registration complete only after a real confirmed transaction.

Personal information and documents remain off-chain. Public QR verification pages
must expose only safe, public verification data. Property boundaries use PostGIS and
must receive a basic overlap check.

## Smart-contract target

`blockchain/contracts/PropertyRegistry.sol` will eventually implement
`registerProperty`, `transferOwnership`, `verifyProperty`, `getPropertyHistory`, and
`updateDocumentHash`. Approved registration and transfer actions must be restricted
to authorized officials.

## Engineering rules

- Work in small, tested phases. Do not generate all modules at once.
- Inspect the repository and existing work before editing. Preserve unrelated user
  changes.
- Use beginner-friendly, maintainable TypeScript and Python with clear modules.
- Use PostgreSQL as the primary database and Docker Compose for local PostGIS.
- Apply validation, useful errors, JWT/password hashing, and role-based access
  control as each feature is introduced.
- Never fake a blockchain confirmation or claim an IPFS upload succeeded without
  an actual successful response.
- Keep real credentials out of Git. Add and maintain `.env.example` files.
- Run relevant formatting, tests, and builds after every phase; fix failures before
  moving on. Record the commands and outcome in the handoff.
- Keep migrations, API schemas, contract ABI/deployments, and frontend API types in
  sync when they are introduced.

## Repository layout

- `frontend/` — React, TypeScript, Vite, Tailwind, citizen and government UI.
- `backend/` — modular FastAPI application, database, integrations, and tests.
- `blockchain/` — Solidity contracts, Hardhat configuration, tests, and scripts.
- `docs/` — architecture, roadmap, and operational documentation.
- `docker-compose.yml` — local PostgreSQL/PostGIS only.

## Current phase boundary

This initial phase provides only project scaffolding and health checks. Do not add
authentication, property workflows, database models, IPFS, map features, QR codes,
or smart-contract behavior until a later explicit phase.


# Current Project Status and Development Handoff

## Project
Blockchain-Based Land Registration and Property
Management System Using Smart Contracts, IPFS and GIS.

## Project objective
A web application with two portals:

1. Citizen Portal
2. Government Official Portal

Citizens manage properties, upload documents, apply
for land registration, view GIS maps, generate QR codes,
browse marketplace listings, view tax information
and request ownership transfers.

Government officials review applications, approve
registrations, manage ownership transfers, maintain
tax records, send notices and monitor blockchain records.

## Technology stack

Frontend:
- React
- TypeScript
- Vite
- Tailwind CSS
- React Leaflet

Backend:
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- PostGIS
- JWT authentication

Blockchain:
- Solidity
- Hardhat
- Web3.py

Storage:
- IPFS
- AES-256-GCM document encryption

## Development history

The project was initially developed using OpenAI Codex
and continued using GitHub Copilot.

The intended completed phases are:

Phase 1: Authentication and dashboards.
Phase 2: Property management and registration.
Phase 3: Government application approval and rejection.
Phase 4: IPFS document management.
Phase 5: Blockchain integration.
Phase 6: GIS and QR verification.
Phase 7: Marketplace, taxes and notices.

IMPORTANT:
These phases were intended to be completed before
switching to Antigravity. Inspect the actual code and
tests to verify their implementation. Do not assume
that every feature is complete.

## Next development phase

Phase 8: Complete system testing, bug fixing,
integration verification and documentation.

## Development rules

- Read the existing code before making modifications.
- Do not recreate already implemented modules.
- Preserve working functionality.
- Do not overwrite existing files unnecessarily.
- Use the existing architecture.
- Do not introduce unnecessary technologies.
- Do not use fake IPFS or blockchain responses.
- Do not invent test results.
- Run tests after making changes.
- Report all modified files and actual test results.
- Explain important changes clearly.

The application should remain suitable for a college
major-project demonstration and academic publication.
