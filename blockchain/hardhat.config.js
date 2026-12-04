require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  networks: {
    hardhat: { chainId: 31337 },
    localhost: {
      url: process.env.RPC_URL || "http://127.0.0.1:8545",
      chainId: 31337,
      ...(process.env.DEPLOYER_PRIVATE_KEY
        ? { accounts: [process.env.DEPLOYER_PRIVATE_KEY] }
        : {}),
    },
  },
};
