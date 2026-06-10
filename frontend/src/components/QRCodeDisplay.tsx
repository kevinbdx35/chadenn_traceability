import { QRCodeSVG } from "qrcode.react";

interface Props {
  batchId: string;
  size?:   number;
}

export default function QRCodeDisplay({ batchId, size = 200 }: Props) {
  const url = `${window.location.origin}/batch/${batchId}`;

  async function downloadSVG() {
    const svg = document.getElementById("batch-qr");
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: "image/svg+xml" });
    const link = document.createElement("a");
    link.href  = URL.createObjectURL(blob);
    link.download = `chadenn-${batchId.slice(0, 10)}.svg`;
    link.click();
  }

  return (
    <div className="qr-wrapper">
      <QRCodeSVG
        id="batch-qr"
        value={url}
        size={size}
        level="H"
        includeMargin
      />
      <div className="qr-url">{url}</div>
      <button className="btn btn-sm btn-outline" onClick={downloadSVG}>
        ⬇ Télécharger le QR
      </button>
    </div>
  );
}
