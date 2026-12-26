// Penyulitan hujung ke hujung. Kod sama untuk laptop, app web dan Scriptable, jadi tiada Buffer, WebCrypto, atob atau TextEncoder.
import nacl from 'tweetnacl';

export type Guna = 'ke-telefon' | 'ke-laptop' | 'token-telefon';

export function utf8(s: string): Uint8Array {
  const b: number[] = [];
  for (const a of s) {
    let c = a.codePointAt(0)!;
    if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd; // separuh pasangan yang terpotong
    if (c < 0x80) b.push(c);
    else if (c < 0x800) b.push(0xc0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) b.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else b.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return Uint8Array.from(b);
}
/** Hanya untuk bait yang kita sendiri tutup dengan `utf8`, jadi bentuknya sentiasa sah. */
export function dariUtf8(b: Uint8Array): string {
  const k: string[] = []; let s = '';
  for (let i = 0; i < b.length;) {
    const a = b[i++]!, n = a < 0x80 ? 0 : a < 0xe0 ? 1 : a < 0xf0 ? 2 : 3; let c = n === 0 ? a : a & (0x3f >> n);
    for (let j = 0; j < n; j++) c = c << 6 | b[i++]! & 63;
    s += String.fromCodePoint(c); if (s.length > 8192) { k.push(s); s = ''; }
  }
  return k.join('') + s;
}

const ABJAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function b64(b: Uint8Array): string {
  const k: string[] = []; let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = b[i]! << 16 | (b[i + 1] ?? 0) << 8 | (b[i + 2] ?? 0);
    s += ABJAD[n >> 18]! + ABJAD[n >> 12 & 63]! + (i + 1 < b.length ? ABJAD[n >> 6 & 63]! : '') + (i + 2 < b.length ? ABJAD[n & 63]! : '');
    if (s.length > 8192) { k.push(s); s = ''; }
  }
  return k.join('') + s;
}
export function dariB64(s: string): Uint8Array | null {
  if (!/^[\w-]*$/.test(s) || s.length % 4 === 1) return null;
  const o = new Uint8Array(Math.floor(s.length * 3 / 4)); let n = 0, bit = 0, j = 0;
  for (let i = 0; i < s.length; i++) { n = (n << 6 | ABJAD.indexOf(s[i]!)) & 0xffffff; bit += 6; if (bit >= 8) { bit -= 8; o[j++] = n >> bit & 255; } }
  return o;
}

export const rahsiaBaru = (): string => b64(nacl.randomBytes(32));
export const idBaru = (): string => b64(nacl.randomBytes(16));
export const rahsiaSah = (s: unknown): s is string => typeof s === 'string' && s.length === 43 && dariB64(s)?.length === 32;

export function kunci(rahsia: string, guna: Guna): Uint8Array {
  const r = dariB64(rahsia), g = utf8(`pixelme:${guna}:`);
  if (r?.length !== 32) throw new Error('rahsia tak sah');
  const x = new Uint8Array(g.length + 32); x.set(g); x.set(r, g.length); return nacl.hash(x).slice(0, 32);
}
export const token = (rahsia: string): string => b64(kunci(rahsia, 'token-telefon'));

export function tutup(isi: unknown, k: Uint8Array): string {
  const n = nacl.randomBytes(24), c = nacl.secretbox(utf8(JSON.stringify(isi)), n, k), o = new Uint8Array(24 + c.length);
  o.set(n); o.set(c, 24); return b64(o);
}
/** Null kalau kunci salah, atau walaupun satu bait diubah. */
export function buka(s: unknown, k: Uint8Array): unknown {
  const b = typeof s === 'string' ? dariB64(s) : null; if (!b || b.length < 40) return null;
  const p = nacl.secretbox.open(b.subarray(24), b.subarray(0, 24), k); if (!p) return null;
  try { return JSON.parse(dariUtf8(p)); } catch { return null; }
}
