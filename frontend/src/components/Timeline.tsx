import type { Checkpoint } from "../types";
import {
  CheckpointType,
  CHECKPOINT_LABELS,
  CHECKPOINT_ICONS,
  CHECKPOINT_COLORS,
} from "../types";
import {
  shortAddress,
  formatTimestamp,
  decodeTransportExtra,
  decodeReceptionExtra,
  decodeTransformationExtra,
  ipfsGatewayUrl,
  shortId,
} from "../utils/helpers";

interface Props {
  history: Checkpoint[];
}

export default function Timeline({ history }: Props) {
  return (
    <div className="timeline">
      {history.map((cp, idx) => {
        const type  = cp.cpType as CheckpointType;
        const color = CHECKPOINT_COLORS[type];
        return (
          <div key={idx} className="timeline-item">
            <div className="timeline-dot" style={{ background: color }} />
            {idx < history.length - 1 && <div className="timeline-line" />}

            <div className="timeline-card">
              <div className="timeline-header">
                <span className="timeline-icon">{CHECKPOINT_ICONS[type]}</span>
                <span className="timeline-label" style={{ color }}>
                  {CHECKPOINT_LABELS[type]}
                </span>
                <span className="timeline-ts">
                  {formatTimestamp(cp.timestamp)}
                </span>
              </div>

              <div className="timeline-meta">
                <span className="meta-pill">
                  Acteur : <code>{shortAddress(cp.actor)}</code>
                </span>
                {cp.ipfsRef && (
                  <a
                    className="meta-pill meta-link"
                    href={ipfsGatewayUrl(cp.ipfsRef)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    📎 Documents IPFS
                  </a>
                )}
              </div>

              <ExtraData cp={cp} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ExtraData({ cp }: { cp: Checkpoint }) {
  const type = cp.cpType as CheckpointType;

  if (type === CheckpointType.TRANSPORT) {
    const d = decodeTransportExtra(cp.extraData);
    if (!d) return null;
    return (
      <div className="extra-data">
        <span>🌡 {d.tempMin}°C – {d.tempMax}°C</span>
        <span>⏱ {d.durationMinutes} min</span>
      </div>
    );
  }

  if (type === CheckpointType.RECEPTION) {
    const d = decodeReceptionExtra(cp.extraData);
    if (!d) return null;
    return (
      <div className="extra-data">
        <span>🏪 {d.storeId}</span>
        <span>📍 {d.location}</span>
      </div>
    );
  }

  if (type === CheckpointType.TRANSFORMATION) {
    const d = decodeTransformationExtra(cp.extraData);
    if (!d) return null;
    return (
      <div className="extra-data">
        <span>🔬 {d.process}</span>
        {d.inputBatchIds.length > 0 && (
          <span>Entrées : {d.inputBatchIds.map(shortId).join(", ")}</span>
        )}
      </div>
    );
  }

  return null;
}
