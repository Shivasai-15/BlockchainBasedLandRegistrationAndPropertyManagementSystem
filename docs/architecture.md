# Architecture

## Overview

The project is a modular monolith. A React single-page application calls one FastAPI
backend over HTTPS. FastAPI owns business rules, authentication, PostgreSQL/PostGIS
access, IPFS integration, QR generation, and blockchain transaction orchestration.
The application will not expose database, IPFS, or blockchain credentials to the
browser.

```text
React + TypeScript + Tailwind + Leaflet
                 |
              REST API
                 |
FastAPI modules: auth | properties | registrations | transfers | marketplace
                 | taxes/notices | audit | documents | GIS | blockchain
                 |
 PostgreSQL + PostGIS      IPFS        Ethereum-compatible network
 (system of record)   (encrypted docs) (hashes/status/history only)
```

## Responsibilities and data boundaries

- **Frontend:** Citizen and official route sections, forms, API presentation, and
  interactive map rendering. It never handles private signing keys.
- **FastAPI:** Validates requests and permissions, hashes/encrypts documents before
  IPFS upload, persists the CID/hash, submits Web3.py operations, waits for actual
  receipts, and writes audit events.
- **PostgreSQL/PostGIS:** Main system of record. It will store users, roles,
  property metadata, applications, document metadata, transactions, transfers,
  listings, taxes, notices, audit events, and geographic boundaries.
- **IPFS:** Stores encrypted document bytes. The CID alone is not authorization.
- **Smart contract:** Holds non-sensitive property identifiers, document hashes,
  ownership/address history, and verification state. Authorized officials perform
  approved actions.

## Trust and workflow rules

Application status changes are enforced server-side. The only permitted blockchain
path is `approved -> transaction submitted -> receipt confirmed -> blockchain
registered`. A failed, reverted, or absent receipt remains unregistered and is
visible for review. The GIS module will reject intersecting proposed boundaries
using PostGIS before an application can advance.

QR codes point to a public verification endpoint. That endpoint returns only an
opaque property reference and safe verification status; it must never reveal owner
contact details, raw documents, IPFS CIDs, or authentication-protected records.

## Initial setup status

The current implementation includes identity/access control, citizen property
management, and government application review. Property records and application
decisions are stored in PostgreSQL; official decisions create immutable audit-log
entries. Document upload, GIS boundaries, and blockchain registration are
intentionally not implemented yet.
