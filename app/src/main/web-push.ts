// Web Push terus ke Apple: RFC 8291 (aes128gcm) dan VAPID RFC 8292. Isi disulitkan, jadi Apple hanya nampak masa dan saiz.
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';
import type { Langganan } from '../phone/messages.ts';

export interface KunciVapid { awam: string; sulit: string }
const u = (b: Uint8Array) => Buffer.from(b).toString('base64url'), d = (s: string) => Buffer.from(s, 'base64url');

export function vapidBaru(): KunciVapid { const e = createECDH('prime256v1'); e.generateKeys(); return { awam: u(e.getPublicKey()), sulit: d32(e.getPrivateKey()) }; }
/** Node membuang sifar di depan kunci sulit. */
const d32 = (b: Buffer) => u(Buffer.concat([Buffer.alloc(32 - b.length), b]));

/** `uji` hanya untuk vektor RFC 8291: kunci pengirim dan garam yang tetap. */
export function sulitkan(isi: Buffer, l: Langganan, uji?: { sulit: string; garam: string }): Buffer {
  const e = createECDH('prime256v1'); if (uji) e.setPrivateKey(d(uji.sulit)); else e.generateKeys();
  const penerima = d(l.p256dh), awam = e.getPublicKey(), garam = uji ? d(uji.garam) : randomBytes(16);
  const kongsi = e.computeSecret(penerima); // membaling ralat kalau titik itu tiada pada lengkung
  const hkdf = (ikm: Uint8Array, salt: Uint8Array, info: Uint8Array | string, n: number) => Buffer.from(hkdfSync('sha256', ikm, salt, info, n));
  const ikm = hkdf(kongsi, d(l.auth), Buffer.concat([Buffer.from('WebPush: info\0'), penerima, awam]), 32);
  const c = createCipheriv('aes-128-gcm', hkdf(ikm, garam, 'Content-Encoding: aes128gcm\0', 16), hkdf(ikm, garam, 'Content-Encoding: nonce\0', 12));
  const rekod = Buffer.concat([c.update(Buffer.concat([isi, Buffer.from([2])])), c.final(), c.getAuthTag()]), kepala = Buffer.alloc(5);
  kepala.writeUInt32BE(4096); kepala[4] = awam.length;
  return Buffer.concat([garam, kepala, awam, rekod]);
}

export function vapid(endpoint: string, k: KunciVapid, sub: string, kini: number): string {
  const b = d(k.awam), kunci = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: u(b.subarray(1, 33)), y: u(b.subarray(33)), d: k.sulit } });
  const j = (o: object) => u(Buffer.from(JSON.stringify(o))), t = `${j({ typ: 'JWT', alg: 'ES256' })}.${j({ aud: new URL(endpoint).origin, exp: Math.floor(kini / 1000) + 12 * 3600, sub })}`;
  return `vapid t=${t}.${u(sign('sha256', Buffer.from(t), { key: kunci, dsaEncoding: 'ieee-p1363' }))}, k=${k.awam}`;
}

/** Hanya pelayan push Apple. Alamat ini datang dari telefon, jadi jangan percaya begitu sahaja. */
export function langgananSah(l: Langganan): boolean {
  let a: URL; try { a = new URL(l.endpoint); } catch { return false; }
  return a.protocol === 'https:' && a.hostname.endsWith('.push.apple.com') && !a.port && !a.username && d(l.p256dh).length === 65 && d(l.auth).length === 16;
}

export interface Notis { tajuk: string; isi: string; pautan: string; lencana: number; ttl: number }
export interface OpsyenTolak { vapid: KunciVapid; sub: string; ambil?: typeof fetch; jeda?: (ms: number) => Promise<void> }
/** `mati`: langganan dibuang oleh Apple. `putus`: pelayan Apple tak dapat dicapai. */
export type HasilTolak = 'ok' | 'mati' | 'putus' | 'gagal';
// Tiada `Topic`: ia menggantikan notifikasi lama sesi itu, dan gantian mungkin tak berbunyi kalau yang lama masih di Notification Center.
export async function tolak(l: Langganan, n: Notis, o: OpsyenTolak): Promise<HasilTolak> {
  if (!langgananSah(l)) return 'mati';
  const jeda = o.jeda ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const isi = Buffer.from(JSON.stringify({ web_push: 8030, notification: { title: n.tajuk, body: n.isi, navigate: n.pautan, lang: 'ms', app_badge: String(n.lencana) }, app_badge: String(n.lencana) }));
  if (isi.length > 3072) return 'gagal';
  let putus = false;
  for (let i = 0; i < 4; i++) {
    if (i) await jeda(1000 * 4 ** (i - 1));
    try {
      const r = await (o.ambil ?? fetch)(l.endpoint, {
        method: 'POST', body: new Uint8Array(sulitkan(isi, l)), signal: AbortSignal.timeout(10_000), redirect: 'error',
        headers: { Authorization: vapid(l.endpoint, o.vapid, o.sub, Date.now()), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(n.ttl), Urgency: 'high' },
      });
      putus = false; if (r.ok) return 'ok';
      if (r.status === 404 || r.status === 410) return 'mati';
      if (r.status !== 429 && r.status < 500) return 'gagal';
    } catch { putus = true; }
  }
  return putus ? 'putus' : 'gagal';
}
