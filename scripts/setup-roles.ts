/**
 * Attribue les 4 rôles acteurs à l'adresse passée en argument (ou au deployer).
 * Usage : npx hardhat run scripts/setup-roles.ts --network vechain_solo
 */
import { ethers } from "hardhat";
import { readFileSync } from "fs";
import { join } from "path";

async function main() {
  const [admin] = await ethers.getSigners();
  const saved   = JSON.parse(readFileSync(join(__dirname, "../deployments/solo.json"), "utf8"));

  const roleManager = (await ethers.getContractFactory("RoleManager"))
    .attach(saved.contracts.RoleManager);

  const target  = process.env.TARGET ?? admin.address;
  const roles   = ["PRODUCER_ROLE", "PROCESSOR_ROLE", "LOGISTICIAN_ROLE", "DISTRIBUTOR_ROLE"];

  console.log(`\nAdmin    : ${admin.address}`);
  console.log(`Target   : ${target}`);
  console.log(`Contract : ${saved.contracts.RoleManager}\n`);

  for (const name of roles) {
    const hash = ethers.keccak256(ethers.toUtf8Bytes(name));
    const tx   = await (roleManager as any).grantActorRole(hash, target);
    await tx.wait();
    console.log(`✅  ${name}`);
  }

  console.log("\nTous les rôles attribués. Connecte VeWorld et utilise les dashboards.");
}

main().catch((e) => { console.error(e); process.exit(1); });
