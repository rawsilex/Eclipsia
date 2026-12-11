const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const encoder = new TextEncoder();

interface SubtleCryptoWithTimingSafe extends SubtleCrypto {
  timingSafeEqual?: (a: ArrayBufferView | ArrayBuffer, b: ArrayBufferView | ArrayBuffer) => boolean;
}

export function generateShortId(length = 7): string {
  const alphabetLen = ID_ALPHABET.length;
  const maxValid = 256 - (256 % alphabetLen);
  const chars: string[] = [];
  const buf = new Uint8Array(length * 2);

  while (chars.length < length) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && chars.length < length; i += 1) {
      const byte = buf[i];
      if (byte !== undefined && byte < maxValid) {
        const ch = ID_ALPHABET[byte % alphabetLen];
        if (ch) chars.push(ch);
      }
    }
  }

  return chars.join('');
}

export function generateEditToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Bytes(input: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return new Uint8Array(digest);
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = await sha256Bytes(input);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeCompareBytes(a: Uint8Array, b: Uint8Array): boolean {
  // SubtleCrypto.timingSafeEqual throws RangeError if byte lengths differ.
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  const subtle = crypto.subtle as SubtleCryptoWithTimingSafe;
  if (typeof subtle.timingSafeEqual === 'function') {
    return subtle.timingSafeEqual(a, b);
  }
  let diff = 0;
  for (let i = 0; i < a.byteLength; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export async function constantTimeStringEqual(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  return timingSafeCompareBytes(hashA, hashB);
}

export async function verifyEditToken(
  providedToken: string | undefined,
  storedHexHash: string,
): Promise<boolean> {
  if (!providedToken || providedToken.length < 16 || providedToken.length > 256) {
    return false;
  }
  const computedHash = await sha256Hex(providedToken);
  return timingSafeCompareBytes(encoder.encode(computedHash), encoder.encode(storedHexHash));
}
