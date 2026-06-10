import { expect } from "chai";
import { ethers } from "hardhat";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import type { RoleManager } from "../typechain-types";

describe("RoleManager", () => {
  let roleManager: RoleManager;
  let admin: HardhatEthersSigner;
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;

  const PRODUCER_ROLE    = ethers.keccak256(ethers.toUtf8Bytes("PRODUCER_ROLE"));
  const PROCESSOR_ROLE   = ethers.keccak256(ethers.toUtf8Bytes("PROCESSOR_ROLE"));
  const LOGISTICIAN_ROLE = ethers.keccak256(ethers.toUtf8Bytes("LOGISTICIAN_ROLE"));
  const DISTRIBUTOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("DISTRIBUTOR_ROLE"));
  const DEFAULT_ADMIN_ROLE = ethers.ZeroHash;

  beforeEach(async () => {
    [admin, alice, bob] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("RoleManager");
    roleManager = (await Factory.deploy(admin.address)) as RoleManager;
    await roleManager.waitForDeployment();
  });

  // ── Setup ──────────────────────────────────────

  it("accorde DEFAULT_ADMIN_ROLE au déployeur", async () => {
    expect(await roleManager.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.be.true;
  });

  it("le déployeur n'a pas de rôle acteur par défaut", async () => {
    expect(await roleManager.hasRole(PRODUCER_ROLE, admin.address)).to.be.false;
  });

  // ── Attribution ────────────────────────────────

  it("admin peut attribuer PRODUCER_ROLE", async () => {
    await roleManager.grantActorRole(PRODUCER_ROLE, alice.address);
    expect(await roleManager.hasRole(PRODUCER_ROLE, alice.address)).to.be.true;
  });

  it("admin peut attribuer les 4 rôles acteurs", async () => {
    for (const role of [PRODUCER_ROLE, PROCESSOR_ROLE, LOGISTICIAN_ROLE, DISTRIBUTOR_ROLE]) {
      await roleManager.grantActorRole(role, alice.address);
      expect(await roleManager.hasRole(role, alice.address)).to.be.true;
    }
  });

  it("un compte peut cumuler plusieurs rôles", async () => {
    await roleManager.grantActorRole(PRODUCER_ROLE, alice.address);
    await roleManager.grantActorRole(LOGISTICIAN_ROLE, alice.address);
    expect(await roleManager.hasRole(PRODUCER_ROLE, alice.address)).to.be.true;
    expect(await roleManager.hasRole(LOGISTICIAN_ROLE, alice.address)).to.be.true;
  });

  // ── Révocation ─────────────────────────────────

  it("admin peut révoquer un rôle", async () => {
    await roleManager.grantActorRole(PRODUCER_ROLE, alice.address);
    await roleManager.revokeActorRole(PRODUCER_ROLE, alice.address);
    expect(await roleManager.hasRole(PRODUCER_ROLE, alice.address)).to.be.false;
  });

  it("la révocation d'un rôle non détenu ne plante pas", async () => {
    await expect(
      roleManager.revokeActorRole(PRODUCER_ROLE, alice.address)
    ).to.not.be.reverted;
  });

  // ── Contrôle d'accès ───────────────────────────

  it("non-admin ne peut pas attribuer de rôle", async () => {
    await expect(
      roleManager.connect(alice).grantActorRole(PRODUCER_ROLE, bob.address)
    ).to.be.reverted;
  });

  it("non-admin ne peut pas révoquer de rôle", async () => {
    await roleManager.grantActorRole(PRODUCER_ROLE, alice.address);
    await expect(
      roleManager.connect(bob).revokeActorRole(PRODUCER_ROLE, alice.address)
    ).to.be.reverted;
  });

  it("grantActorRole rejette un rôle inconnu", async () => {
    const fakeRole = ethers.keccak256(ethers.toUtf8Bytes("HACKER_ROLE"));
    await expect(
      roleManager.grantActorRole(fakeRole, alice.address)
    ).to.be.revertedWith("RoleManager: invalid role");
  });
});
