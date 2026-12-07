import { z } from 'zod'
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, type BackupFile } from './backup'

/**
 * Password-encrypted backups (plan task A16).
 *
 * The plaintext envelope in `backup.ts` stays the internal shape: encryption
 * wraps it, so validation, the checksum and the forward migrations are reused
 * unchanged. A sealed file is that envelope encrypted with AES-256-GCM under a
 * key derived from the password with PBKDF2-SHA-256.
 *
 * The header is passed to AES-GCM as additional data, so editing the salt, the
 * iteration count, the schema version or the timestamps makes decryption fail
 * instead of quietly changing what would be restored.
 */

export const PBKDF2_ITERATIONS = 600_000
/** Long enough to mean something, short enough to type on a phone. */
export const MIN_PASSWORD_LENGTH = 8
export const SALT_BYTES = 16
export const IV_BYTES = 12

/** Refuse absurd iteration counts instead of hanging on a crafted file. */
const MIN_ITERATIONS = 100_000
const MAX_ITERATIONS = 5_000_000

export interface EncryptedBackupFile {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  encrypted: true
  appVersion: string
  schemaVersion: number
  createdAt: string
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string }
  cipher: { name: 'AES-GCM'; iv: string }
  /** AES-GCM ciphertext of the plaintext backup envelope, base64. */
  ciphertext: string
}

export class BackupCryptoError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupCryptoError'
  }
}

const WRONG_PASSWORD = 'Wrong password, or the backup file has been damaged.'
const NOT_ENCRYPTED_BACKUP = 'This is not an ASCEND encrypted backup, or it is damaged.'
const UNSUPPORTED = 'This backup uses encryption settings this version of ASCEND does not support.'
const NEEDS_SECURE_CONTEXT = 'Encryption needs a secure (https) connection. Open ASCEND over https or localhost.'

function subtle(): SubtleCrypto {
  const api = globalThis.crypto?.subtle
  if (!api) throw new BackupCryptoError(NEEDS_SECURE_CONTEXT)
  return api
}

/** Base64 in chunks: `String.fromCharCode(...bytes)` overflows the stack on a large backup. */
function toBase64(bytes: Uint8Array): string {
  const chunk = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Everything except the ciphertext, in a fixed order, is authenticated but not secret. */
function header(sealed: Omit<EncryptedBackupFile, 'ciphertext'>): Uint8Array<ArrayBuffer> {
  const fields = [
    sealed.format,
    sealed.formatVersion,
    sealed.encrypted,
    sealed.appVersion,
    sealed.schemaVersion,
    sealed.createdAt,
    sealed.kdf.name,
    sealed.kdf.hash,
    sealed.kdf.iterations,
    sealed.kdf.salt,
    sealed.cipher.name,
    sealed.cipher.iv,
  ]
  return new TextEncoder().encode(JSON.stringify(fields))
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const material = await subtle().importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return subtle().deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Wraps a plaintext backup in a password-protected envelope. */
export async function encryptBackup(
  backup: BackupFile,
  password: string,
  options: { iterations?: number } = {},
): Promise<EncryptedBackupFile> {
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new BackupCryptoError('The password is too short to protect a backup.')
  const iterations = options.iterations ?? PBKDF2_ITERATIONS
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await deriveKey(password, salt, iterations)
  const sealed: Omit<EncryptedBackupFile, 'ciphertext'> = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    encrypted: true,
    appVersion: backup.appVersion,
    schemaVersion: backup.schemaVersion,
    createdAt: backup.createdAt,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: toBase64(salt) },
    cipher: { name: 'AES-GCM', iv: toBase64(iv) },
  }
  const ciphertext = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: header(sealed) },
    key,
    new TextEncoder().encode(JSON.stringify(backup)),
  )
  return { ...sealed, ciphertext: toBase64(new Uint8Array(ciphertext)) }
}

const sealedEnvelope = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.number().int().positive(),
  encrypted: z.literal(true),
  appVersion: z.string(),
  schemaVersion: z.number().int().positive(),
  createdAt: z.string(),
  kdf: z.object({
    name: z.literal('PBKDF2'),
    hash: z.literal('SHA-256'),
    iterations: z.number().int(),
    salt: z.string().min(1),
  }),
  cipher: z.object({ name: z.literal('AES-GCM'), iv: z.string().min(1) }),
  ciphertext: z.string().min(1),
})

/** True for a file that must be unlocked before it can be validated or restored. */
export function isEncryptedBackup(raw: unknown): raw is EncryptedBackupFile {
  return typeof raw === 'object' && raw !== null && (raw as { encrypted?: unknown }).encrypted === true
}

/**
 * Opens a sealed backup. A wrong password and a corrupted file are the same
 * failure to AES-GCM, so they share one message rather than pretending to know
 * which happened.
 */
export async function decryptBackup(raw: unknown, password: string): Promise<BackupFile> {
  const parsed = sealedEnvelope.safeParse(raw)
  if (!parsed.success) throw new BackupCryptoError(NOT_ENCRYPTED_BACKUP)
  const sealed = parsed.data

  if (sealed.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new BackupCryptoError('This backup was made by a newer version of ASCEND. Update the app first.')
  }
  if (sealed.kdf.iterations < MIN_ITERATIONS || sealed.kdf.iterations > MAX_ITERATIONS) {
    throw new BackupCryptoError(UNSUPPORTED)
  }

  let salt: Uint8Array<ArrayBuffer>
  let iv: Uint8Array<ArrayBuffer>
  let ciphertext: Uint8Array<ArrayBuffer>
  try {
    salt = fromBase64(sealed.kdf.salt)
    iv = fromBase64(sealed.cipher.iv)
    ciphertext = fromBase64(sealed.ciphertext)
  } catch {
    throw new BackupCryptoError(WRONG_PASSWORD)
  }
  if (salt.length !== SALT_BYTES || iv.length !== IV_BYTES || ciphertext.length === 0) {
    throw new BackupCryptoError(WRONG_PASSWORD)
  }

  let plain: ArrayBuffer
  try {
    const key = await deriveKey(password, salt, sealed.kdf.iterations)
    plain = await subtle().decrypt({ name: 'AES-GCM', iv, additionalData: header(sealed) }, key, ciphertext)
  } catch (error) {
    // A damaged iteration count or salt fails in derivation; everything else in decryption.
    throw new BackupCryptoError(error instanceof BackupCryptoError ? error.message : WRONG_PASSWORD)
  }

  let backup: unknown
  try {
    backup = JSON.parse(new TextDecoder().decode(plain))
  } catch {
    throw new BackupCryptoError(WRONG_PASSWORD)
  }
  if (typeof backup !== 'object' || backup === null) throw new BackupCryptoError(WRONG_PASSWORD)
  return backup as BackupFile
}
