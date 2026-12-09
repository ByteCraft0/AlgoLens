/**
 * Lazy Singleton Supabase Client Factory
 * - Dynamically imports `@supabase/supabase-js` only when Supabase is configured AND needed,
 *   keeping Guest initial bundle size virtually unchanged from the P01 baseline.
 * - Guarantees a single coherent GoTrueClient instance across the app lifecycle.
 */

import { getSupabaseUrl, getSupabasePublishableKey, isSupabaseConfigured } from './authConfig.js';
import { supabaseSessionStorageAdapter } from './sessionStorageAdapter.js';

let clientInstance = null;
let clientPromise = null;
let testOverrideClient = null;

export function getSupabaseStorageKey() {
  const url = getSupabaseUrl();
  if (!url) return 'algolens-sb-default-auth-token';
  try {
    const host = new URL(url).hostname.split('.')[0] || 'project';
    return `algolens-sb-${host}-auth-token`;
  } catch {
    return 'algolens-sb-project-auth-token';
  }
}

export async function getSupabaseClient() {
  if (testOverrideClient) return testOverrideClient;
  if (clientInstance) return clientInstance;
  if (!isSupabaseConfigured()) return null;

  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => {
        if (testOverrideClient) return testOverrideClient;
        const url = getSupabaseUrl();
        const key = getSupabasePublishableKey();
        if (!url || !key) return null;

        clientInstance = createClient(url, key, {
          auth: {
            storage: supabaseSessionStorageAdapter,
            storageKey: getSupabaseStorageKey(),
            persistSession: true,
            autoRefreshToken: true,
            // Disabled so HashRouter routes (#/...) are never misinterpreted as OAuth fragments;
            // explicit callback handling runs via authService.processAuthCallback().
            detectSessionInUrl: false,
            flowType: 'pkce',
          },
        });
        return clientInstance;
      })
      .catch((err) => {
        clientPromise = null;
        throw err;
      });
  }

  return clientPromise;
}

export function getCachedSupabaseClient() {
  return testOverrideClient || clientInstance;
}

/**
 * Test-only hook for injecting a mocked Supabase client in Vitest suites.
 */
export function setSupabaseClientForTests(mockClient) {
  testOverrideClient = mockClient || null;
  if (!mockClient) {
    clientInstance = null;
    clientPromise = null;
  }
}
