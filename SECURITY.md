# Security policy

BedrockOps is a simulation-first engineering project. The public application contains no AWS SDK, credentials, live inference route, unrestricted tool, arbitrary URL fetch, file-system access, or model-generated code execution.

## Controls

- Strict TypeScript and bounded browser inputs
- Hard capability and budget checks before simulated invocation
- Session-scoped demonstration state and no sensitive prompt persistence
- Restrictive CSP, HSTS, framing, referrer and permissions headers
- Formula-safe export design and structured, redacted demonstration events
- Dependency, public-bundle and secret-scanning release gates
- Optional Terraform examples use explicit model ARNs and encrypted state resources

## Remaining risks

This portfolio project has not received an independent penetration test. Client-side rate limits are not a substitute for a server-side gateway in production. Simulated injection detection and guardrail demonstrations cannot identify every malicious input. Catalog data can become stale and must be reverified before live operation. Browser-local data remains accessible to scripts executing in the same origin.

Report vulnerabilities privately through GitHub Security Advisories after the repository is published. Do not include credentials or personal data in reports.
