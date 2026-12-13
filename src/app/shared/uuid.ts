// A random UUID v4. crypto.randomUUID() exists only in a secure context (https or localhost), so the
// dev server opened from a phone by its network address (plain http) would lack it.
// crypto.getRandomValues() works everywhere; the rest is the UUID v4 layout.
export function randomUuid(): string {
  // Byte 6 carries the version (4), byte 8 the RFC 4122 variant.
  const bytes = crypto.getRandomValues(new Uint8Array(16)).map((byte, index) => {
    if (index === 6) return (byte & 0x0f) | 0x40;
    if (index === 8) return (byte & 0x3f) | 0x80;
    return byte;
  });
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
