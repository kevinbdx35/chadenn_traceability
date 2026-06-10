import { ethers } from "hardhat";
import { writeFileSync } from "fs";
import { join } from "path";
import { deployVeChain } from "./_vechain-deploy";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deployer :", deployer.address);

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
    network:   "solo",
    deployer:  deployer.address,
    contracts: { RoleManager: rmAddress, BatchRegistry: brAddress },
    timestamp: new Date().toISOString(),
  };

  writeFileSync(
    join(__dirname, "../deployments/solo.json"),
    JSON.stringify(deployment, null, 2)
  );
  console.log("\nSaved → deployments/solo.json");
}

main().catch((e) => { console.error(e); process.exit(1); });
