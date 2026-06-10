/**
 * Utilitaire de déploiement VeChain.
 *
 * Problème : @vechain/sdk-hardhat-plugin v1.x calcule l'adresse du contrat
 * avec la formule Ethereum (keccak256(rlp([sender, nonce]))), mais VeChain
 * utilise une formule différente. Le résultat de `factory.deploy().getAddress()`
 * est donc incorrect — le contrat n'existe pas à l'adresse retournée.
 *
 * Solution : envoyer la transaction de déploiement manuellement via
 * `signer.sendTransaction()` et récupérer l'adresse réelle depuis
 * le receipt VeChain (outputs[0].contractAddress).
 */
import { ethers } from "hardhat";
import type { ContractFactory, BaseContract, Signer } from "ethers";

const SOLO_URL = process.env.SOLO_URL ?? "http://localhost:8669";

export async function deployVeChain<T extends BaseContract>(
  factory: ContractFactory,
  args: unknown[],
  signer: Signer
): Promise<T> {
  const deployTx = await factory.getDeployTransaction(...args);
  const tx       = await signer.sendTransaction(deployTx);
  const receipt  = await tx.wait();
  if (!receipt?.hash) throw new Error("Deploy: no receipt hash");

  // Récupération de l'adresse réelle depuis le receipt VeChain
  const resp       = await fetch(`${SOLO_URL}/transactions/${receipt.hash}/receipt`);
  const veReceipt  = await resp.json();
  if (veReceipt.reverted) throw new Error("Deploy: transaction reverted");
  const addr = veReceipt.outputs?.[0]?.contractAddress;
  if (!addr) throw new Error("Deploy: no contractAddress in VeChain receipt");

  return factory.attach(addr) as T;
}

/** Récupère les events d'une transaction via l'API REST VeChain */
export async function getVeChainEvents(
  txid: string
): Promise<Array<{ address: string; topics: string[]; data: string }>> {
  const resp    = await fetch(`${SOLO_URL}/transactions/${txid}/receipt`);
  const receipt = await resp.json();
  if (receipt.reverted) throw new Error("Transaction reverted");
  return (receipt.outputs ?? []).flatMap((o: any) => o.events ?? []);
}

/** Parse un event depuis les logs VeChain bruts */
export function decodeEvent(
  iface: ethers.Interface,
  events: Array<{ address: string; topics: string[]; data: string }>,
  eventName: string
): ethers.LogDescription {
  const fragment = iface.getEvent(eventName)!;
  for (const ev of events) {
    if (ev.topics[0]?.toLowerCase() === fragment.topicHash.toLowerCase()) {
      const parsed = iface.parseLog({ topics: ev.topics, data: ev.data });
      if (parsed) return parsed;
    }
  }
  throw new Error(`Event "${eventName}" non trouvé dans les logs`);
}
