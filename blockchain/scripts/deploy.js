const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  const registry = await ethers.deployContract("PropertyRegistry");
  await registry.waitForDeployment();

  const network = await ethers.provider.getNetwork();
  const address = await registry.getAddress();
  console.log(`PropertyRegistry deployed to: ${address}`);
  console.log(`Network chain ID: ${network.chainId}`);
  console.log(`Authorized registrar: ${deployer.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
