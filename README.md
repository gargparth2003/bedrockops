# BedrockOps — AI Model Intelligence & Cloud Architecture Studio

**Right Model. Right Architecture. Right Cost.**

BedrockOps is a public simulation for decomposing AI applications, filtering incompatible Amazon Bedrock model candidates, explaining multi-objective recommendations, generating workload-specific cloud topology, and inspecting cost and failure trade-offs. It is developed by Parth Garg, a Master's student specializing in Cloud Computing.

- [Live application](https://bedrockops-parth.vercel.app)
- [Model Intelligence Advisor](https://bedrockops-parth.vercel.app/console/advisor)
- [Portfolio case study](https://parthgarg.vercel.app/projects/bedrockops)

> The public build has no AWS SDK invocation runtime, credentials, inference endpoint, or paid model call. Model responses and provider behavior are simulated. Verified specifications, local measurements, estimates, heuristics, simulations, and unknown values are displayed separately.

![Model Intelligence Advisor](public/screenshots/v3-advisor.png)

The repository includes production-rendered evidence for the complete decision flow:

| Decision explanation | Comparison Lab |
| --- | --- |
| ![Decision explanation](public/screenshots/v3-decision-explanation.png) | ![Comparison Lab](public/screenshots/v3-comparison.png) |

| FinOps Studio | E-commerce application case |
| --- | --- |
| ![FinOps Studio](public/screenshots/v3-finops.png) | ![E-commerce application case](public/screenshots/v3-ecommerce.png) |

## Engineering problem

An application rarely has one undifferentiated “AI task.” Order lookup, retrieval, classification, image understanding, summarization, and open-ended reasoning have different capability, evidence, latency, and cost requirements. A single fixed model can therefore be incompatible, unnecessarily expensive, or operationally fragile.

BedrockOps treats selection as a transparent systems decision:

```text
application requirements
  → workload decomposition
  → deterministic substitution
  → hard capability constraints
  → dimensioned cost calculation
  → normalized objective contributions
  → ranked and Pareto alternatives
  → workload-specific topology
  → typed request events
  → cost, failure, and evidence analysis
```

## Eight integrated workspaces

1. **Model Intelligence** — natural-language extraction, task allocation, hard filters, contribution waterfall, rejection and fallback records.
2. **Comparison Lab** — two-to-five model comparison, workload-specific fit, cost differences, evidence limitations, and Pareto view.
3. **Application Studio** — e-commerce, software assistant, enterprise RAG, high-throughput support, and batch processing case studies.
4. **Architecture Studio** — workload-dependent XYFlow topology, component drawers, synchronized events, replay, step and reduced-motion controls.
5. **Intelligent Router** — typed validation, deterministic handling, scoped caching, candidate ranking, budget reservation, and bounded fallback.
6. **FinOps Studio** — task attribution, decimal-safe model pricing, ordered savings waterfall, budget and traffic what-if controls.
7. **Reliability & Security** — failure injection, one-retry budget, compatible fallback, SLO assumptions, trust boundaries, and controls.
8. **Evaluation Lab** — fixed-seed router cases, evidence classification, benchmark methodology, and decision-record export.

Legacy V2 console URLs remain routed into the appropriate integrated workspace.

## Recommendation algorithm

Known incompatibilities are removed before scoring: lifecycle, region snapshot, text output, modality, streaming, tools, structured output, context, and configured budget. Unknown required capabilities become `UNVERIFIED`; known conflicts become `INCOMPATIBLE`; priced candidates above budget become `INFEASIBLE`.

For eligible candidates, configurable weights are normalized to sum to one:

```text
score = quality-fit contribution
      + capability contribution
      + cost contribution
      + latency-assumption contribution
      + inverse-risk contribution
```

Every criterion exposes raw value, normalized value, weight, contribution, and evidence label. “Quality fit” is a versioned task-specific heuristic, not measured foundation-model accuracy. Simulated provider latency is not presented as Bedrock latency.

Pareto analysis uses only candidates with comparable estimated cost, heuristic task fit, and simulated performance assumptions. Missing cost is not treated as zero.

## Workload and cost modeling

Five flagship templates allocate monthly traffic across business functions. The e-commerce case, for example, routes exact order status to deterministic logic while retaining separate model decisions for support, product comparison, image understanding, and review classification.

Token expense uses `decimal.js`:

```text
input  = input tokens  × input USD / 1,000,000
output = output tokens × output USD / 1,000,000
```

Only exact pricing dimensions stored in the curated snapshot are calculated. Unknown embedding, modality, regional, or infrastructure prices remain unresolved. The savings waterfall applies deterministic substitution, exact cache savings, and retry overhead once in a fixed order to avoid double counting.

## Architecture and reliability

The browser implements a bounded simulation control plane and typed event timeline. Nodes and edges are generated from the shared scenario: batch adds a bounded queue, RAG adds retrieval, and cache configuration changes the route. Proposed model/AWS integration is visually distinct from implemented browser behavior.

Failure injection supports provider unavailability, timeout, cache failure, budget denial, and queue pressure. Provider/timeout paths allow one bounded retry and a compatible fallback; budget rejection fails before inference. These demonstrations do not establish production availability.

![Architecture Studio](public/screenshots/v3-architecture.png)

## Catalog and evidence

Catalog `2026.12.10-curated.2` is a curated official-source snapshot—not a complete Bedrock inventory and not proof of account-level access. It records exact IDs, lifecycle, known modalities/features, curated region/profile assumptions, verification date, source links, and nullable price/limit fields.

- [Amazon Bedrock models at a glance](https://docs.aws.amazon.com/bedrock/latest/userguide/model-cards.html)
- [Model lifecycle](https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle.html)
- [API compatibility](https://docs.aws.amazon.com/bedrock/latest/userguide/apis.html)
- [Prompt caching](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html)
- [Pricing](https://aws.amazon.com/bedrock/pricing/)
- [Generative AI Lens](https://docs.aws.amazon.com/wellarchitected/latest/generative-ai-lens/)

Run `npm run catalog:validate` after catalog edits. Reverify account/region availability and exact price dimensions before any private integration.

## Reproducible local setup

Requires Node.js 22+ and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. No environment file or credentials are required.

Release checks:

```bash
npm run verify
npm run test:e2e
npm run benchmark
npm audit --omit=dev
```

Docker:

```bash
docker compose up --build
```

Terraform reference validation (never runs `apply`):

```bash
terraform -chdir=infra fmt -check
terraform -chdir=infra init -backend=false
terraform -chdir=infra validate
```

The Terraform reference defaults to creating zero resources. KMS, DynamoDB PITR, IAM, and future AWS integration require an explicit billable-resource opt-in and operator review.

## Documentation

- [Algorithms](docs/ALGORITHMS.md)
- [Architecture decisions](docs/ARCHITECTURE_DECISIONS.md)
- [Benchmark methodology and results](docs/BENCHMARKS.md)
- [Security policy](SECURITY.md)
- [Interview guide](docs/INTERVIEW_GUIDE.md)

## Known limitations

- Actual Bedrock model quality and provider latency have not been measured.
- Task-fit and provider-latency values are transparent simulation assumptions.
- The curated catalog is intentionally incomplete and includes unresolved fields.
- Browser-local budgets, queues, caches, and circuit breakers are not distributed production controls.
- Infrastructure estimates omit unresolved pricing dimensions instead of assuming zero.
- The Terraform configuration is an unapplied reference, not deployed infrastructure.

## Author

**Parth Garg** — Master's student specializing in Cloud Computing  
[GitHub](https://github.com/gargparth2003)

BedrockOps is an independent engineering project inspired by AWS cloud management workflows. It is not affiliated with or endorsed by Amazon Web Services.
