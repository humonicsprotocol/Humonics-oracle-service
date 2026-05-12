# Contributing to Humonics Oracle Service

## Prerequisites

- Node.js ≥ 18
- Docker (for local Redis)

## Local setup

```bash
git clone git@github.com:humonicsprotocol/Humonics-oracle-service.git
cd Humonics-oracle-service
cp .env.example .env          # fill in ORACLE_PRIVATE_KEY and provider keys
docker-compose up -d          # starts Redis on localhost:6379
npm install
npm test                      # all tests should pass
npm run dev                   # starts the server on PORT (default 3000)
```

## Branch naming

| Prefix | Use |
|---|---|
| `feat/` | New feature |
| `fix/` | Bug fix |
| `chore/` | Tooling, deps, config |
| `docs/` | Documentation only |

## Running tests

```bash
npm test
```

All provider SDKs are mocked — no real KYC calls are made. Never add tests that call real provider APIs.

## PR checklist

Before opening a PR:

- [ ] `npm test` passes
- [ ] No PII in logs or responses (request bodies must never be logged)
- [ ] No raw provider errors exposed — map everything to `HumonicsError` codes
- [ ] `.env.example` updated if new env vars were added
- [ ] Nonce validation is not skipped

## Privacy constraint (non-negotiable)

This service must never store, log, or forward raw PII. The only thing that leaves this service is a signed `AttestationReceipt`. If your change touches provider responses, make sure `verify()` returns only `{ verified: boolean }` and discards everything else immediately.

## Adding a new identity provider

1. Create `src/providers/<name>.ts` implementing `IdentityProvider`
2. Add it to `src/index.ts`
3. Add mock to `tests/mocks/providers.ts`
4. Add env var to `.env.example`
