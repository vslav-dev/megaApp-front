import { CACHE_KEY_VERSIONS, CacheKey } from '@app/shared/const';

// Stored keys are arbitrary strings: parsing them looks up any baseKey, registered or not.
const REGISTERED_VERSIONS: Readonly<Partial<Record<string, number>>> = CACHE_KEY_VERSIONS;

let cacheUserId = 'guest';

export function setCacheUserId(userId: number): void {
  cacheUserId = String(userId);
}

export function clearCacheUserId(): void {
  cacheUserId = 'guest';
}

export function hasCacheUser(): boolean {
  return cacheUserId !== 'guest';
}

function getCacheUserId(): string {
  return cacheUserId;
}

export function buildCacheKey(baseKey: CacheKey): string {
  return `${baseKey}:${getCacheUserId()}:v${CACHE_KEY_VERSIONS[baseKey]}`;
}

// For keys that intentionally stay tied to the browser, not the logged-in user (e.g. navbar
// collapsed state) — same registry/versioning, just no userId segment.
export function buildDeviceCacheKey(baseKey: CacheKey): string {
  return `${baseKey}:v${CACHE_KEY_VERSIONS[baseKey]}`;
}

const USER_SCOPED_KEY_PATTERN = /^([a-z_]+):[^:]*:v(\d+)$/; // matches "baseKey:userId:vN"
const DEVICE_SCOPED_KEY_PATTERN = /^([a-z_]+):v(\d+)$/; // matches "baseKey:vN" (no userId)

interface ParsedCacheKey {
  baseKey: string;
  version: number;
  isUserScoped: boolean;
}

function parseCacheKey(key: string): ParsedCacheKey | null {
  const [, userBaseKey, userVersion] = key.match(USER_SCOPED_KEY_PATTERN) ?? [];
  if (userBaseKey !== undefined && userVersion !== undefined) {
    return { baseKey: userBaseKey, version: Number(userVersion), isUserScoped: true };
  }

  const [, deviceBaseKey, deviceVersion] = key.match(DEVICE_SCOPED_KEY_PATTERN) ?? [];
  if (deviceBaseKey !== undefined && deviceVersion !== undefined) {
    return { baseKey: deviceBaseKey, version: Number(deviceVersion), isUserScoped: false };
  }

  return null;
}

// A key is stale if it's not a currently-registered baseKey at its currently-registered version
// — covers both "version bumped" and "baseKey retired entirely" in one check.
export function isStaleCacheKey(key: string): boolean {
  const parsed = parseCacheKey(key);
  if (!parsed) return false;
  return REGISTERED_VERSIONS[parsed.baseKey] !== parsed.version;
}

export function isUserScopedCacheKey(key: string): boolean {
  const parsed = parseCacheKey(key);
  return parsed !== null && parsed.isUserScoped && parsed.baseKey in REGISTERED_VERSIONS;
}

export function clearAllUserScopedCaches(): void {
  Object.keys(localStorage)
    .filter(isUserScopedCacheKey)
    .forEach((key) => localStorage.removeItem(key));
}

export function purgeStaleCacheVersions(): void {
  Object.keys(localStorage)
    .filter(isStaleCacheKey)
    .forEach((key) => localStorage.removeItem(key));
}
