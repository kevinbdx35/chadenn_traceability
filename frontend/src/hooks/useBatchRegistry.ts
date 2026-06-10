import { useThor, useWallet } from "@vechain/dapp-kit-react";
import { ABIContract, Clause, Address } from "@vechain/sdk-core";
import type { BatchInfo } from "../types";
import { BATCH_REGISTRY_ADDRESS } from "../config";
import { useDevSigner } from "./useDevSigner";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — résolu par l'alias Vite "@contracts"
import BatchRegistryArtifact from "@contracts/BatchRegistry.sol/BatchRegistry.json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ABI = BatchRegistryArtifact.abi as any;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const abiContract = ABIContract.ofAbi(ABI as any);

function fn(name: string) {
  return abiContract.getFunction(name);
}

export function useBatchRegistry() {
  const thor      = useThor();
  const devSigner = useDevSigner();
  const dappKit   = useWallet();

  const account            = devSigner?.account ?? dappKit.account;
  const requestTransaction = devSigner?.requestTransaction ?? dappKit.requestTransaction;

  function requireWallet() {
    if (!account) throw new Error("Connectez votre wallet VeWorld");
  }

  // ── Lecture (sans wallet) ─────────────────────

  async function getBatchHistory(batchId: string): Promise<BatchInfo> {
    const result = await thor.contracts.executeCall(
      BATCH_REGISTRY_ADDRESS,
      fn("getBatchHistory"),
      [batchId]
    );
    if (!result.success) throw new Error("getBatchHistory: " + (result.result.errorMessage ?? "revert"));
    return result.result.plain as BatchInfo;
  }

  // ── Écriture (wallet requis) ──────────────────

  async function sendClause(methodName: string, args: unknown[]): Promise<string> {
    const clause = Clause.callFunction(
      Address.of(BATCH_REGISTRY_ADDRESS),
      fn(methodName),
      args
    );
    const { txid } = await requestTransaction([{
      to:    clause.to!,
      value: clause.value,
      data:  clause.data,
    }]);
    return txid;
  }

  async function createBatch(params: {
    productType: string;
    parcelId:    string;
    harvestDate: number;
    ipfsRef:     string;
    parentIds?:  string[];
  }): Promise<string> {
    requireWallet();
    return sendClause("createBatch", [
      params.productType,
      params.parcelId,
      params.harvestDate,
      params.ipfsRef,
      params.parentIds ?? [],
    ]);
  }

  async function addTransformationCheckpoint(params: {
    inputBatchIds: string[];
    productType:   string;
    ipfsRef:       string;
    process:       string;
  }): Promise<string> {
    requireWallet();
    return sendClause("addTransformationCheckpoint", [
      params.inputBatchIds,
      params.productType,
      params.ipfsRef,
      params.process,
    ]);
  }

  async function splitBatch(params: {
    parentBatchId: string;
    children:      Array<{ productType: string; parcelId: string; ipfsRef: string }>;
  }): Promise<string> {
    requireWallet();
    return sendClause("splitBatch", [params.parentBatchId, params.children]);
  }

  async function addTransportCheckpoint(params: {
    batchId:         string;
    tempMin:         number;
    tempMax:         number;
    durationMinutes: number;
    ipfsRef:         string;
  }): Promise<string> {
    requireWallet();
    return sendClause("addTransportCheckpoint", [
      params.batchId,
      params.tempMin,
      params.tempMax,
      params.durationMinutes,
      params.ipfsRef,
    ]);
  }

  async function addReceptionCheckpoint(params: {
    batchId:  string;
    storeId:  string;
    location: string;
    ipfsRef:  string;
  }): Promise<string> {
    requireWallet();
    return sendClause("addReceptionCheckpoint", [
      params.batchId,
      params.storeId,
      params.location,
      params.ipfsRef,
    ]);
  }

  return {
    getBatchHistory,
    createBatch,
    addTransformationCheckpoint,
    splitBatch,
    addTransportCheckpoint,
    addReceptionCheckpoint,
    isConnected: !!account,
    account,
  };
}
