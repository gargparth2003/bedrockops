# Benchmark methodology

`npm run benchmark` executes 100 warm-up recommendations followed by 2,400 fixed-seed (`20261210`) cases. It records end-to-end local recommendation-engine overhead, eligibility, strict-budget compliance, timing percentiles, and JavaScript heap delta. It does not invoke or evaluate a foundation model.

Environment fields are emitted with every run: Node runtime, operating system family, CPU architecture, dataset version, seed, warm-up count, and measured case count. Timer overhead is included.

The V2 baseline on the same workspace processed 2,400 simpler records in 17.64 ms. V3 intentionally produces richer task-specific contribution, rejection, limitation, fallback, and evidence records, so raw time is expected to increase. Report the current JSON output rather than claiming an improvement.

## Verified V3 run — 10 December 2026

Node `v26.13.1`, macOS ARM64, 100 warm-up cases, 2,400 measured cases:

| Measurement | Result |
| --- | ---: |
| Total processing | 95.75 ms |
| Mean recommendation | 0.039895 ms |
| Median recommendation | 0.037333 ms |
| P95 recommendation | 0.059125 ms |
| P99 recommendation | 0.117458 ms |
| JavaScript heap delta | 1.310 MB |
| Priced selections | 2,391 / 2,400 |
| Strict-budget compliance among priced selections | 100% |

Compared with the V2 total, this measured V3 run is 78.11 ms slower (about 5.43× total processing time) while producing substantially richer decision records. This is an engineering trade-off, not a performance improvement claim. Repeated runs vary with runtime scheduling and garbage collection.

Limitations:

- Workloads are deterministic synthetic fixtures.
- Task fit is a heuristic assumption.
- Provider latency is simulated and excluded from local engine timing.
- Heap delta is process-level and sensitive to garbage collection.
- No actual Bedrock quality, availability, throughput, or latency is measured.
