import type { IdentityProvider } from './base-provider.js';

export class StripeIdentityProvider implements IdentityProvider {
  readonly name = 'stripe';

  constructor(private readonly secretKey: string) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    const res = await fetch(
      `https://api.stripe.com/v1/identity/verification_sessions/${encodeURIComponent(sessionToken)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          Accept: 'application/json',
        },
      },
    );

    if (res.status === 401 || res.status === 403) {
      return { verified: false, reason: 'SESSION_EXPIRED' };
    }
    if (!res.ok) {
      throw new Error(`Stripe Identity API returned HTTP ${res.status}`);
    }

    const session = (await res.json()) as { status?: string };
    // Discard all session PII — return boolean only
    const verified = session.status === 'verified';
    return verified ? { verified: true } : { verified: false, reason: 'VERIFICATION_FAILED' };
  }

  async healthCheck(): Promise<boolean> {
    return !!this.secretKey;
  }
}
