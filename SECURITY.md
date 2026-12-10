# Security policy

BedrockOps is a simulation-first engineering project. The public application contains no AWS SDK, credentials, live inference route, unrestricted tool, arbitrary URL fetch, file-system access, or model-generated code execution.

## Controls

- Strict TypeScript and bounded browser inputs
- Hard capability and budget checks before simulated invocation
- Versioned, bounded, opt-in scenario persistence; sensitive prompts should not be saved
- Restrictive CSP, HSTS, framing, referrer and permissions headers
- Formula-safe export design and structured, redacted demonstration events
- Dependency audit, tracked-source secret patterns, full public-artifact boundary scan, browser tests, and container health gates in CI
- Optional Terraform examples use explicit model ARNs, encrypted state resources, and a default-false billable-resource opt-in

## Trust boundaries

The public browser contains only scenario state, deterministic engines, synthetic events, and report exports. It has no runtime connection to an AWS account. Credentials, Bedrock model access, durable atomic budgets, distributed caches, queues, and production telemetry belong behind a private authenticated server boundary that this repository does not implement.

Threats considered include prompt injection, sensitive-data disclosure, XSS, SSRF, broken access control, path traversal, cache poisoning, cross-session leakage, denial of wallet, resource exhaustion, dependency compromise, credential exposure, and unsafe tool execution. Controls are defense-in-depth: schema and range validation, no arbitrary server fetch or shell, no generated-code execution, safe React rendering, CSP/HSTS/framing/MIME policies, bounded browser storage, scoped cache design, and fail-closed recommendation rules.


