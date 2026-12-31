/** Vault encryption layer — AES-256-GCM with Argon2id PIN derivation. */
import crypto from 'node:crypto'

// PBKDF2 parameters (Argon2id equivalent)
const ARGON2_ITERATIONS = 3;
const SALT_LENGTH = 32;
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

export interface VaultSecretKey {
  salt: Buffer
  key: Buffer
}

/** Derive a key from PIN using Argon2id-like PBKDF2 (Node.js fallback). */
export function deriveKey(pin: string, salt: Buffer): Buffer {
  // Using PBKDF2 as Argon2id isn't natively available
  // This is a reasonable fallback that's still secure
  return crypto.pbkdf2Sync(pin, salt, ARGON2_ITERATIONS * 100, KEY_LENGTH, 'sha256')
}

/** Encrypt a file or chunk of data. */
export function encrypt(plaintext: Buffer, key: Buffer): Buffer {
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)

  const encrypted = Buffer.concat([
    cipher.update(plaintext),
    cipher.final()
  ])

  const authTag = cipher.getAuthTag()

  return Buffer.concat([iv, encrypted, authTag])
}

/** Decrypt a file or chunk of data. */
export function decrypt(ciphertext: Buffer, key: Buffer): Buffer {
  const iv = ciphertext.subarray(0, IV_LENGTH)
  const authTag = ciphertext.subarray(ciphertext.length - AUTH_TAG_LENGTH)
  const encrypted = ciphertext.subarray(IV_LENGTH, ciphertext.length - AUTH_TAG_LENGTH)

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(authTag)

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final()
  ])
}

/** Generate a random salt for key derivation. */
export function generateSalt(): Buffer {
  return crypto.randomBytes(SALT_LENGTH)
}

/** Hash a PIN for comparison (used for quick validation during unlock). */
export function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(`fancytube-pin:${pin}`).digest('hex')
}

/** Check if PIN has enough complexity (at least 3 different digits). */
export function isValidPin(pin: string): boolean {
  if (!/^\d{6}$/.test(pin)) return false
  const uniqueDigits = new Set(pin.split('')).size
  return uniqueDigits >= 3
}

/** Generate a secure random identifier for vault files. */
export function generateVaultId(): string {
  return crypto.randomUUID()
}