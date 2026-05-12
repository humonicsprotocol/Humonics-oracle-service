export interface AttestationReceipt {
  nonce: string;
  timestamp: number;
  providerCode: string;       // 'persona' | 'jumio' | 'stripe'
  commitment: string;         // Poseidon(nonce, timestamp, providerCode) — no PII
  signature: {
    r: string;
    s: string;
  };
}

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
