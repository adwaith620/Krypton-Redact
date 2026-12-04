import crypto from "node:crypto";

/**
 * Ephemeral per-process salt for HMAC-SHA256 audit hashing.
 * Ensures audit hashes cannot be correlated across server restarts or rainbow-tabled.
 */
const EPHEMERAL_AUDIT_SALT = crypto.randomBytes(32);

/**
 * Computes a salted HMAC-SHA256 digest for a sensitive string.
 * Raw PII is never stored or logged; only this non-reversible digest is emitted.
 */
export function hashSensitiveValue(value: string): string {
  return crypto
    .createHmac("sha256", EPHEMERAL_AUDIT_SALT)
    .update(value, "utf8")
    .digest("hex");
}

/**
 * Explicitly overwrites sensitive Node Buffers or TypedArrays with zeros in RAM.
 */
export function zeroFillBuffer(
  target: Buffer | Uint8Array | ArrayBuffer | null | undefined
): void {
  if (!target) return;
  if (Buffer.isBuffer(target)) {
    target.fill(0);
    return;
  }
  if (target instanceof Uint8Array) {
    target.fill(0);
    return;
  }
  if (target instanceof ArrayBuffer) {
    new Uint8Array(target).fill(0);
  }
}

/**
 * Executes an async operation with a sensitive buffer and guarantees
 * zero-fill cleanup in a finally block.
 */
export async function withEphemeralBuffer<T>(
  input: ArrayBuffer | Uint8Array,
  fn: (buf: Buffer) => Promise<T>
): Promise<T> {
  const buf =
    input instanceof ArrayBuffer
      ? Buffer.from(new Uint8Array(input))
      : Buffer.from(input);
  try {
    return await fn(buf);
  } finally {
    zeroFillBuffer(buf);
  }
}
