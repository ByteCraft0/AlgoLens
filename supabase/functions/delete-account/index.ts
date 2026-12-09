// AlgoLens P01.1 — Privileged Account Deletion Edge Function
// Deploy via: supabase functions deploy delete-account
//
// Security guarantees:
// - Never trusts a target user ID, timestamp, or verification flag from the request body.
// - Establishes caller identity exclusively from the verified JWT via auth.getUser(jwt).
// - Verifies active session existence directly against auth.sessions via service_role RPC.
// - Fail-closed session-bound recent authentication using verified JWT `amr` claims + session_id.
// - Atomically claims short-lived, single-use, session-bound deletion challenges BEFORE storage cleanup.
// - Paginates and recursively deletes all user avatar objects in `avatars/<user.id>/...`
//   with both pre-delete cleanup and post-delete final sweep.
// - Uses SUPABASE_SERVICE_ROLE_KEY strictly inside this server-side boundary.
// - CORS enforces explicit origin allowlisting (browser convenience only, never auth).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0';
import { createDeleteAccountHandler } from './handler.ts';

const handleRequest = createDeleteAccountHandler({
  getEnv: (name: string) => Deno.env.get(name),
  createUserClient: (supabaseUrl: string, anonKey: string, authHeader: string) =>
    createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  createAdminClient: (supabaseUrl: string, serviceRoleKey: string) =>
    createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
});

Deno.serve(handleRequest);
