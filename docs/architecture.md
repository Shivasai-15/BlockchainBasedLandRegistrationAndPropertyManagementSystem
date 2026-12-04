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
- **FastAPI:** Validates requests and permissions, AES-256-GCM encrypts documents
  before Kubo upload, persists document metadata/CID/encrypted hash, submits Web3.py
  operations, waits for actual receipts, and writes audit events.
- **PostgreSQL/PostGIS:** Main system of record. It stores users, roles,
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
visible for review. When a citizen saves a parcel boundary, the GIS module validates
it in PostGIS and rejects positive-area overlaps. It transforms candidate
intersections to the local UTM zone for square-meter calculations; shared edges
have zero overlap area and are allowed. Citizen map queries are owner-scoped, while
officials can view the inventory.

Each property receives a random verification token used to generate a QR link. Its
public endpoint returns basic property details, registration status, and applicable
blockchain registration information. It never reveals owner identity, address,
private documents, document hashes, or IPFS CIDs.

## Initial setup status

The current implementation includes identity/access control, citizen property
management, government application review, encrypted IPFS documents, local Hardhat
blockchain integration, PostGIS boundaries, React Leaflet maps, and public QR
verification. Only government officials can initiate a contract registration, and
the API accepts only approved applications with documents.
PostgreSQL records transaction attempts and confirms registration/ownership changes
only after successful mined receipts. Pending signed transactions retain their
transaction hash for safe reconciliation; the signed payload is removed after a
confirmed or reverted receipt. Contract state contains only domain-separated
opaque property/owner references and a manifest hash of encrypted document hashes.
