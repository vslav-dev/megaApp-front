// Chrome/Edge: dynamic import() rejects with this when the chunk file 404s
const CHUNK_FETCH_FAILED_RE = /failed to fetch dynamically imported module/i;
// Firefox: dynamic import() rejects with this when the chunk file 404s
const CHUNK_LOAD_FAILED_RE = /error loading dynamically imported module/i;
// Safari: module script import failure, message carries no URL
const CHUNK_IMPORT_FAILED_RE = /importing a module script failed/i;

const CHUNK_RELOAD_AT_KEY = 'megaapp_chunk_reload_at';
// A chunk error this soon after the previous reload means the fresh build itself is broken
const CHUNK_RELOAD_LOOP_WINDOW_MS = 30_000;

// Allows one reload per window and records it in the tab's session, so a broken build cannot reload forever
export function allowChunkReload(now = Date.now()): boolean {
  const lastReloadAt = Number(sessionStorage.getItem(CHUNK_RELOAD_AT_KEY));
  if (now - lastReloadAt < CHUNK_RELOAD_LOOP_WINDOW_MS) return false;
  sessionStorage.setItem(CHUNK_RELOAD_AT_KEY, String(now));
  return true;
}

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return (
    CHUNK_FETCH_FAILED_RE.test(message) || CHUNK_LOAD_FAILED_RE.test(message) || CHUNK_IMPORT_FAILED_RE.test(message)
  );
}
