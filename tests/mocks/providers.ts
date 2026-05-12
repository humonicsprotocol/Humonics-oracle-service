import type { IdentityProvider } from '../../src/providers/base-provider';

export class MockPersonaProvider implements IdentityProvider {
  readonly name = 'persona';
  private _verified: boolean;
  private _reason?: string;

  constructor(verified = true, reason?: string) {
    this._verified = verified;
    this._reason = reason;
  }

  async verify(_sessionToken: string) {
    return { verified: this._verified, reason: this._reason };
  }

  async healthCheck() {
    return true;
  }
}

export class MockJumioProvider implements IdentityProvider {
  readonly name = 'jumio';
  private _verified: boolean;

  constructor(verified = true) {
    this._verified = verified;
  }

  async verify(_sessionToken: string) {
    return { verified: this._verified };
  }

  async healthCheck() {
    return true;
  }
}

export class MockStripeProvider implements IdentityProvider {
  readonly name = 'stripe';
  private _verified: boolean;

  constructor(verified = true) {
    this._verified = verified;
  }

  async verify(_sessionToken: string) {
    return { verified: this._verified };
  }

  async healthCheck() {
    return true;
  }
}
