# Local PropertyRegistry development

This Hardhat workspace targets only the local development network by default.
`PropertyRegistry` stores opaque bytes32 property/owner references and encrypted
document-hash commitments; the API performs registration and transfers through an
authorized registrar account.

## Install and test

```powershell
npm install
npm run compile
npm test
```

## Start the local chain and deploy

Start the JSON-RPC node and leave it running:

```powershell
npm run node
```

The node prints development accounts and private keys. Copy a local key into
`.env` as `DEPLOYER_PRIVATE_KEY`; never use or commit a real wallet key. In a
second terminal, deploy to the running node:

```powershell
npm run deploy:localhost
```

The script prints the contract address and authorized registrar. Configure the
FastAPI `backend/.env` with:

```dotenv
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_CHAIN_ID=31337
BLOCKCHAIN_CONTRACT_ADDRESS=<deployed address>
BLOCKCHAIN_PRIVATE_KEY=<same local development key>
BLOCKCHAIN_ABI_PATH=blockchain/artifacts/contracts/PropertyRegistry.sol/PropertyRegistry.json
```

The API signer must be authorized in the deployed contract. The deployer is
authorized by construction. Keep the chain process running while FastAPI and the
frontend use it: stopping the Hardhat node resets its in-memory contracts and
transactions.
