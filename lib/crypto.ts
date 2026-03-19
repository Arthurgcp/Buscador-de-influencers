import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

// AES-256-GCM: 12-byte IV, 16-byte auth tag, 32-byte key (256 bits)
const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16
const KEY_LENGTH = 32

/**
 * Valida e retorna a chave de criptografia derivada de ENCRYPTION_SECRET.
 * A variável deve ser um base64 de 32 bytes (256 bits).
 * Gere com: openssl rand -base64 32
 */
function getEncryptionKey(): Buffer {
  const secret = process.env.ENCRYPTION_SECRET
  if (!secret) {
    throw new Error(
      'ENCRYPTION_SECRET não está definida nas variáveis de ambiente. ' +
      'Gere uma com: openssl rand -base64 32'
    )
  }

  const keyBuffer = Buffer.from(secret, 'base64')

  if (keyBuffer.length !== KEY_LENGTH) {
    throw new Error(
      `ENCRYPTION_SECRET deve ter exatamente ${KEY_LENGTH} bytes (${KEY_LENGTH * 8} bits) quando decodificada de base64. ` +
      `Recebido: ${keyBuffer.length} bytes. ` +
      'Gere uma nova chave com: openssl rand -base64 32'
    )
  }

  return keyBuffer
}

/**
 * Criptografa um texto usando AES-256-GCM.
 *
 * @param plaintext Texto em claro a ser criptografado
 * @returns String no formato "iv_hex:authTag_hex:ciphertext_hex"
 *
 * @example
 * const encrypted = encrypt('sk-my-api-key-12345')
 * // "a1b2c3...:d4e5f6...:7890ab..."
 */
export function encrypt(plaintext: string): string {
  const key = getEncryptionKey()
  const iv = randomBytes(IV_LENGTH)

  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  })

  const encryptedBuffer = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  // Formato: IV:AuthTag:Ciphertext (todos em hex)
  return [
    iv.toString('hex'),
    authTag.toString('hex'),
    encryptedBuffer.toString('hex'),
  ].join(':')
}

/**
 * Descriptografa um texto criptografado por `encrypt()`.
 *
 * @param encryptedData String no formato "iv_hex:authTag_hex:ciphertext_hex"
 * @returns Texto original em claro
 * @throws Se o dado estiver corrompido ou a chave for inválida
 */
export function decrypt(encryptedData: string): string {
  const key = getEncryptionKey()
  const parts = encryptedData.split(':')

  if (parts.length !== 3) {
    throw new Error(
      'Formato de dado criptografado inválido. ' +
      'Esperado: "iv:authTag:ciphertext" (separados por :)'
    )
  }

  const [ivHex, authTagHex, ciphertextHex] = parts

  // Validações de tamanho
  if (ivHex.length !== IV_LENGTH * 2) {
    throw new Error('IV inválido: tamanho incorreto')
  }
  if (authTagHex.length !== AUTH_TAG_LENGTH * 2) {
    throw new Error('Auth tag inválida: tamanho incorreto')
  }

  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  const ciphertext = Buffer.from(ciphertextHex, 'hex')

  const decipher = createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  })
  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}

/**
 * Mascara uma API key para exibição segura.
 * Mantém apenas os últimos 4 caracteres visíveis.
 *
 * @example
 * maskApiKey('sk-abc123def456ghi789') // "***************i789"
 */
export function maskApiKey(apiKey: string): string {
  if (!apiKey) return '****'
  const visibleChars = 4
  if (apiKey.length <= visibleChars) return '*'.repeat(apiKey.length)
  const masked = '*'.repeat(Math.min(apiKey.length - visibleChars, 20))
  return `${masked}${apiKey.slice(-visibleChars)}`
}

/**
 * Verifica se uma string parece ser um valor criptografado pelo encrypt().
 */
export function isEncrypted(value: string): boolean {
  const parts = value.split(':')
  if (parts.length !== 3) return false
  const [ivHex, authTagHex, ciphertextHex] = parts
  return (
    ivHex.length === IV_LENGTH * 2 &&
    authTagHex.length === AUTH_TAG_LENGTH * 2 &&
    ciphertextHex.length > 0 &&
    /^[0-9a-f]+$/i.test(ivHex) &&
    /^[0-9a-f]+$/i.test(authTagHex) &&
    /^[0-9a-f]+$/i.test(ciphertextHex)
  )
}
