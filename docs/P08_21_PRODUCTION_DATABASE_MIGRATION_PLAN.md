# AlgoLens P08.21 Existing Database Migration Record and Recovery Plan

Status: APPLIED AND INDEPENDENTLY INSPECTED on 2026-12-13. Do not rerun blindly.

The existing algolens-dev project already had five application tables and private avatar bucket. Migration 03 installed deletion infrastructure and migration 04 normalized least-privilege grants. Both executed under psql --single-transaction with ON_ERROR_STOP=1, with table locks and before/after assertions. Exit code 0. The generated migration SHA-256 was BC4F04E1F4F7EF324497911F2AEE12A3384DA39326FE09ACF8B233894F5720B8.

Before/after counts: users 3, profiles 3, preferences 3, progress 3, learning activity 31, saved algorithms 0, avatar objects 1. Separate dashboard queries verified six RLS/forced-RLS tables, 11 CRUD groups, required RPCs and unique claim index. This is not complete proof of row contents or all privilege paths.

## Recovery

The owner created a private 412 KiB logical dump using pg_dump 18.7 against PostgreSQL 17.12. Inventory, SHA-256 and full archive read passed. The archive includes sensitive Auth and Vault records. A 64,107-byte PNG was downloaded separately with a local checksum inventory. Keep these private outside the repository. Full restoration compatibility has not been rehearsed; managed schemas, roles, Auth configuration, secrets and storage bytes may require separate recovery procedures.

If a problem appears, stop further deployments, preserve evidence and diagnose read-only. Do not restore the whole dump into the existing project, undo grants indiscriminately or delete users. Prefer a reviewed, narrowly scoped corrective migration; rehearse any restoration in a separate authorized disposable environment. Before future database changes refresh backups. Dashboard SQL application did not establish CLI migration history; reconcile history separately before automated migration tooling is used.
