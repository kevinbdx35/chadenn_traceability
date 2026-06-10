import { expect } from "chai";
import { ethers } from "hardhat";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import type { BatchRegistry, RoleManager } from "../typechain-types";

describe("BatchRegistry", () => {
  let registry: BatchRegistry;
  let roleManager: RoleManager;
  let admin: HardhatEthersSigner;
  let producer: HardhatEthersSigner;
  let processor: HardhatEthersSigner;
  let logistician: HardhatEthersSigner;
  let distributor: HardhatEthersSigner;
  let attacker: HardhatEthersSigner;

  const PRODUCER_ROLE    = ethers.keccak256(ethers.toUtf8Bytes("PRODUCER_ROLE"));
  const PROCESSOR_ROLE   = ethers.keccak256(ethers.toUtf8Bytes("PROCESSOR_ROLE"));
  const LOGISTICIAN_ROLE = ethers.keccak256(ethers.toUtf8Bytes("LOGISTICIAN_ROLE"));
  const DISTRIBUTOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("DISTRIBUTOR_ROLE"));

  beforeEach(async () => {
    [admin, producer, processor, logistician, distributor, attacker] =
      await ethers.getSigners();

    const RMFactory = await ethers.getContractFactory("RoleManager");
    roleManager = (await RMFactory.deploy(admin.address)) as RoleManager;
    await roleManager.waitForDeployment();

    const BRFactory = await ethers.getContractFactory("BatchRegistry");
    registry = (await BRFactory.deploy(
      await roleManager.getAddress()
    )) as BatchRegistry;
    await registry.waitForDeployment();

    await roleManager.grantActorRole(PRODUCER_ROLE, producer.address);
    await roleManager.grantActorRole(PROCESSOR_ROLE, processor.address);
    await roleManager.grantActorRole(LOGISTICIAN_ROLE, logistician.address);
    await roleManager.grantActorRole(DISTRIBUTOR_ROLE, distributor.address);
  });

  // ── Helper ────────────────────────────────────

  async function createBatch(overrides?: {
    productType?: string;
    parcelId?: string;
    harvestDate?: number;
    ipfsRef?: string;
    parentIds?: string[];
  }): Promise<string> {
    const p = {
      productType: "Tomates",
      parcelId: "PARCELLE-42",
      harvestDate: 0,
      ipfsRef: "QmTest",
      parentIds: [],
      ...overrides,
    };
    const tx = await registry
      .connect(producer)
      .createBatch(p.productType, p.parcelId, p.harvestDate, p.ipfsRef, p.parentIds);
    const receipt = await tx.wait();
    const event = receipt?.logs
      .map((log) => { try { return registry.interface.parseLog(log as any); } catch { return null; } })
      .find((e) => e?.name === "BatchCreated");
    if (!event) throw new Error("BatchCreated event not found");
    return event.args.batchId as string;
  }

  // ── createBatch ───────────────────────────────

  describe("createBatch", () => {
    it("producteur peut créer un lot", async () => {
      const id = await createBatch({ productType: "Fraises" });
      const info = await registry.getBatchHistory(id);
      expect(info.productType).to.equal("Fraises");
      expect(info.creator).to.equal(producer.address);
      expect(info.history.length).to.equal(1);
      expect(info.history[0].cpType).to.equal(0); // CREATION
    });

    it("émet l'event BatchCreated", async () => {
      await expect(
        registry.connect(producer).createBatch("Tomates", "P42", 0, "QmX", [])
      )
        .to.emit(registry, "BatchCreated")
        .withArgs(
          (id: string) => id !== ethers.ZeroHash,
          producer.address,
          "Tomates"
        );
    });

    it("émet l'event CheckpointAdded de type CREATION", async () => {
      await expect(
        registry.connect(producer).createBatch("Tomates", "P42", 0, "QmX", [])
      ).to.emit(registry, "CheckpointAdded");
    });

    it("utilise block.timestamp si harvestDate = 0", async () => {
      const id = await createBatch({ harvestDate: 0 });
      const info = await registry.getBatchHistory(id);
      expect(Number(info.harvestDate)).to.be.gt(0);
    });

    it("utilise la harvestDate fournie si non nulle", async () => {
      const ts = Math.floor(Date.now() / 1000) - 86400; // hier
      const id = await createBatch({ harvestDate: ts });
      const info = await registry.getBatchHistory(id);
      expect(Number(info.harvestDate)).to.equal(ts);
    });

    it("deux lots consécutifs ont des IDs distincts", async () => {
      const id1 = await createBatch();
      const id2 = await createBatch();
      expect(id1).to.not.equal(id2);
    });

    it("getBatchHistory retourne le bon lot", async () => {
      const id = await createBatch({ productType: "Cerises", parcelId: "P99", ipfsRef: "QmCerise" });
      const info = await registry.getBatchHistory(id);
      expect(info.parcelId).to.equal("P99");
      expect(info.ipfsRef).to.equal("QmCerise");
    });

    it("getBatchHistory sur ID inexistant reverte", async () => {
      await expect(
        registry.getBatchHistory(ethers.ZeroHash)
      ).to.be.revertedWith("BatchRegistry: batch not found");
    });

    it("non-producteur ne peut pas créer de lot", async () => {
      await expect(
        registry.connect(attacker).createBatch("Fake", "P", 0, "Qm", [])
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });
  });

  // ── addTransformationCheckpoint (merge) ───────

  describe("addTransformationCheckpoint (merge N→1)", () => {
    it("transformateur fusionne 2 lots en 1", async () => {
      const id1 = await createBatch({ productType: "Tomates" });
      const id2 = await createBatch({ productType: "Basilic" });

      const tx = await registry
        .connect(processor)
        .addTransformationCheckpoint([id1, id2], "Sauce Tomate", "QmSauce", "cuisson");
      const receipt = await tx.wait();
      const ev = receipt?.logs
        .map((l) => { try { return registry.interface.parseLog(l as any); } catch { return null; } })
        .find((e) => e?.name === "BatchCreated");
      const outputId = ev!.args.batchId as string;

      const info = await registry.getBatchHistory(outputId);
      expect(info.productType).to.equal("Sauce Tomate");
      expect(info.parentIds).to.deep.equal([id1, id2]);
      expect(info.history[0].cpType).to.equal(1); // TRANSFORMATION
    });

    it("les lots parents référencent le lot enfant", async () => {
      const id1 = await createBatch();
      const id2 = await createBatch();
      const tx = await registry
        .connect(processor)
        .addTransformationCheckpoint([id1, id2], "Output", "QmO", "mix");
      const receipt = await tx.wait();
      const ev = receipt?.logs
        .map((l) => { try { return registry.interface.parseLog(l as any); } catch { return null; } })
        .find((e) => e?.name === "BatchCreated");
      const outputId = ev!.args.batchId as string;

      const p1 = await registry.getBatchHistory(id1);
      const p2 = await registry.getBatchHistory(id2);
      expect(p1.childIds).to.include(outputId);
      expect(p2.childIds).to.include(outputId);
    });

    it("émet BatchMerged pour N > 1 entrées", async () => {
      const id1 = await createBatch();
      const id2 = await createBatch();
      await expect(
        registry.connect(processor).addTransformationCheckpoint([id1, id2], "O", "Qm", "p")
      ).to.emit(registry, "BatchMerged");
    });

    it("n'émet PAS BatchMerged pour N = 1 entrée", async () => {
      const id1 = await createBatch();
      await expect(
        registry.connect(processor).addTransformationCheckpoint([id1], "O", "Qm", "p")
      ).to.not.emit(registry, "BatchMerged");
    });

    it("rejette une liste d'entrées vide", async () => {
      await expect(
        registry.connect(processor).addTransformationCheckpoint([], "O", "Qm", "p")
      ).to.be.revertedWith("BatchRegistry: empty inputs");
    });

    it("rejette un lot d'entrée inexistant", async () => {
      await expect(
        registry.connect(processor).addTransformationCheckpoint(
          [ethers.ZeroHash], "O", "Qm", "p"
        )
      ).to.be.revertedWith("BatchRegistry: input not found");
    });

    it("non-transformateur ne peut pas appeler addTransformationCheckpoint", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(attacker).addTransformationCheckpoint([id], "Fake", "Qm", "p")
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });
  });

  // ── splitBatch ────────────────────────────────

  describe("splitBatch (1→N)", () => {
    it("transformateur scinde 1 lot en 3", async () => {
      const parentId = await createBatch({ productType: "Pommes" });
      const children = [
        { productType: "Carton A", parcelId: "CA", ipfsRef: "QmA" },
        { productType: "Carton B", parcelId: "CB", ipfsRef: "QmB" },
        { productType: "Carton C", parcelId: "CC", ipfsRef: "QmC" },
      ];

      const tx = await registry.connect(processor).splitBatch(parentId, children);
      const receipt = await tx.wait();
      const ev = receipt?.logs
        .map((l) => { try { return registry.interface.parseLog(l as any); } catch { return null; } })
        .find((e) => e?.name === "BatchSplit");

      expect(ev!.args.parentId).to.equal(parentId);
      expect(ev!.args.childIds.length).to.equal(3);

      const parent = await registry.getBatchHistory(parentId);
      expect(parent.childIds.length).to.equal(3);
    });

    it("chaque enfant pointe vers le parent", async () => {
      const parentId = await createBatch();
      const tx = await registry.connect(processor).splitBatch(parentId, [
        { productType: "A", parcelId: "A", ipfsRef: "QmA" },
        { productType: "B", parcelId: "B", ipfsRef: "QmB" },
      ]);
      const receipt = await tx.wait();
      const ev = receipt?.logs
        .map((l) => { try { return registry.interface.parseLog(l as any); } catch { return null; } })
        .find((e) => e?.name === "BatchSplit");
      const [cA, cB] = ev!.args.childIds as string[];

      const childA = await registry.getBatchHistory(cA);
      const childB = await registry.getBatchHistory(cB);
      expect(childA.parentIds[0]).to.equal(parentId);
      expect(childB.parentIds[0]).to.equal(parentId);
    });

    it("rejette un split avec moins de 2 enfants", async () => {
      const parentId = await createBatch();
      await expect(
        registry.connect(processor).splitBatch(parentId, [
          { productType: "Solo", parcelId: "S", ipfsRef: "QmS" },
        ])
      ).to.be.revertedWith("BatchRegistry: split requires at least 2 children");
    });

    it("rejette un split sur un lot inexistant", async () => {
      await expect(
        registry.connect(processor).splitBatch(ethers.ZeroHash, [
          { productType: "A", parcelId: "A", ipfsRef: "QmA" },
          { productType: "B", parcelId: "B", ipfsRef: "QmB" },
        ])
      ).to.be.revertedWith("BatchRegistry: batch not found");
    });

    it("non-transformateur ne peut pas splitter", async () => {
      const parentId = await createBatch();
      await expect(
        registry.connect(attacker).splitBatch(parentId, [
          { productType: "A", parcelId: "A", ipfsRef: "QmA" },
          { productType: "B", parcelId: "B", ipfsRef: "QmB" },
        ])
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });
  });

  // ── addTransportCheckpoint ────────────────────

  describe("addTransportCheckpoint", () => {
    it("logisticien ajoute un checkpoint transport", async () => {
      const id = await createBatch();
      await registry.connect(logistician).addTransportCheckpoint(id, -2, 8, 120, "QmT");
      const info = await registry.getBatchHistory(id);
      expect(info.history.length).to.equal(2);
      expect(info.history[1].cpType).to.equal(2); // TRANSPORT
      expect(info.history[1].actor).to.equal(logistician.address);
    });

    it("rejette un lot inexistant", async () => {
      await expect(
        registry.connect(logistician).addTransportCheckpoint(ethers.ZeroHash, 0, 10, 60, "Qm")
      ).to.be.revertedWith("BatchRegistry: batch not found");
    });

    it("non-logisticien ne peut pas ajouter de transport", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(attacker).addTransportCheckpoint(id, 0, 10, 60, "Qm")
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });

    it("producteur ne peut pas ajouter de transport", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(producer).addTransportCheckpoint(id, 0, 10, 60, "Qm")
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });
  });

  // ── addReceptionCheckpoint ────────────────────

  describe("addReceptionCheckpoint", () => {
    it("distributeur ajoute une réception", async () => {
      const id = await createBatch();
      await registry
        .connect(distributor)
        .addReceptionCheckpoint(id, "STORE-001", "Paris 75001", "QmR");
      const info = await registry.getBatchHistory(id);
      expect(info.history.length).to.equal(2);
      expect(info.history[1].cpType).to.equal(3); // RECEPTION
    });

    it("non-distributeur ne peut pas réceptionner", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(attacker).addReceptionCheckpoint(id, "S", "L", "Qm")
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });
  });

  // ── Cycle de vie complet ──────────────────────

  describe("cycle de vie complet", () => {
    it("récolte → transport → réception", async () => {
      const id = await createBatch({ productType: "Fraises", parcelId: "F42" });

      await registry.connect(logistician).addTransportCheckpoint(id, 2, 6, 240, "QmT");
      await registry
        .connect(distributor)
        .addReceptionCheckpoint(id, "SUPER-7", "Lyon", "QmR");

      const info = await registry.getBatchHistory(id);
      expect(info.history.length).to.equal(3);
      expect(info.history[0].cpType).to.equal(0); // CREATION
      expect(info.history[1].cpType).to.equal(2); // TRANSPORT
      expect(info.history[2].cpType).to.equal(3); // RECEPTION
    });

    it("arbre de provenance : split + merge + transport", async () => {
      // 1. Producteur récolte du blé
      const bleId = await createBatch({ productType: "Blé" });

      // 2. Transformateur scinde en 2 portions
      const splitTx = await registry.connect(processor).splitBatch(bleId, [
        { productType: "Blé Lot A", parcelId: "A", ipfsRef: "QmA" },
        { productType: "Blé Lot B", parcelId: "B", ipfsRef: "QmB" },
      ]);
      const sr = await splitTx.wait();
      const sev = sr?.logs
        .map((l) => { try { return registry.interface.parseLog(l as any); } catch { return null; } })
        .find((e) => e?.name === "BatchSplit");
      const [lotA] = sev!.args.childIds as string[];

      // 3. Producteur crée un lot de levure indépendant
      const levureId = await createBatch({ productType: "Levure" });

      // 4. Transformateur fusionne Lot A + Levure → Pain
      const mergeTx = await registry
        .connect(processor)
        .addTransformationCheckpoint([lotA, levureId], "Pain", "QmPain", "boulangerie");
      const mr = await mergeTx.wait();
      const mev = mr?.logs
        .map((l) => { try { return registry.interface.parseLog(l as any); } catch { return null; } })
        .find((e) => e?.name === "BatchCreated");
      const painId = mev!.args.batchId as string;

      // 5. Transport
      await registry.connect(logistician).addTransportCheckpoint(painId, 5, 20, 60, "QmT");

      // Vérifications
      const pain = await registry.getBatchHistory(painId);
      expect(pain.parentIds).to.include(lotA);
      expect(pain.parentIds).to.include(levureId);
      expect(pain.history.length).to.equal(2); // TRANSFORMATION + TRANSPORT

      const lotAInfo = await registry.getBatchHistory(lotA);
      expect(lotAInfo.parentIds[0]).to.equal(bleId);
      expect(lotAInfo.childIds).to.include(painId);

      const ble = await registry.getBatchHistory(bleId);
      expect(ble.childIds).to.include(lotA);
    });
  });

  // ── Tentatives non autorisées ─────────────────

  describe("tentatives d'écriture non autorisées", () => {
    it("attacker ne peut pas créer de lot", async () => {
      await expect(
        registry.connect(attacker).createBatch("Fake", "P", 0, "Qm", [])
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });

    it("logisticien ne peut pas créer de lot", async () => {
      await expect(
        registry.connect(logistician).createBatch("Fake", "P", 0, "Qm", [])
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });

    it("distributeur ne peut pas merger des lots", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(distributor).addTransformationCheckpoint([id], "Fake", "Qm", "p")
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });

    it("producteur ne peut pas réceptionner", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(producer).addReceptionCheckpoint(id, "S", "L", "Qm")
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });

    it("attacker ne peut pas splitter", async () => {
      const id = await createBatch();
      await expect(
        registry.connect(attacker).splitBatch(id, [
          { productType: "A", parcelId: "A", ipfsRef: "QmA" },
          { productType: "B", parcelId: "B", ipfsRef: "QmB" },
        ])
      ).to.be.revertedWith("BatchRegistry: unauthorized");
    });
  });
});
