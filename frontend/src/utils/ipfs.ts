const PINATA_JWT     = import.meta.env.VITE_PINATA_JWT as string | undefined;
const PINATA_GATEWAY = (import.meta.env.VITE_PINATA_GATEWAY as string | undefined)
  ?? "https://gateway.pinata.cloud";

export const isPinataConfigured = !!PINATA_JWT;

/** Upload un fichier sur IPFS via Pinata, retourne le CID. */
export async function uploadToIPFS(file: File): Promise<string> {
  if (!PINATA_JWT) throw new Error("VITE_PINATA_JWT non défini dans .env");

  const form = new FormData();
  form.append("file", file);
  form.append("pinataMetadata", JSON.stringify({ name: file.name }));
  form.append("pinataOptions",  JSON.stringify({ cidVersion: 1 }));

  const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method:  "POST",
    headers: { Authorization: `Bearer ${PINATA_JWT}` },
    body:    form,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Pinata: ${res.status} — ${err}`);
  }

  const { IpfsHash } = await res.json();
  return IpfsHash as string;
}

/** Retourne l'URL publique d'un CID via la gateway Pinata. */
export function ipfsUrl(cid: string): string {
  if (!cid)               return "";
  if (cid.startsWith("http")) return cid;
  return `${PINATA_GATEWAY}/ipfs/${cid}`;
}
