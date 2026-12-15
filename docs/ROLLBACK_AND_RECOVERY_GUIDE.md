# Rollback and Recovery Guide

## Cloudflare Pages

The first accepted production deployment uses main commit 09d070e.

For future regressions:

1. Stop automatic deployments.
2. Identify an earlier accepted deployment in Cloudflare deployment history.
3. Use the rollback action if available, following owner approval.
4. Otherwise rebuild and manually deploy the exact approved commit.
5. Recheck security headers, authentication, CORS, runtime functionality and registration closure.

Rollback has not been rehearsed. Initially only one production deployment is established.

Legacy GitHub Pages deployment is disabled.

## Backend recovery

Frontend rollback does not reverse database migrations.

Preserve existing user data. Never reset the production database or perform destructive verification against existing accounts.

Confirm backup availability and obtain separate authorization before backend recovery. Keep public registration disabled.
