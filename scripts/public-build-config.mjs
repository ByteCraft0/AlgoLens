// Run before Vite emits assets. Error messages must never include environment values.
const publicNames = new Set([
  'VITE_BASE_PATH', 'VITE_RUNTIME_ASSETS_BASE_URL', 'VITE_SUPABASE_URL',
  'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY', 'VITE_AUTH_EMAIL_ENABLED',
  'VITE_AUTH_SIGNUP_ENABLED', 'VITE_PRIVACY_CONTACT', 'VITE_AUTH_REDIRECT_URL',
  'VITE_AUTH_PHONE_ENABLED', // accepted for older configs; no SMS implementation
]);

function jwtRole(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role;
  } catch {
    return null;
  }
}

export function validatePublicBuildConfig(env) {
  for (const [name, raw] of Object.entries(env)) {
    if (!name.startsWith('VITE_')) continue;
    const value = String(raw).trim();
    const tokens = value.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) || [];
    if (!publicNames.has(name) || value.includes('sb_secret_') ||
        tokens.some(token => jwtRole(token) !== 'anon')) {
      throw new Error('Unsupported or privileged value in public Vite configuration.');
    }
    if (value && ['VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY'].includes(name) &&
        !/^sb_publishable_[\w-]+$/.test(value) && !(tokens.includes(value) && jwtRole(value) === 'anon')) {
      throw new Error('The frontend Supabase key must be a publishable key or legacy anon JWT.');
    }
  }
}
