# AlgoLens — Remote Execution Gateway & Provider Evaluation (P07.4)

## 1. Provider Evaluation Summary

AlgoLens evaluated isolated remote execution providers for **C99**, **C++17**, and **Java 17** compatible with a static GitHub Pages frontend + Supabase backend:

| Criterion | Judge0 CE (Self-Hosted / Managed RapidAPI) | Unofficial Public Demo Endpoints |
| --- | --- | --- |
| **C99 / C++17 / Java 17** | Supported (GCC 9.2+, G++ 9.2+, OpenJDK 17 language IDs `50`, `54`, `91`) | Unverified / unstable |
| **Container Isolation** | `isolate` cgroup/namespace sandbox (CPU, wall time, memory, process, network, filesystem limits) | Not guaranteed |
| **Authentication & SLA** | API token / RapidAPI key; configurable quotas & paid tiers | No SLA; shared public rate limits |
| **Data Retention & Privacy** | Configurable on self-hosted; subject to RapidAPI/Judge0 terms on managed | Publicly shared / unguaranteed |
| **Recommendation** | **Recommended** (managed Judge0 CE or owner-controlled Judge0 instance) | **Rejected** for production |

> **Important**: No paid service activation, billing enrollment, or live gateway deployment has been performed. Remote execution remains disabled (`VITE_REMOTE_EXECUTION_GATEWAY_URL` unset) until Gate C owner authorization.

## 2. Secure Gateway Architecture (`supabase/functions/execute-code/`)

- **`index.ts` / `handler.ts` / `security.ts`**: Supabase Edge Function acting as an authenticated orchestration gateway. Actual compilation occurs strictly inside the isolated Judge0 container, never inside the Edge Function runtime.
- **Server-Side Enforcement**:
  - Verifies Supabase JWT via `auth.getUser(jwt)` (401 on missing/invalid session).
  - Enforces explicit CORS origin allowlist (`ALLOWED_ORIGINS`).
  - Rejects forbidden client fields (`providerUrl`, `command`, `shell`, `compilerFlags`, `flags`, `env`, `args`).
  - Validates language ID (`c`, `cpp`, `java`), filename safety (no `..`, `/`, `\`, dotfiles), source size (`16,000` chars), and stdin size (`4,096` chars).
  - Enforces per-user concurrency (`MAX_CONCURRENT_PER_USER = 2`) and sliding-window rate limits (`12` requests / `60s`).
  - Enforces container resource limits: `cpu_time_limit: 5s`, `wall_time_limit: 10s`, `memory_limit: 131072 KB` (128 MiB), `max_processes_and_or_threads: 16`.
  - Reads `REMOTE_EXECUTION_PROVIDER_URL` and `REMOTE_EXECUTION_PROVIDER_KEY` strictly from server-side Deno secrets — never from `VITE_*` frontend variables.

## 3. Gate C Deployment & Rollback Procedure

1. Provision an authorized Judge0 CE provider or self-hosted `isolate` instance and review terms/pricing/privacy.
2. Configure Supabase Edge Function secrets: `REMOTE_EXECUTION_PROVIDER_URL`, `REMOTE_EXECUTION_PROVIDER_KEY`, `ALLOWED_ORIGINS`.
3. Deploy `supabase functions deploy execute-code`.
4. Set `VITE_REMOTE_EXECUTION_GATEWAY_URL` in production build environment and verify C99, C++17, and Java 17 smoke tests.
5. **Rollback**: Unset `VITE_REMOTE_EXECUTION_GATEWAY_URL` (frontend immediately reverts to `Remote execution unavailable — configuration required`) and/or delete/disable the Edge Function secret.
