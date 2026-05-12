# Humonics Oracle Service

A stateless identity attestation oracle that bridges real-world KYC/identity providers into the Humonics zero-knowledge pipeline.

It receives identity session tokens, verifies them against third-party providers, issues a **signed cryptographic receipt**, and immediately discards all source data. **No PII ever leaves this service.**

---

## How it works

```
Client → POST /attest
  → Validate request (zod)
  → Generate one-time nonce (Redis, 5 min TTL)
  → Call identity provider (Persona / Jumio / Stripe)
  → Provider returns: verified = true | false
  → If verified  → build AttestationReceipt → sign (BabyJubJub) → return receipt
  → If rejected  → return 401 with reason code only
  → Provider response discarded immediately in both cases
```

The signed `AttestationReceipt` is the **only** thing that leaves this service. It contains no names, document numbers, or provider user IDs — only a Poseidon commitment over `(nonce, timestamp, providerCode)`.

---

## AttestationReceipt

```typescript
interface AttestationReceipt {
  nonce: string;        // One-time — prevents zk replay attacks
  timestamp: number;    // Unix timestamp
  providerCode: string; // 'persona' | 'jumio' | 'stripe'
  commitment: string;   // Poseidon(nonce, timestamp, providerCode) — zero PII
  signature: {          // Oracle ECDSA signature (BabyJubJub)
    r: string;
    s: string;
  };
}
```

---

## Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js ≥ 18, TypeScript 5 |
| HTTP | Fastify |
| Signing | `@noble/curves` — BabyJubJub ECDSA |
| Validation | Zod |
| Nonce store | Redis (TTL only — no user data) |
| Rate limiting | `@fastify/rate-limit` |
| Tests | Jest + ts-jest |

---

## Project structure

```
src/
├── providers/
│   ├── base-provider.ts      # IdentityProvider interface
│   ├── persona.ts            # Persona Gov ID
│   ├── jumio.ts              # Jumio biometric liveness
│   └── stripe-identity.ts   # Stripe Identity
├── attestation/
│   ├── nonce.ts              # One-time nonce — Redis TTL
│   ├── receipt.ts            # AttestationReceipt type + builder
│   └── signer.ts             # BabyJubJub ECDSA signing
├── routes/
│   ├── attest.ts             # POST /attest
│   └── health.ts             # GET /health
├── middleware/
│   ├── rate-limit.ts
│   └── request-id.ts
└── index.ts                  # Fastify entry point
tests/
├── mocks/providers.ts        # Provider mocks (no real KYC calls in tests)
├── attest.test.ts
└── nonce.test.ts
```

---

## API

### `POST /attest`

```json
// Request
{
  "provider": "persona" | "jumio" | "stripe",
  "sessionToken": "<provider session token>",
  "contentHash": "<sha256 hex of content being certified>"
}

// 200 — verified
{
  "receipt": { ...AttestationReceipt },
  "expiresAt": 1234567890
}

// 401 — rejected
{
  "error": "VERIFICATION_FAILED" | "SESSION_EXPIRED" | "PROVIDER_ERROR"
}
```

### `GET /health`

```json
{ "status": "ok", "providers": { "persona": true, "jumio": false, "stripe": true } }
```

---

## Setup

```bash
cp .env.example .env
# Fill in ORACLE_PRIVATE_KEY, REDIS_URL, and whichever provider keys you need

npm install
npm run dev
```

### Environment variables

```bash
# Required
ORACLE_PRIVATE_KEY=   # BabyJubJub private key (hex) — never log or commit this
REDIS_URL=            # Redis connection string

# Provider keys (configure only the ones in use)
PERSONA_API_KEY=
JUMIO_API_KEY=
JUMIO_API_SECRET=
STRIPE_SECRET_KEY=

# Optional
PORT=3000
LOG_LEVEL=info        # Never use 'debug' in production — it logs request bodies
RATE_LIMIT_MAX=10     # Requests per minute per IP on /attest
```

---

## Running tests

```bash
npm test
```

All provider SDKs are mocked — no real KYC calls are made in tests.

---

## Security & privacy constraints

- **No PII stored or logged.** Request bodies are never logged — only request IDs and status codes.
- **No provider response data forwarded.** `verify()` returns `boolean` only; all provider payload is discarded in memory.
- **Nonces are single-use.** Consumed atomically in Redis on first use — prevents replay attacks on the zk circuit.
- **Oracle private key** is loaded from env only, never hardcoded, never logged.
- **Rate limited** to 10 requests/min per IP on `/attest`.
- **Zod validation** on all incoming requests before any processing.

---

## Roadmap

- [ ] Implement Persona Gov ID `verify()` integration
- [ ] Implement Jumio biometric liveness `verify()` integration
- [ ] Implement Stripe Identity `verify()` integration
- [ ] Replace SHA-256 commitment with Poseidon hash (pending `@humonics/poseidon`)
- [ ] Scope rate limiting to `/attest` only
- [ ] Docker + deployment config
