import { ethers } from "ethers";

export function shortAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function shortId(id: string): string {
  if (!id || id.length < 10) return id;
  return `${id.slice(0, 10)}…`;
}

export function formatTimestamp(ts: bigint | number): string {
  const ms = typeof ts === "bigint" ? Number(ts) * 1000 : ts * 1000;
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(ms));
}

export function decodeTransportExtra(extraData: string): {
  tempMin: number;
  tempMax: number;
  durationMinutes: number;
} | null {
  try {
    const decoded = ethers.AbiCoder.defaultAbiCoder().decode(
      ["int16", "int16", "uint32"],
      extraData
    );
    return {
      tempMin:         Number(decoded[0]),
      tempMax:         Number(decoded[1]),
      durationMinutes: Number(decoded[2]),
    };
  } catch {
    return null;
  }
}

export function decodeReceptionExtra(extraData: string): {
  storeId:  string;
  location: string;
} | null {
  try {
    const decoded = ethers.AbiCoder.defaultAbiCoder().decode(
      ["string", "string"],
      extraData
    );
    return { storeId: decoded[0] as string, location: decoded[1] as string };
  } catch {
    return null;
  }
}

export function decodeTransformationExtra(extraData: string): {
  inputBatchIds: string[];
  process:       string;
} | null {
  try {
    const decoded = ethers.AbiCoder.defaultAbiCoder().decode(
      ["bytes32[]", "string"],
      extraData
    );
    return { inputBatchIds: decoded[0] as string[], process: decoded[1] as string };
  } catch {
    return null;
  }
}

export function ipfsGatewayUrl(cid: string): string {
  if (!cid) return "";
  if (cid.startsWith("http")) return cid;
  const gateway = (import.meta.env.VITE_PINATA_GATEWAY as string | undefined)
    ?? "https://gateway.pinata.cloud";
  return `${gateway}/ipfs/${cid}`;
}
