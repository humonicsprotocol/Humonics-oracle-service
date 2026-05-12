import type { IdentityProvider } from './base-provider.js';

export class StripeIdentityProvider implements IdentityProvider {
  readonly name = 'stripe';

  constructor(private readonly secretKey: string) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    // TODO: Call Stripe Identity API with sessionToken
    // stripe.identity.verificationSessions.retrieve(sessionToken)
    // Extract only verified: boolean — discard all PII immediately
    throw new Error('Stripe Identity provider not yet implemented');
  }

  async healthCheck(): Promise<boolean> {
    // TODO: Ping Stripe API
    return !!this.secretKey;
  }
}
