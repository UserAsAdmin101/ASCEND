/// <reference types="vite/client" />
declare const __APP_VERSION__: string
/** Ed25519 public key (64 hex characters) compiled into release builds; empty when manifests are unsigned. */
declare const __UPDATE_PUBLIC_KEY__: string

interface ImportMetaEnv {
  /** Release feed for the Android updater (docs/UPDATES.md). Empty means Settings asks for one. */
  readonly VITE_UPDATE_MANIFEST_URL?: string
}
