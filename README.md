# Humonics Oracle Service

A stateless identity attestation oracle that bridges real-world KYC/identity providers and Stellar **SEP-12** anchors into the Humonics zero-knowledge pipeline.

It validates identity session tokens, signs a **Poseidon + BabyJubJub EdDSA** receipt, and immediately discards all provider response data. **No PII ever leaves this service.**

---

## How It Works

```
Client → POST /attest
  → Validate request (zod)
  → Generate one-time nonce (Redis, 5 min TTL)
  → Verify against provider (sep12 | persona | jumio | stripe)
  → Provider returns: { verified: boolean } — all PII discarded immediately
  → If verified  → Poseidon(nonce, timestamp, providerId) → BabyJubJub EdDSA sign → return receipt
  → If rejected  → return 401 with reason code only
```

---

## `AttestationReceipt`

```typescript
interface AttestationReceipt {
  nonce: string;        // One-time nonce — prevents ZK replay attacks
  timestamp: number;    // Unix timestamp
  providerCode: string; // 'persona' | 'jumio' | 'stripe' | 'sep12'
  providerId: number;   // 1=persona, 2=jumio, 3=stripe, 4=sep12
  commitment: string;   // Poseidon(nonce, timestamp, providerId) — zero PII
  signature: {          // BabyJubJub EdDSA-Poseidon (circomlib compatible)
    r8x: string;
    r8y: string;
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
| ZK Signing | `circomlibjs` — Poseidon + BabyJubJub EdDSA (`bn128`) |
| Validation | Zod |
| Nonce store | Redis (TTL only — no user data) |
| Rate limiting | `@fastify/rate-limit` |
| Tests | Jest + ts-jest |

---

## Supported Providers

| Provider | Env Vars | Integration |
|---|---|---|
| **Stellar SEP-12** (`sep12`) | `SEP12_KYC_SERVER_URL` | `GET /customer` with SEP-10 JWT (`status === 'ACCEPTED'`) |
| **Persona** (`persona`) | `PERSONA_API_KEY` | `GET /api/v1/inquiries/:id` (`approved` / `completed`) |
| **Stripe Identity** (`stripe`) | `STRIPE_SECRET_KEY` | `GET /v1/identity/verification_sessions/:id` (`verified`) |
| **Jumio** (`jumio`) | `JUMIO_API_KEY`, `JUMIO_API_SECRET` | `GET /api/v1/workflow-executions/:id/status` (`PROCESSED` + `PASSED`) |

---

## API

### `POST /attest`

```jsonc
// Request
{
  "provider": "sep12" | "persona" | "jumio" | "stripe",
  "sessionToken": "<SEP-10 JWT or provider session token>",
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
{ "status": "ok", "providers": { "sep12": true, "persona": true, "jumio": false, "stripe": true } }
```

---

## Setup & Development

```bash
cp .env.example .env
# Fill in ORACLE_PRIVATE_KEY, REDIS_URL, and at least one provider config

npm install
npm run build
npm test
npm run dev
```

---

## Security & Privacy Constraints

- **No PII stored or logged.** Request bodies are never logged — only request IDs and status codes.
- **No provider payload forwarded.** Providers return `{ verified: boolean }` only.
- **Single-use nonces.** Stored with 5-minute TTL in Redis.
- **Rate limited** to 10 requests/min per IP.

## License

MIT License — see [LICENSE](./LICENSE).
