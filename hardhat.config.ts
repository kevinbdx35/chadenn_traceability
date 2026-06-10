import { HardhatUserConfig } from "hardhat/config";
import "@vechain/sdk-hardhat-plugin";
import "@nomicfoundation/hardhat-ethers";
import "@nomicfoundation/hardhat-chai-matchers";
import "@typechain/hardhat";
import "hardhat-gas-reporter";
import "solidity-coverage";
import * as dotenv from "dotenv";

dotenv.config();

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },

  networks: {
    // Réseau local Hardhat — utilisé pour les tests unitaires (pas besoin de Docker)
    hardhat: {},

    // Thor solo node local (Docker)
    // Clés pré-financées disponibles dans la doc VeChain SDK
    vechain_solo: {
      url: process.env.SOLO_URL ?? "http://localhost:8669",
      accounts: process.env.SOLO_PRIVATE_KEY
        ? [process.env.SOLO_PRIVATE_KEY]
        : [],
    },

    // Testnet VeChain public
    vechain_testnet: {
      url: process.env.TESTNET_URL ?? "https://testnet.vechain.org",
      accounts: process.env.TESTNET_PRIVATE_KEY
        ? [process.env.TESTNET_PRIVATE_KEY]
        : [],
    },
  },

  typechain: {
    outDir: "typechain-types",
    target: "ethers-v6",
  },

  gasReporter: {
    enabled: process.env.REPORT_GAS === "true",
    currency: "USD",
  },

  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

export default config;
