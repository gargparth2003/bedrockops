# Engineering algorithms

## Workload decomposition

Natural-language extraction uses bounded deterministic rules for application category, request volume, budget, modalities, tools, and five versioned task templates. Missing values remain editable assumptions. Task percentages must total 100; request allocation is `round(total × percentage / 100)`. Deterministic lookups bypass the model pipeline.

## Candidate filtering and scoring

Filtering is `O(m × c)` for `m` catalog models and `c` configured constraints. It distinguishes incompatible, unverified, and infeasible candidates. Scoring normalizes non-negative objective weights, then records the raw value, normalized value, weight, evidence class, and contribution for each criterion. Task fit and latency are assumptions, never probabilities.

## Pareto frontier

The current exact implementation is `O(m²)` and appropriate for a small curated catalog. Candidate A dominates B only when A is no more expensive, no worse on both comparable assumptions, and strictly better on at least one. Unpriced models are excluded from the comparable frontier rather than treated as free.

## Pricing and optimization

Token arithmetic uses `decimal.js`. Task costs are calculated independently, then reconciled in a fixed waterfall: feasible model baseline, deterministic substitution, exact response cache, retry/fallback overhead. Each stage consumes the preceding balance, preventing double counting. Unknown components remain `null`.

## Routing, retry, and fallback

Typed events describe validation, classification, deterministic handling, cache lookup, model filtering, budget reservation, simulation execution, validation, telemetry, and return. Provider/timeout failures permit one retry, followed by a compatible fallback. Budget rejection occurs before inference. Every public event is bounded and synthetic.

## Architecture generation

The graph is derived from shared scenario state. Common validation, routing, budget, model, validation, and telemetry nodes are reused; RAG adds retrieval, batch adds a queue, and cache configuration controls the cache path. This is linear in generated nodes and edges.

## Browser persistence

Scenario persistence is opt-in through Save, stores at most five version-3 scenarios, and caps serialized storage at 100 KB. Restore validates version and task count. Reset returns to the e-commerce template. Sensitive prompts should not be persisted.
