# Architecture decision records

## ADR 001 — Route by task, not one fixed model

Applications contain heterogeneous business functions. BedrockOps decomposes requests and permits deterministic services, economy models, and higher-capability alternatives. The trade-off is additional evaluation and routing complexity.

## ADR 002 — Hard constraints precede scoring

Weighted scores cannot compensate for an unsupported modality, unavailable region, missing required feature, or exhausted budget. Incompatibility, uncertainty, and infeasibility are therefore classified before ranking.

## ADR 003 — Replace unnecessary inference

Exact order status, known FAQ retrieval, citation checks, and calculations use deterministic handlers. This improves correctness and cost but requires explicit business logic and data access controls.

## ADR 004 — Keep public deployment simulation-only

The Vercel build has no AWS SDK runtime, credentials, inference API, or browser mode switch. This enables a safe public demonstration at the cost of not measuring real provider output or latency.

## ADR 005 — Cache by workload semantics

Exact caching is permitted for repeatable non-sensitive responses. Personalized account/order responses bypass semantic caching. Application response caching is distinct from Amazon Bedrock prompt caching.

## ADR 006 — Share one versioned scenario

Advisor, comparison, applications, architecture, router, FinOps, reliability, and evaluation consume one typed Zustand state. This prevents contradictory dashboard fixtures; persisted imports require version and bounds validation.

## ADR 007 — Generate architecture from workload

Simple workloads stay simple. Retrieval and queue components appear only when the scenario requires them. Actual browser behavior and proposed cloud integration remain visibly distinct.

## ADR 008 — Coordinate failure recovery with budget

The router reserves estimated budget before execution, bounds retry count, and requires fallback compatibility. Budget rejection fails before inference; provider failure may retry once and then degrade or return a clear failure.
