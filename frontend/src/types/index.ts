export enum CheckpointType {
  CREATION       = 0,
  TRANSFORMATION = 1,
  TRANSPORT      = 2,
  RECEPTION      = 3,
}

export const CHECKPOINT_LABELS: Record<CheckpointType, string> = {
  [CheckpointType.CREATION]:       "Récolte / Création",
  [CheckpointType.TRANSFORMATION]: "Transformation",
  [CheckpointType.TRANSPORT]:      "Transport",
  [CheckpointType.RECEPTION]:      "Réception magasin",
};

export const CHECKPOINT_ICONS: Record<CheckpointType, string> = {
  [CheckpointType.CREATION]:       "🌱",
  [CheckpointType.TRANSFORMATION]: "⚙️",
  [CheckpointType.TRANSPORT]:      "🚛",
  [CheckpointType.RECEPTION]:      "🏪",
};

export const CHECKPOINT_COLORS: Record<CheckpointType, string> = {
  [CheckpointType.CREATION]:       "#2E7D32",
  [CheckpointType.TRANSFORMATION]: "#1565C0",
  [CheckpointType.TRANSPORT]:      "#E65100",
  [CheckpointType.RECEPTION]:      "#6A1B9A",
};

export interface Checkpoint {
  cpType:    number;
  actor:     string;
  timestamp: bigint;
  ipfsRef:   string;
  extraData: string;
}

export interface BatchInfo {
  batchId:     string;
  creator:     string;
  productType: string;
  parcelId:    string;
  harvestDate: bigint;
  ipfsRef:     string;
  parentIds:   string[];
  childIds:    string[];
  history:     Checkpoint[];
}

export interface TxResult {
  txid:   string;
  signer: string;
}
