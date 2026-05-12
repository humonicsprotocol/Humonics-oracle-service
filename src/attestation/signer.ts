import { jubjub } from '@noble/curves/jubjub';
import { createHash } from 'crypto';
import type { AttestationReceipt } from './receipt.js';

function loadPrivateKey(): Uint8Array {
  const raw = process.env.ORACLE_PRIVATE_KEY;
  if (!raw) throw new Error('ORACLE_PRIVATE_KEY is not set');
  const hex = raw.trim();
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Derives a commitment by hashing nonce + timestamp + providerCode.
 * TODO: Replace with Poseidon hash once @humonics/poseidon is available,
 * to ensure compatibility with the zk-circuit.
 */
function deriveCommitment(nonce: string, timestamp: number, providerCode: string): string {
  return createHash('sha256')
    .update(`${nonce}:${timestamp}:${providerCode}`)
    .digest('hex');
}

export function signAttestation(
  nonce: string,
  timestamp: number,
  providerCode: string,
): Omit<AttestationReceipt, never> {
  const privateKey = loadPrivateKey();
  const commitment = deriveCommitment(nonce, timestamp, providerCode);

  const msgHash = Buffer.from(commitment, 'hex');
  const sigBytes = jubjub.sign(privateKey, msgHash);

  // jubjub.sign returns a 64-byte Uint8Array: first 32 = r, last 32 = s
  const r = Buffer.from(sigBytes.slice(0, 32)).toString('hex');
  const s = Buffer.from(sigBytes.slice(32)).toString('hex');

  return {
    nonce,
    timestamp,
    providerCode,
    commitment,
    signature: { r, s },
  };
}
