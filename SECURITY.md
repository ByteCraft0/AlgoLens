# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| 5.0.x | Yes |
| < 5.0.0 | No |

## Reporting a Vulnerability

If you discover a security vulnerability in **AlgoLens**, please report it responsibly without disclosing exploit details publicly until a fix is available.

- **Do not** open a public GitHub issue with sensitive vulnerability details or credentials.
- Contact the repository maintainer via GitHub Security Advisories (`ByteCraft0/AlgoLens/security/advisories/new`).
- Include a clear description of the affected component, reproduction steps, and potential impact.

Maintainers will review reports on a best-effort basis and coordinate remediation before public disclosure.

## Scope Notes

- Frontend builds only contain public Supabase configuration (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- Service-role keys and database credentials must never be committed or exposed in client bundles.
- P07 Code Studio executes only a restricted educational JavaScript AST subset inside an isolated Web Worker without DOM, network, storage, or host global access.
