import { createCipheriv, createDecipheriv, randomBytes, pbkdf2Sync, createHash } from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16
const SALT_LENGTH = 16
const KEY_LENGTH = 32
const PBKDF2_ITERATIONS = 100000
const PBKDF2_DIGEST = 'sha256'

const ENCRYPTION_SECRET = process.env.ENCRYPTION_SECRET

function getEncryptionSecret(): string {
  if (!ENCRYPTION_SECRET) {
    throw new Error('ENCRYPTION_SECRET environment variable is required')
  }
  return ENCRYPTION_SECRET
}

export interface DerivedKey {
  key: Buffer
  salt: Buffer
}

function deriveSaltFromUserId(userId: string): Buffer {
  const hash = createHash('sha256').update(userId).digest()
  return hash.subarray(0, SALT_LENGTH)
}

// pbkdf2Sync blocks the event loop for tens of ms; the result never changes per user
// shortcut: per-process cache, grows by one small entry per user; fine for a personal app
const keyCache = new Map<string, DerivedKey>()

export function deriveKey(userId: string): DerivedKey {
  const cached = keyCache.get(userId)
  if (cached) return cached

  const salt = deriveSaltFromUserId(userId)
  const secret = getEncryptionSecret()
  const keyMaterial = `${secret}:${userId}`
  const key = pbkdf2Sync(
    keyMaterial,
    salt,
    PBKDF2_ITERATIONS,
    KEY_LENGTH,
    PBKDF2_DIGEST
  )
  const derived = { key, salt }
  keyCache.set(userId, derived)
  return derived
}

export function encrypt(text: string, key: Buffer): string {
  if (!text) {
    return ''
  }

  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  })

  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  const combined = Buffer.concat([iv, authTag, encrypted])

  return combined.toString('base64')
}

export function decrypt(encryptedData: string, key: Buffer): string {
  if (!encryptedData) {
    return ''
  }

  // Throws on bad data or a wrong key: a silent '' would show every balance as 0
  // when ENCRYPTION_SECRET is wrong, instead of an error.
  const combined = Buffer.from(encryptedData, 'base64')

  if (combined.length < IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error(`Encrypted data too short: ${combined.length} bytes`)
  }

  const iv = combined.subarray(0, IV_LENGTH)
  const authTag = combined.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH)
  const encrypted = combined.subarray(IV_LENGTH + AUTH_TAG_LENGTH)

  const decipher = createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  })

  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}
