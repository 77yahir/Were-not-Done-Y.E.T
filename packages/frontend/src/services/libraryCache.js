import { supabase } from "../lib/supabaseClient";

const CACHE_TTL = 60_000;

let cachedLibrary = null;

export async function getLibraryCacheKey() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session?.access_token ?? null;
}

export function getCachedLibrary(key) {
  if (
    !key ||
    !cachedLibrary ||
    cachedLibrary.key !== key ||
    Date.now() - cachedLibrary.savedAt > CACHE_TTL
  ) {
    return null;
  }

  return cachedLibrary.games;
}

export function cacheLibrary(key, games) {
  if (!key) return;

  cachedLibrary = {
    key,
    games,
    savedAt: Date.now()
  };
}

export function clearLibraryCache() {
  cachedLibrary = null;
}
