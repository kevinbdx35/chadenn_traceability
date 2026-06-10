import { ethers } from "hardhat";
import { writeFileSync } from "fs";
import { join } from "path";
import { deployVeChain } from "./_vechain-deploy";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deployer :", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Balance  :", ethers.formatEther(balance), "VET");
  if (balance === 0n) {
    console.warn("WARNING: deployer a 0 VET — approvisionnez via https://faucet.vecha.in/");
  }

  console.log("Deploying RoleManager...");
  const RMFactory  = await ethers.getContractFactory("RoleManager");
  const roleManager = await deployVeChain(RMFactory, [deployer.address], deployer);
  const rmAddress  = await roleManager.getAddress();
  console.log("RoleManager :", rmAddress);

  console.log("Deploying BatchRegistry...");
  const BRFactory   = await ethers.getContractFactory("BatchRegistry");
  const batchRegistry = await deployVeChain(BRFactory, [rmAddress], deployer);
  const brAddress   = await batchRegistry.getAddress();
  console.log("BatchRegistry :", brAddress);

  const deployment = {
    network:   "testnet",
    deployer:  deployer.address,
    contracts: { RoleManager: rmAddress, BatchRegistry: brAddress },
    timestamp: new Date().toISOString(),
  };

  writeFileSync(
    join(__dirname, "../deployments/testnet.json"),
    JSON.stringify(deployment, null, 2)
  );
  console.log("\nSaved → deployments/testnet.json");
  console.log("Verify on explorer: https://explore-testnet.vechain.org");
}

main().catch((e) => { console.error(e); process.exit(1); });
