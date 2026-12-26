import type { IdentityProvider } from './base-provider.js';

/**
 * Stellar SEP-12 Anchor KYC provider.
 * Verifies a user's KYC status against a Stellar Anchor's SEP-12 `/customer`
 * endpoint using a SEP-10 JWT (`sessionToken`) and discards all PII immediately.
 */
export class Sep12Provider implements IdentityProvider {
  readonly name = 'sep12';

  constructor(private readonly kycServerUrl: string) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    const baseUrl = this.kycServerUrl.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/customer`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
        Accept: 'application/json',
      },
    });

    if (res.status === 401 || res.status === 403) {
      return { verified: false, reason: 'SESSION_EXPIRED' };
    }
    if (!res.ok) {
      throw new Error(`SEP-12 KYC server returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as { status?: string };
    // Discard all customer fields immediately — inspect only status
    const verified = data.status === 'ACCEPTED';
    return verified ? { verified: true } : { verified: false, reason: 'VERIFICATION_FAILED' };
  }

  async healthCheck(): Promise<boolean> {
    try {
      const baseUrl = this.kycServerUrl.replace(/\/+$/, '');
      const res = await fetch(`${baseUrl}/info`, { method: 'GET' });
      return res.ok;
    } catch {
      return false;
    }
  }
}
