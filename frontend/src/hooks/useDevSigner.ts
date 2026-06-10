/**
 * Mode développement : signe les transactions avec une clé privée directement,
 * sans VeWorld. Activé quand VITE_DEV_PRIVATE_KEY est défini dans .env.
 *
 * NE PAS utiliser en production — clé privée exposée côté client.
 */
import { useMemo } from "react";
import { Buffer } from "buffer";
import { ethers } from "ethers";
import {
  ThorClient,
  VeChainProvider,
  ProviderInternalBaseWallet,
  VeChainPrivateKeySigner,
} from "@vechain/sdk-network";
import { NODE_URL } from "../config";

const DEV_KEY = import.meta.env.VITE_DEV_PRIVATE_KEY as string | undefined;

export interface DevSigner {
  account: string;
  requestTransaction: (
    clauses: Array<{ to: string | null; value: string | number; data?: string }>
  ) => Promise<{ txid: string; signer: string }>;
}

export function useDevSigner(): DevSigner | null {
  return useMemo(() => {
    if (!DEV_KEY) return null;

    const keyHex  = DEV_KEY.replace("0x", "");
    const account = ethers.computeAddress("0x" + keyHex);

    const thorClient = ThorClient.at(NODE_URL);
    const wallet     = new ProviderInternalBaseWallet([
      { privateKey: Buffer.from(keyHex, "hex"), address: account },
    ]);
    const provider = new VeChainProvider(thorClient, wallet, false);
    const signer   = new VeChainPrivateKeySigner(
      Buffer.from(keyHex, "hex"),
      provider
    );

    return {
      account,
      async requestTransaction(clauses) {
        const txid = await signer.sendTransaction({ clauses } as any);
        return { txid: String(txid), signer: account };
      },
    };
  }, []);
}
