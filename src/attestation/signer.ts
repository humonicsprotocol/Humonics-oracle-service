import { buildEddsa, buildPoseidon } from 'circomlibjs';
import { PROVIDER_IDS, type AttestationReceipt } from './receipt.js';

let eddsaPromise: Promise<any> | null = null;
let poseidonPromise: Promise<any> | null = null;

function getEddsa() {
  if (!eddsaPromise) eddsaPromise = buildEddsa('bn128');
  return eddsaPromise;
}

function getPoseidon() {
  if (!poseidonPromise) poseidonPromise = buildPoseidon('bn128');
  return poseidonPromise;
}

function loadPrivateKey(): Buffer {
  const raw = process.env.ORACLE_PRIVATE_KEY;
  if (!raw) throw new Error('ORACLE_PRIVATE_KEY is not set');
  const hex = raw.trim().replace(/^0x/, '');
  return Buffer.from(hex, 'hex');
}

/**
 * Signs an attestation using Poseidon(nonce, timestamp, providerId) and
 * BabyJubJub EdDSA-Poseidon (compatible with circomlib EdDSAPoseidonVerifier).
 */
export async function signAttestation(
  nonce: string,
  timestamp: number,
  providerCode: string,
): Promise<AttestationReceipt> {
  const privateKey = loadPrivateKey();
  const providerId = PROVIDER_IDS[providerCode] ?? 0;
  if (!providerId) {
    throw new Error(`Unsupported providerCode: ${providerCode}`);
  }

  const [eddsa, poseidon] = await Promise.all([getEddsa(), getPoseidon()]);
  const F = poseidon.F;

  const nonceBig = BigInt(nonce.startsWith('0x') ? nonce : `0x${Buffer.from(nonce).toString('hex')}`);
  const commit = poseidon([nonceBig, BigInt(timestamp), BigInt(providerId)]);
  const sig = eddsa.signPoseidon(privateKey, commit);

  return {
    nonce,
    timestamp,
    providerCode,
    providerId,
    commitment: F.toObject(commit).toString(),
    signature: {
      r8x: F.toObject(sig.R8[0]).toString(),
      r8y: F.toObject(sig.R8[1]).toString(),
      s: sig.S.toString(),
    },
  };
}
