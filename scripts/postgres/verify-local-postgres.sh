#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# AlgoLens v5.0.1 — Repeatable Local PostgreSQL Migration & Security Test Runne
# =============================================================================
# Strict isolation & safety rules:
# - Connects ONLY to the local Unix socket (/var/run/postgresql), port 5432,
#   and designated test database `algolens_registration_test`.
# - Stops immediately on any SQL or shell error (set -euo pipefail, ON_ERROR_STOP=1).
# - Never modifies production migrations, never connects to Supabase/remote hosts,
#   and never prompts for or stores sudo passwords.
# =============================================================================

readonly SOCKET_DIR="/var/run/postgresql"
readonly PG_PORT="5432"
readonly TEST_DB="algolens_registration_test"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

if [[ "${PGHOST:-}" != "" && "${PGHOST}" != "${SOCKET_DIR}" ]]; then
  echo "[ERROR] Refusing non-socket PGHOST='${PGHOST}'. Only '${SOCKET_DIR}' is permitted." >&2
  exit 2
fi

if [[ "${PGDATABASE:-}" != "" && "${PGDATABASE}" != "${TEST_DB}" ]]; then
  echo "[ERROR] Refusing non-designated PGDATABASE='${PGDATABASE}'. Only '${TEST_DB}' is permitted." >&2
  exit 2
fi

PG_USER_ARGS=()
if [[ -n "${PGUSER:-}" ]]; then
  PG_USER_ARGS=(-U "${PGUSER}")
fi

run_psql_file() {
  local label="$1"
  local file_path="$2"
  if [[ ! -f "${file_path}" ]]; then
    echo "[ERROR] Missing SQL file: ${file_path}" >&2
    exit 1
  fi
  echo "==> Running: ${label}"
  psql -X \
    -h "${SOCKET_DIR}" \
    -p "${PG_PORT}" \
    -d "${TEST_DB}" \
    "${PG_USER_ARGS[@]}" \
    -v ON_ERROR_STOP=1 \
    -P pager=off \
    -f "${file_path}"
}

echo "[AlgoLens PG Runner] Target: socket=${SOCKET_DIR} port=${PG_PORT} db=${TEST_DB}"

if ! command -v psql >/dev/null 2>&1; then
  echo "[ERROR] 'psql' is not installed in this Ubuntu environment." >&2
  exit 1
fi

if ! psql -X -h "${SOCKET_DIR}" -p "${PG_PORT}" -d "${TEST_DB}" "${PG_USER_ARGS[@]}" -v ON_ERROR_STOP=1 -tAc "SELECT 1;" >/dev/null 2>&1; then
  echo "[ERROR] Cannot connect to local PostgreSQL database '${TEST_DB}' via '${SOCKET_DIR}:${PG_PORT}' as user '$(whoami)'." >&2
  echo "        Run the one-time role/database setup inside Ubuntu:" >&2
  echo "          sudo -u postgres psql -v ON_ERROR_STOP=1 -c \"DO \\\$\\\$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$(whoami)') THEN CREATE ROLE $(whoami) WITH LOGIN SUPERUSER; ELSE ALTER ROLE $(whoami) WITH LOGIN SUPERUSER; END IF; END \\\$\\\$;\"" >&2
  echo "          sudo -u postgres bash -c \"psql -tAc \\\"SELECT 1 FROM pg_database WHERE datname = '${TEST_DB}'\\\" | grep -q 1 || createdb -O $(whoami) ${TEST_DB}\"" >&2
  echo "        Or run the test runner directly as postgres:" >&2
  echo "          sudo -u postgres bash \"${SCRIPT_DIR}/verify-local-postgres.sh\"" >&2
  exit 1
fi

FIXTURE_SQL="${SCRIPT_DIR}/00_supabase_compat_fixture.sql"
MIGRATIONS=(
  "${REPO_ROOT}/supabase/migrations/20261209000001_algolens_auth_schema.sql"
  "${REPO_ROOT}/supabase/migrations/20261209000002_algolens_avatar_storage.sql"
  "${REPO_ROOT}/supabase/migrations/20261209000003_algolens_deletion_challenges.sql"
  "${REPO_ROOT}/supabase/migrations/20261213000001_algolens_least_privilege.sql"
  "${REPO_ROOT}/supabase/migrations/20261216000001_algolens_policy_acceptances_and_registration_gate.sql"
)
VERIFY_SQL="${SCRIPT_DIR}/01_verify_migrations_and_security.sql"

run_psql_file "00 Supabase compatibility fixture" "${FIXTURE_SQL}"

for migration in "${MIGRATIONS[@]}"; do
  run_psql_file "Migration: $(basename "${migration}")" "${migration}"
done

run_psql_file "01 Migration & security verification suite" "${VERIFY_SQL}"

echo "[PASS] All 5 migrations and PostgreSQL verification assertions succeeded on '${TEST_DB}'."
