import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || '').trim();
const SUPABASE_ANON_KEY = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || ''
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.'
    );
  }
  return supabase;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = (
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined) || 'xenned12@gmail.com'
)
  .trim()
  .toLowerCase();

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL);
}

const EVIDENCE_BUCKET = 'evidence';

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+);/);
  const mimeType = mimeMatch?.[1] || 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Uploads a captured JPEG Data URL to the private Supabase Storage `evidence` bucket.
 * Falls back cleanly to returning the bounded Data URL if Storage is not enabled yet.
 */
export async function uploadEvidenceDataUrl(
  folder: 'selfies' | 'complaints',
  userId: string,
  fileId: string,
  dataUrl: string
): Promise<string> {
  if (!supabase || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  const safeFileId = fileId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `${Date.now()}`;
  const objectPath = `${folder}/${userId}/${safeFileId}.jpg`;

  try {
    const blob = dataUrlToBlob(dataUrl);
    const { error } = await supabase.storage.from(EVIDENCE_BUCKET).upload(objectPath, blob, {
      contentType: 'image/jpeg',
      upsert: true
    });
    if (error) {
      return dataUrl;
    }
    return objectPath;
  } catch {
    return dataUrl;
  }
}

function isStoragePath(value: string): boolean {
  return (
    Boolean(value) &&
    !value.startsWith('data:') &&
    !value.startsWith('http://') &&
    !value.startsWith('https://') &&
    !value.startsWith('/')
  );
}

/**
 * Resolves private Supabase Storage paths into short-lived signed URLs in a single batch call.
 * Leaves Data URLs and absolute HTTPS URLs untouched.
 */
export async function resolveEvidenceUrls(rawValues: string[]): Promise<Map<string, string>> {
  const resolved = new Map<string, string>();
  const storagePaths = Array.from(new Set(rawValues.filter(isStoragePath)));

  if (!supabase || storagePaths.length === 0) {
    return resolved;
  }

  try {
    const { data, error } = await supabase.storage
      .from(EVIDENCE_BUCKET)
      .createSignedUrls(storagePaths, 3600);

    if (error || !data) {
      return resolved;
    }

    data.forEach((item) => {
      if (item.path && item.signedUrl) {
        resolved.set(item.path, item.signedUrl);
      }
    });
  } catch {
    // Keep original fallback value if signing fails
  }

  return resolved;
}
