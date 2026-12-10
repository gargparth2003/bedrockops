# BedrockOps — AI Model Intelligence, Routing & FinOps Studio

**Right Model. Right Workload. Right Cost.**

BedrockOps is a simulation-first AI infrastructure console for recommending, routing, evaluating and optimizing Amazon Bedrock foundation models against workload capabilities, latency objectives and inference budgets. It is designed and developed by Parth Garg, a Master's student specializing in Cloud Computing.

**Live application:** [bedrockops-parth.vercel.app](https://bedrockops-parth.vercel.app)  
**Source:** [github.com/gargparth2003/bedrockops](https://github.com/gargparth2003/bedrockops)

> The public application makes no model calls, requires no AWS credentials and incurs no inference cost. Synthetic responses, latency and quality assumptions are labeled throughout.

![BedrockOps landing page](public/screenshots/desktop-1920.png)

![BedrockOps model advisor](public/screenshots/desktop-1440.png)

## What works

- Explainable model advisor with hard capability filters, weighted objectives, rejection reasons and genuine infeasible results
- Curated, versioned model catalog linked to official AWS sources
- Decimal-safe token pricing for records with verified model-specific rates
- Model comparison and blinded synthetic battle workspace
- Twenty contextual application demos with deterministic-substitution decisions
- Request-level router, budget controls, cache policy and 25 optimization toggles
- Event-driven architecture explorer and bounded traffic simulator
- FinOps cost explorer, RAG and safe agent demonstrations, observability and security centers
- 2,400-case fixed-seed benchmark generator and reproducible router benchmark
- Public-bundle regression tests that prohibit AWS SDKs, credentials and runtime endpoints

## Architecture

```text
Browser request
  → typed workload classification
  → deterministic/cache decision
  → capability and evidence filters
  → model-specific cost calculation
  → budget reservation simulation
  → multi-objective ranking
  → deterministic response adapter
  → cost reconciliation and trace events
```

The public Next.js application is a hard simulation boundary: it does not import AWS SDK packages and exposes no mode-switching or live-inference API. The Terraform directory is an optional, unapplied production reference. Live Amazon Bedrock and Ollama adapters are intentionally not included in the public runtime.

## Local setup

Requirements: Node.js 22+ and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. No environment file or credentials are required.

Useful checks:

```bash
npm run verify
npm run benchmark
npm run seed
docker compose up --build
```

Terraform reference validation (never runs `apply`):

```bash
terraform -chdir=infra fmt -check
terraform -chdir=infra init -backend=false
terraform -chdir=infra validate
```

## Recommendation method

Hard constraints run before ranking: lifecycle, region, modality, streaming, tool use, context evidence, verified pricing and budget. Unknown pricing is excluded from strict-budget decisions. Eligible models are ranked by configurable quality, capability, cost and latency weights. Quality and latency values in public mode are synthetic decision assumptions—not published benchmark claims. Pareto analysis operates across cost, quality assumption and latency assumption.

Text cost is calculated as:

```text
(input tokens × input USD / 1M + output tokens × output USD / 1M) × requests
```

`decimal.js` avoids binary floating-point drift. Non-token modalities require their own verified units and remain unknown until represented explicitly.

## Catalog and evidence

Catalog `2026.12.10-curated.1` is a curated snapshot, not a claim of complete Bedrock coverage. AWS now directs model discovery to its model cards, `ListFoundationModels`, and `ListInferenceProfiles`. Model access and inference-profile availability remain account- and region-specific.

- [Amazon Bedrock model cards](https://docs.aws.amazon.com/bedrock/latest/userguide/model-cards.html)
- [Amazon Bedrock model discovery](https://docs.aws.amazon.com/bedrock/latest/userguide/models-get-info.html)
- [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/)

## Security

See [SECURITY.md](SECURITY.md). The release pipeline checks strict typing, recommendation behavior, public/private separation, catalog integrity, the production build and Terraform formatting/validation. The container runs as a non-root user with dropped capabilities and no Docker socket.

## Known limitations

- Public responses and provider latency are deterministic simulations.
- The curated catalog does not cover every model and leaves unverified fields `null`.
- This project does not measure or claim actual foundation-model accuracy.
- The public cost explorer is an estimate, not an AWS invoice.
- No AWS infrastructure has been deployed by this repository.
- Browser-local controls are demonstrations; production enforcement requires an authenticated server and atomic durable budget state.

## Author

**Parth Garg** — Master's student specializing in Cloud Computing  
[GitHub](https://github.com/gargparth2003)

BedrockOps is an independent engineering project inspired by AWS cloud management workflows. It is not affiliated with or endorsed by Amazon Web Services.
