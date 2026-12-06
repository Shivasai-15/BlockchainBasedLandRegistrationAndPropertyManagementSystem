# Contract tests

- `PropertyRegistry.js` contains the Hardhat/Mocha/Chai test suite (4 test cases)
  covering registrar-gated `registerProperty`, `transferOwnership` and
  `getPropertyHistory`, `setRegistrar`, `updateDocumentHash`, and zero-reference /
  unregistered-property guards.
- Run with `npm test` from `blockchain/`.
