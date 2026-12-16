/**
 * AlgoLens Profile & Avatar Service
 * - Manages private `public.profiles` rows and private `avatars` storage objects.
 * - Supports Unicode initials fallback, deterministic accessible avatar colors,
 *   client-side metadata stripping when uploading images, and safe MIME/size validation.
 */

import { getSupabaseClient } from '../auth/supabaseClient.js';
import { isSupabaseConfigured } from '../auth/authConfig.js';
import { sanitizeDisplayName, validateDisplayName } from '../auth/authValidation.js';
import { generateInitials, getDeterministicAvatarColor } from '../components/profile/UserAvatar.jsx';

export { generateInitials, getDeterministicAvatarColor };

export const ALLOWED_AVATAR_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const signedAvatarUrlCache = new Map();
let avatarCacheGeneration = 0;
const MAX_SIGNED_AVATAR_URLS = 64;

export function clearProfileCaches() {
  avatarCacheGeneration += 1;
  signedAvatarUrlCache.clear();
}

export function validateAvatarFile(file) {
  if (!file) {
    return { valid: false, error: 'Select an image file to upload.' };
  }
  const mime = String(file.type || '').toLowerCase();
  if (!ALLOWED_AVATAR_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: 'Only PNG, JPEG, or WebP images are permitted. SVG and HTML files are blocked for security.',
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, error: 'The selected image file is empty.' };
  }
  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Profile image must be 2 MB or smaller.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Strip EXIF/camera/location metadata by re-encoding through an offscreen canvas when supported.
 */
async function stripImageMetadataIfSupported(file) {
  if (
    typeof document === 'undefined' ||
    typeof createImageBitmap !== 'function'
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 512;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width || 1, bitmap.height || 1));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const targetMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const blob = await new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b), targetMime, 0.9);
    });
    if (!blob || blob.size > MAX_AVATAR_SIZE_BYTES) {
      return file;
    }
    return blob;
  } catch {
    return file;
  }
}

/**
 * Idempotently retrieve or initialize the authenticated user's profile row.
 */
export async function fetchOrCreateProfile(user, { signal, createIfMissing = true } = {}) {
  if (!user?.id) return null;
  if (!isSupabaseConfigured()) {
    return {
      id: user.id,
      display_name: sanitizeDisplayName(user.user_metadata?.display_name || ''),
      avatar_path: null,
      created_at: user.created_at || null,
      updated_at: null,
    };
  }

  const client = await getSupabaseClient();
  if (!client) return null;
  if (signal?.aborted) return null;

  const { data: existing, error: selectError } = await client
    .from('profiles')
    .select('id, display_name, avatar_path, created_at, updated_at')
    .eq('id', user.id)
    .maybeSingle();

  if (signal?.aborted) return null;
  if (selectError) throw new Error('Unable to load user profile.');
  if (existing) return existing;

  const fallbackName = sanitizeDisplayName(user.user_metadata?.display_name || '');
  if (!createIfMissing) {
    return {
      id: user.id,
      display_name: fallbackName,
      avatar_path: null,
      created_at: user.created_at || null,
      updated_at: null,
    };
  }
  const { data: created, error: insertError } = await client
    .from('profiles')
    .upsert(
      { id: user.id, display_name: fallbackName },
      { onConflict: 'id', ignoreDuplicates: true }
    )
    .select('id, display_name, avatar_path, created_at, updated_at')
    .maybeSingle();

  if (signal?.aborted) return null;
  if (insertError) throw new Error('Unable to initialize user profile.');
  return (
    created || {
      id: user.id,
      display_name: fallbackName,
      avatar_path: null,
      created_at: user.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  );
}

export async function updateOwnProfile(userId, updates) {
  if (!userId) throw new Error('You must be signed in to update your profile.');
  const payload = {};

  if (Object.prototype.hasOwnProperty.call(updates, 'display_name')) {
    const check = validateDisplayName(updates.display_name, { required: false });
    if (!check.valid) throw new Error(check.error);
    payload.display_name = check.name;
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'avatar_path')) {
    payload.avatar_path = updates.avatar_path || null;
  }

  const client = await getSupabaseClient();
  if (!client) throw new Error('Cloud profile service is not configured.');

  const { data, error } = await client
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, display_name, avatar_path, created_at, updated_at')
    .single();

  if (error) throw new Error('Failed to save profile changes.');

  // Mirror display_name to auth user metadata when updated so future sessions match
  if (Object.prototype.hasOwnProperty.call(payload, 'display_name')) {
    await client.auth.updateUser({ data: { display_name: payload.display_name } }).catch(() => {});
  }

  return data;
}

export async function getAvatarSignedUrl(avatarPath, userId) {
  if (typeof avatarPath !== 'string' || !avatarPath || !isSupabaseConfigured()) return null;
  const generation = avatarCacheGeneration;
  // Ensure avatarPath stays scoped under this user's own folder
  if (userId && !avatarPath.startsWith(`${userId}/`)) {
    return null;
  }

  const cached = signedAvatarUrlCache.get(avatarPath);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const client = await getSupabaseClient();
  if (!client || generation !== avatarCacheGeneration) return null;

  const { data, error } = await client.storage.from('avatars').createSignedUrl(avatarPath, 3600);
  if (generation !== avatarCacheGeneration || error || typeof data?.signedUrl !== 'string' || !data.signedUrl) return null;

  signedAvatarUrlCache.delete(avatarPath);
  if (signedAvatarUrlCache.size >= MAX_SIGNED_AVATAR_URLS) {
    signedAvatarUrlCache.delete(signedAvatarUrlCache.keys().next().value);
  }

  signedAvatarUrlCache.set(avatarPath, {
    url: data.signedUrl,
    expiresAt: Date.now() + 50 * 60 * 1000,
  });
  return data.signedUrl;
}

export async function uploadProfileAvatar(userId, file, previousAvatarPath = null) {
  if (!userId) throw new Error('Sign in before uploading a profile picture.');
  const validation = validateAvatarFile(file);
  if (!validation.valid) throw new Error(validation.error);

  const client = await getSupabaseClient();
  if (!client) throw new Error('Cloud storage service is not configured.');

  const cleanedBlob = await stripImageMetadataIfSupported(file);
  const contentType = cleanedBlob.type || file.type;
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await client.storage
    .from('avatars')
    .upload(objectPath, cleanedBlob, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error('Failed to upload profile image. Check file permissions and size limits.');
  }

  const updatedProfile = await updateOwnProfile(userId, { avatar_path: objectPath });

  if (previousAvatarPath && previousAvatarPath !== objectPath && previousAvatarPath.startsWith(`${userId}/`)) {
    signedAvatarUrlCache.delete(previousAvatarPath);
    await client.storage.from('avatars').remove([previousAvatarPath]).catch(() => {});
  }

  const signedUrl = await getAvatarSignedUrl(objectPath, userId);
  return { profile: updatedProfile, signedUrl };
}

export async function removeProfileAvatar(userId, currentAvatarPath) {
  if (!userId) throw new Error('Sign in before removing a profile picture.');
  const client = await getSupabaseClient();
  if (!client) throw new Error('Cloud storage service is not configured.');

  if (currentAvatarPath && currentAvatarPath.startsWith(`${userId}/`)) {
    signedAvatarUrlCache.delete(currentAvatarPath);
    await client.storage.from('avatars').remove([currentAvatarPath]).catch(() => {});
  }

  return updateOwnProfile(userId, { avatar_path: null });
}
