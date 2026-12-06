# Deployment scripts

- `deploy.js` deploys `PropertyRegistry` to the target Hardhat network (for
  example, `npm run deploy:localhost` from `blockchain/`).
- The script prints the deployed contract address, network chain ID, and
  authorized registrar address (`deployer.address`, authorized automatically in
  the constructor) for configuring `backend/.env`.
