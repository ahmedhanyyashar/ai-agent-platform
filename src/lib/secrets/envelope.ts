import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto"

// AES-256-GCM everywhere. A fresh data key encrypts the secret; the key
// encryption key wraps the data key. The context (a connection id) is
// authenticated with both, so an envelope cannot be moved to another
// connection.
export type Envelope = {
  keyId: string
  wrappedKey: string
  data: string
}

export function encrypt(
  key: Buffer,
  plain: Buffer,
  context: string
) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key, iv)
  cipher.setAAD(Buffer.from(context))
  const body = Buffer.concat([
    cipher.update(plain),
    cipher.final(),
  ])
  return Buffer.concat([
    iv,
    cipher.getAuthTag(),
    body,
  ]).toString("base64")
}

export function decrypt(
  key: Buffer,
  packed: string,
  context: string
) {
  const bytes = Buffer.from(packed, "base64")
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    bytes.subarray(0, 12)
  )
  decipher.setAAD(Buffer.from(context))
  decipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([
    decipher.update(bytes.subarray(28)),
    decipher.final(),
  ])
}

export function seal(
  secret: string,
  kek: Buffer,
  keyId: string,
  context: string
): Envelope {
  const dataKey = randomBytes(32)
  return {
    keyId,
    wrappedKey: encrypt(kek, dataKey, context),
    data: encrypt(
      dataKey,
      Buffer.from(secret, "utf8"),
      context
    ),
  }
}

export function open(
  envelope: Envelope,
  kek: Buffer,
  context: string
) {
  const dataKey = decrypt(kek, envelope.wrappedKey, context)
  return decrypt(dataKey, envelope.data, context).toString(
    "utf8"
  )
}
