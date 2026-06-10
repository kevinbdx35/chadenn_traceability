/**
 * Demo : parcours complet d'un produit alimentaire
 *   récolte → transport → transformation → transport → réception → lecture consommateur
 *
 * Usage : npm run demo  (solo node Docker requis)
 */
import { ethers } from "hardhat";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { deployVeChain, getVeChainEvents, decodeEvent } from "./_vechain-deploy";

async function main() {
  console.log("══════════════════════════════════════════════════════");
  console.log("  CHADENN — Demo : traçabilité alimentaire sur VeChain");
  console.log("══════════════════════════════════════════════════════\n");

  const [admin] = await ethers.getSigners();
  console.log(`Compte demo : ${admin.address}\n`);

  // ── 1. Déploiement (ou réutilisation des contrats existants) ──────────

  const soloFile = join(__dirname, "../deployments/solo.json");
  let rmAddress: string;
  let brAddress: string;

  if (existsSync(soloFile)) {
    const saved = JSON.parse(readFileSync(soloFile, "utf8"));
    rmAddress = saved.contracts.RoleManager;
    brAddress = saved.contracts.BatchRegistry;
    console.log("1/8  Réutilisation des contrats déployés...");
  } else {
    console.log("1/8  Déploiement des contrats...");
    const RMFactory = await ethers.getContractFactory("RoleManager");
    const roleManager = await deployVeChain(RMFactory, [admin.address], admin);
    rmAddress = await roleManager.getAddress();

    const BRFactory = await ethers.getContractFactory("BatchRegistry");
    const registry  = await deployVeChain(BRFactory, [rmAddress], admin);
    brAddress = await registry.getAddress();

    writeFileSync(soloFile, JSON.stringify({
      network: "solo", deployer: admin.address,
      contracts: { RoleManager: rmAddress, BatchRegistry: brAddress },
      timestamp: new Date().toISOString(),
    }, null, 2));
  }

  const roleManager = (await ethers.getContractFactory("RoleManager")).attach(rmAddress);
  const registry    = (await ethers.getContractFactory("BatchRegistry")).attach(brAddress);

  console.log(`     RoleManager   : ${rmAddress}`);
  console.log(`     BatchRegistry : ${brAddress}\n`);

  // Mettre à jour le .env frontend automatiquement
  const frontendEnv = join(__dirname, "../frontend/.env");
  writeFileSync(frontendEnv,
    `VITE_NODE_URL=http://localhost:8669\nVITE_GENESIS=solo\n` +
    `VITE_BATCH_REGISTRY_ADDRESS=${brAddress}\n` +
    `VITE_ROLE_MANAGER_ADDRESS=${rmAddress}\n`
  );
  console.log(`     frontend/.env synchronisé\n`);

  const brIface = registry.interface;

  // ── 2. Attribution des rôles ──────────────────────────────────────────

  console.log("2/8  Attribution des rôles au compte démo...");
  const roles = ["PRODUCER_ROLE","PROCESSOR_ROLE","LOGISTICIAN_ROLE","DISTRIBUTOR_ROLE"];
  for (const r of roles) {
    const tx = await (roleManager as any).grantActorRole(
      ethers.keccak256(ethers.toUtf8Bytes(r)), admin.address
    );
    await tx.wait();
  }
  console.log(`     Tous les rôles attribués à ${admin.address}\n`);

  // ── 3. Récolte ────────────────────────────────────────────────────────

  console.log("3/8  Récolte : création du lot de tomates cerises...");
  const now = Math.floor(Date.now() / 1000);
  const tx3 = await (registry as any).createBatch(
    "Tomates cerises bio", "PARCELLE-PROVENCE-42", now, "QmTomatoCert123", []
  );
  const r3 = await tx3.wait();
  const ev3 = await getVeChainEvents(r3.hash);
  const tomatoBatchId = decodeEvent(brIface, ev3, "BatchCreated").args.batchId;

  console.log(`     Lot créé  : ${tomatoBatchId}`);
  console.log(`     Produit   : Tomates cerises bio\n`);

  // ── 4. Transport champ → usine ────────────────────────────────────────

  console.log("4/8  Transport champ → usine de transformation...");
  await (await (registry as any).addTransportCheckpoint(
    tomatoBatchId, 4, 8, 180, "QmTransportLog1"
  )).wait();
  console.log(`     Température : 4°C – 8°C, durée : 3 h\n`);

  // ── 5a. Split ─────────────────────────────────────────────────────────

  console.log("5/8  Transformation : split + fusion → sauce tomate...");
  const tx5 = await (registry as any).splitBatch(tomatoBatchId, [
    { productType: "Tomates cerises — Lot A 20kg", parcelId: "LOT-A", ipfsRef: "QmLotA" },
    { productType: "Tomates cerises — Lot B 30kg", parcelId: "LOT-B", ipfsRef: "QmLotB" },
  ]);
  const ev5 = await getVeChainEvents((await tx5.wait()).hash);
  const [lotA] = decodeEvent(brIface, ev5, "BatchSplit").args.childIds as string[];
  console.log(`     Split → Lot A : ${lotA}`);

  // ── 5b. Basilic ───────────────────────────────────────────────────────

  const tx5b = await (registry as any).createBatch(
    "Basilic frais", "PARCELLE-PROVENCE-08", now, "QmBasilCert", []
  );
  const ev5b = await getVeChainEvents((await tx5b.wait()).hash);
  const basilId = decodeEvent(brIface, ev5b, "BatchCreated").args.batchId;
  console.log(`     Basilic créé  : ${basilId}`);

  // ── 5c. Fusion → Sauce ────────────────────────────────────────────────

  const tx5c = await (registry as any).addTransformationCheckpoint(
    [lotA, basilId], "Sauce tomate basilic bio — 15 bocaux",
    "QmSauceRecette", "Cuisson 45min à 90°C puis stérilisation"
  );
  const ev5c = await getVeChainEvents((await tx5c.wait()).hash);
  const sauceBatchId = decodeEvent(brIface, ev5c, "BatchCreated").args.batchId;
  console.log(`     Sauce créée   : ${sauceBatchId}\n`);

  // ── 6. Transport usine → magasin ──────────────────────────────────────

  console.log("6/8  Transport usine → magasin...");
  await (await (registry as any).addTransportCheckpoint(
    sauceBatchId, 10, 18, 300, "QmTransportLog2"
  )).wait();
  console.log(`     Température : 10°C – 18°C, durée : 5 h\n`);

  // ── 7. Réception magasin ──────────────────────────────────────────────

  console.log("7/8  Réception en magasin...");
  await (await (registry as any).addReceptionCheckpoint(
    sauceBatchId, "NATURALIA-PARIS-11", "48 Rue Oberkampf, 75011 Paris", "QmReception"
  )).wait();
  console.log(`     Magasin : NATURALIA-PARIS-11\n`);

  // ── 8. Lecture consommateur ───────────────────────────────────────────

  console.log("8/8  Lecture consommateur (QR code → /batch/:id)\n");
  console.log(`     URL : http://localhost:5173/batch/${sauceBatchId}\n`);

  // Lecture via l'API REST VeChain Thorest v2 (POST /accounts/*)
  const SOLO_URL = process.env.SOLO_URL ?? "http://localhost:8669";
  const brAddr = await registry.getAddress();

  async function callBatch(batchId: string) {
    const callData = brIface.encodeFunctionData("getBatchHistory", [batchId]);
    const resp = await fetch(`${SOLO_URL}/accounts/*`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clauses: [{ to: brAddr, value: "0x0", data: callData }],
        caller: admin.address,
      }),
    });
    const results = await resp.json();
    const r = results[0];
    if (r.reverted) throw new Error("getBatchHistory revert: " + r.vmError);
    return brIface.decodeFunctionResult("getBatchHistory", r.data)[0];
  }

  const callResult = { reverted: false, data: null as any };
  const sauce = await callBatch(sauceBatchId);

  {
    const typeLabel = ["CRÉATION","TRANSFORMATION","TRANSPORT","RÉCEPTION"];

    console.log(`  Produit  : ${sauce.productType}`);
    console.log(`  Créateur : ${sauce.creator}`);
    console.log(`  Parents  : ${sauce.parentIds.join(", ")}\n`);
    console.log(`  Checkpoints (${sauce.history.length}) :`);
    for (const cp of sauce.history) {
      const ts = new Date(Number(cp.timestamp) * 1000).toISOString();
      console.log(`    [${typeLabel[Number(cp.cpType)].padEnd(14)}]  ${ts}`);
    }

    console.log("\n  Arbre de provenance :");
    console.log(`  └── ${sauce.productType} (${sauceBatchId.slice(0,12)}…)`);
    for (const pid of sauce.parentIds as string[]) {
      const p = await callBatch(pid);
      console.log(`      ├── ${p.productType} (${pid.slice(0,12)}…)`);
      for (const gpid of p.parentIds as string[]) {
        const gp = await callBatch(gpid);
        console.log(`      │   └── ${gp.productType} (${gpid.slice(0,12)}…)`);
      }
    }
  }

  console.log("\n══════════════════════════════════════════════════════");
  console.log("  Demo terminée avec succès ✓");
  console.log(`\n  Ouvrir le frontend :`);
  console.log(`    cd frontend && npm run dev`);
  console.log(`    → http://localhost:5173/batch/${sauceBatchId}`);
  console.log("══════════════════════════════════════════════════════");
}

main().catch((e) => { console.error(e); process.exit(1); });
