import { useRef, useState } from "react";
import { uploadToIPFS, isPinataConfigured, ipfsUrl } from "../utils/ipfs";

interface Props {
  onCid:    (cid: string) => void;
  label?:   string;
  accept?:  string;
}

export default function FileUpload({
  onCid,
  label: _label = "Document (PDF, image…)",
  accept = "image/*,application/pdf,.pdf",
}: Props) {
  const inputRef            = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [cid,      setCid]      = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setCid(null);
    setError(null);

    if (!isPinataConfigured) {
      setError("VITE_PINATA_JWT non configuré — upload désactivé");
      return;
    }

    setUploading(true);
    try {
      const hash = await uploadToIPFS(file);
      setCid(hash);
      onCid(hash);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload échoué");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="file-upload">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        style={{ display: "none" }}
      />

      <div className="file-upload-row">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Upload en cours…" : "📎 Choisir un fichier"}
        </button>

        {fileName && !uploading && (
          <span className="file-name">{fileName}</span>
        )}
        {uploading && (
          <span className="file-status uploading">⏳ Upload vers IPFS…</span>
        )}
      </div>

      {error && (
        <div className="file-error">{error}</div>
      )}

      {cid && (
        <div className="cid-result">
          <span className="cid-label">✅ IPFS CID :</span>
          <a
            href={ipfsUrl(cid)}
            target="_blank"
            rel="noreferrer"
            className="cid-link"
          >
            {cid.slice(0, 20)}…{cid.slice(-6)}
          </a>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigator.clipboard.writeText(cid)}
            title="Copier le CID"
          >
            📋
          </button>
        </div>
      )}

      {!isPinataConfigured && (
        <div className="file-hint">
          Ajoute <code>VITE_PINATA_JWT</code> dans <code>frontend/.env</code> pour activer l'upload IPFS.
        </div>
      )}
    </div>
  );
}
