# Contracts

- `PropertyRegistry.sol` (Solidity `^0.8.28`) stores opaque `bytes32` property
  and owner references, encrypted document-hash commitments, and ownership
  history.
- Personal identity data and raw document contents stay off-chain in PostgreSQL
  and encrypted IPFS storage.
- Registration, ownership transfers, and document-hash updates (`registerProperty`,
  `transferOwnership`, `updateDocumentHash`) are restricted to authorized
  registrars managed by the contract owner via `setRegistrar`.
