/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NODE_URL: string;
  readonly VITE_GENESIS: string;
  readonly VITE_BATCH_REGISTRY_ADDRESS: string;
  readonly VITE_ROLE_MANAGER_ADDRESS: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
