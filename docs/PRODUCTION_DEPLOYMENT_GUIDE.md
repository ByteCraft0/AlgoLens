# Cloudflare Pages production deployment

Cloudflare Pages hosts the deployed production application.

- Repository: ByteCraft0/AlgoLens
- Production branch: main
- Initial deployed commit: 09d070e
- Node.js: 22
- Build: npm run build
- Output: dist
- Root base path: /
- Public registration: disabled
- Automatic deployments: disabled, owner-confirmed

Use public frontend configuration only. Never expose privileged credentials.

Future deployments require approval and renewed verification of headers, authentication, CORS, supported runtimes and registration restrictions.

---

## Historical record (superseded where inconsistent)

# Production deployment guide — proposed Cloudflare Pages

Deployment is not authorized by this guide. Use a host that enforces the repository `_headers` rules. GitHub Pages is not the approved production target because custom response headers are required. Cloudflare Pages free-tier availability and limits have not been independently checked here.

Use `npm ci`, `npm run build`, output `dist`, root `VITE_BASE_PATH=/`, public Supabase URL and publishable/anon key, email enabled, signup false and monitored privacy contact. Do not expose privileged credentials. Set redirect URL only after the actual HTTPS origin is known. Verify no legacy GitHub Pages workflow deploys automatically. Review the built `_headers` and root assets before upload.

After authorized deployment, configure exact production Site URL, callback allowlist and Edge Function allowed origins; remove unnecessary local origins from production configuration when appropriate. Check actual HTTP response headers for main app and both sandbox paths, including extensionless paths. Verify auth callback and recovery, existing login, logout, account isolation, mobile, asset loading, four public runtimes and Java denial. Do not perform destructive tests on existing accounts. Check PWA cache behavior and rollback path. Keep registration closed pending privacy and delivery approval. See [hosting configuration](P08_21_HOSTING_CONFIGURATION.md) and [release gates](P08_FINAL_RELEASE_GATE_MATRIX.md).
