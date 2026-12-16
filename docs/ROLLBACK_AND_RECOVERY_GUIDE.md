# Rollback and Recovery Guide

## Cloudflare Pages

The first accepted production deployment uses main commit `09d070e`.

For future regressions:

1. Stop automatic deployments.
2. Identify an earlier accepted deployment in Cloudflare deployment history.
3. Use the rollback action if available, following owner approval.
4. Otherwise rebuild and manually deploy the exact approved commit.
5. Recheck security headers, authentication, CORS, runtime functionality and registration closure.

Rollback has not been rehearsed. Initially only one production deployment is established.

Legacy GitHub Pages deployment is disabled.

## Backend recovery & free-tier limitations

- Frontend rollback does not reverse database migrations.
- Preserve existing user data. Never reset the production database or perform destructive verification against existing accounts.
- **No Supabase Free Scheduled Backups / PITR:** As verified on December 16, 2026, the current Supabase Free plan does **not** include user-accessible scheduled database backups or Point-in-Time Recovery (PITR), and managed recovery guarantees are absent.
- **No Automated PII Exports:** Do not configure automated bulk exports of production personal data. See [V5_0_1_DATA_RECOVERY_AND_INCIDENT_RESPONSE.md](V5_0_1_DATA_RECOVERY_AND_INCIDENT_RESPONSE.md) and [V5_0_1_PRODUCTION_ROLLOUT_RUNBOOK.md](V5_0_1_PRODUCTION_ROLLOUT_RUNBOOK.md) for the minimal recovery and incident-response procedure (including immediate registration closure and 24-hour dashboard log triage).
