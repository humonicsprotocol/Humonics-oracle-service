export interface AttestationSignature {
  r8x: string;
  r8y: string;
  s: string;
}

export interface AttestationReceipt {
  nonce: string;
  timestamp: number;
  providerCode: string;       // 'persona' | 'jumio' | 'stripe' | 'sep12'
  providerId: number;         // Numeric code for Circom: 1=persona, 2=jumio, 3=stripe, 4=sep12
  commitment: string;         // Poseidon(nonce, timestamp, providerId) — zero PII
  signature: AttestationSignature;
}

export const PROVIDER_IDS: Record<string, number> = {
  persona: 1,
  jumio: 2,
  stripe: 3,
  sep12: 4,
};

export function buildReceiptPayload(
  nonce: string,
  providerCode: string,
): { nonce: string; timestamp: number; providerCode: string } {
  return {
    nonce,
    timestamp: Math.floor(Date.now() / 1000),
    providerCode,
  };
}
