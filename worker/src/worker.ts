// "Rumah": menyambung laptop dan telefon user yang sama. Semua isi dah disulitkan sebelum sampai ke sini.
// Yang disimpan hanya hash token telefon dan masa laptop terakhir disambung.
import { DurableObject } from 'cloudflare:workers';

interface Env { RUMAH: DurableObjectNamespace<Rumah>; ASSETS: Fetcher; RAHSIA_LAPTOP?: string }
const HAD_MESEJ = 1_048_576, HAD_JAWAPAN = 16_384, SENYAP = 75_000, TUNGGU = 5000, HAD_TELEFON = 8;
const SAIZ = ['kecil', 'sederhana', 'besar', 'kunci'];

const balas = (status: number, isi?: object) => new Response(isi ? JSON.stringify(isi) : null, { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' } });
const cincang = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
/** Kedua-duanya SHA-256, jadi panjangnya sentiasa sama. */
const sama = (a: Uint8Array, b: Uint8Array) => crypto.subtle.timingSafeEqual(a, b);

export default {
  async fetch(q: Request, env: Env): Promise<Response> {
    const u = new URL(q.url), asal = q.headers.get('Origin');
    if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(q);
    if (asal !== null && asal !== u.origin) return balas(403);
    return env.RUMAH.get(env.RUMAH.idFromName('rumah')).fetch(q);
  },
};

export class Rumah extends DurableObject<Env> {
  private tunggu = new Map<number, (d: string | null) => void>();
  private no = 0;
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }

  override async fetch(q: Request): Promise<Response> {
    const u = new URL(q.url);
    if (u.pathname === '/api/ws') return this.sambung(q);
    const token = /^Bearer ([\w-]{43})$/.exec(q.headers.get('Authorization') ?? '')?.[1];
    if (!token || !(await this.telefonSah(token))) return balas(401);
    if (u.pathname === '/api/widget' && q.method === 'GET') {
      const k = u.searchParams.get('k') ?? '';
      return SAIZ.includes(k) ? this.tanya({ t: 'widget', k }) : balas(400);
    }
    if (u.pathname === '/api/jawab' && q.method === 'POST') {
      if (Number(q.headers.get('Content-Length') ?? HAD_JAWAPAN + 1) > HAD_JAWAPAN) return balas(413);
      const d = await q.text();
      return /^[\w-]+$/.test(d) && d.length <= HAD_JAWAPAN ? this.tanya({ t: 'jawab', d }) : balas(400);
    }
    return balas(404);
  }

  private async sambung(q: Request): Promise<Response> {
    if (q.headers.get('Upgrade') !== 'websocket') return balas(426);
    // Header dan bukan URL, supaya token tak masuk log sesiapa.
    const [, siapa, token] = /(?:^|,)\s*(laptop|telefon)\.([\w-]{43})\s*(?:,|$)/.exec(q.headers.get('Sec-WebSocket-Protocol') ?? '') ?? [];
    const laptop = siapa === 'laptop', rahsia = this.env.RAHSIA_LAPTOP;
    const sah = !!token && (laptop ? !!rahsia && sama(await cincang(token), await cincang(rahsia)) : await this.telefonSah(token));
    const { 0: klien, 1: kita } = new WebSocketPair(), kepala = { 'Sec-WebSocket-Protocol': 'pixelme' };
    if (!sah) { kita.accept(); kita.close(4401, 'token'); return new Response(null, { status: 101, webSocket: klien, headers: kepala }); }
    if (laptop) for (const w of this.ctx.getWebSockets('laptop')) tutup(w, 4000, 'diganti');
    else for (const w of this.ctx.getWebSockets('telefon').slice(0, 1 - HAD_TELEFON)) tutup(w, 4000, 'terlalu banyak');
    this.ctx.acceptWebSocket(kita, [siapa!]);
    kita.serializeAttachment({ mula: Date.now(), hash: laptop ? '' : hex(await cincang(token!)) });
    if (laptop) { await this.ctx.storage.put('akhir', Date.now()); this.siar({ t: 'laptop', ada: true }); }
    else kita.send(JSON.stringify({ t: 'laptop', ada: !!this.laptop(), sejak: await this.sejak() }));
    this.kiraTelefon();
    return new Response(null, { status: 101, webSocket: klien, headers: kepala });
  }

  override async webSocketMessage(w: WebSocket, m: string | ArrayBuffer): Promise<void> {
    if (typeof m !== 'string' || m.length > HAD_MESEJ) return tutup(w, 1009, 'besar');
    let j: Record<string, unknown>; try { j = JSON.parse(m) as Record<string, unknown>; } catch { return; }
    if (!j || typeof j !== 'object') return;
    const d = typeof j['d'] === 'string' && /^[\w-]+$/.test(j['d']) ? j['d'] : null;
    if (this.ctx.getTags(w).includes('telefon')) {
      if (j['t'] !== 'sulit' || !d || d.length > HAD_JAWAPAN) return;
      const l = this.laptop(); if (l) l.send(JSON.stringify({ t: 'sulit', d })); else w.send(JSON.stringify({ t: 'laptop', ada: false, sejak: await this.sejak() }));
      return;
    }
    if (j['t'] === 'sulit' && d) this.siar({ t: 'sulit', d });
    else if (j['t'] === 'balas') { const f = this.tunggu.get(j['no'] as number); this.tunggu.delete(j['no'] as number); f?.(d); }
    else if (j['t'] === 'token' && Array.isArray(j['hash'])) {
      const hash = j['hash'].filter((h): h is string => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h)).slice(0, 4);
      await this.ctx.storage.put('token', hash);
      for (const t of this.ctx.getWebSockets('telefon')) if (!hash.includes((t.deserializeAttachment() as { hash: string }).hash)) tutup(t, 4401, 'token');
      w.send(JSON.stringify({ t: 'token_ok', n: hash.length })); this.kiraTelefon();
    }
  }
  override async webSocketClose(w: WebSocket, kod: number): Promise<void> {
    tutup(w, kod === 1005 || kod === 1006 || kod === 1015 ? 1000 : kod, '');
    if (!this.ctx.getTags(w).includes('laptop')) return this.kiraTelefon(w);
    if (this.laptop(w)) return; // dah diganti sambungan baru
    const kini = Date.now(); await this.ctx.storage.put('akhir', kini); this.siar({ t: 'laptop', ada: false, sejak: kini });
  }
  override async webSocketError(w: WebSocket): Promise<void> { await this.webSocketClose(w, 1006); }

  private async telefonSah(token: string): Promise<boolean> {
    const h = await cincang(token), senarai = (await this.ctx.storage.get<string[]>('token')) ?? []; let ok = false;
    for (const s of senarai) if (sama(h, Uint8Array.from(s.match(/../g)!, (x) => parseInt(x, 16)))) ok = true;
    return ok;
  }
  /** Laptop yang mati mengejut tak menutup soketnya, jadi semak ping terakhir. */
  private laptop(kecuali?: WebSocket): WebSocket | null {
    for (const w of this.ctx.getWebSockets('laptop')) {
      if (w === kecuali || w.readyState !== 1) continue;
      const akhir = Math.max(this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() ?? 0, (w.deserializeAttachment() as { mula: number }).mula);
      if (Date.now() - akhir < SENYAP) return w;
      tutup(w, 4002, 'senyap');
    }
    return null;
  }
  private async sejak(): Promise<number> { return (await this.ctx.storage.get<number>('akhir')) ?? 0; }
  private siar(o: object): void { const s = JSON.stringify(o); for (const w of this.ctx.getWebSockets('telefon')) try { w.send(s); } catch { /* sedang ditutup */ } }
  private kiraTelefon(kecuali?: WebSocket): void { const n = this.ctx.getWebSockets('telefon').filter((w) => w !== kecuali && w.readyState === 1).length; try { this.laptop()?.send(JSON.stringify({ t: 'telefon', n })); } catch { /* sedang ditutup */ } }

  /** Tanya laptop dan tunggu jawapannya. Tak pernah disimpan untuk kemudian: arahan lama boleh jalan pada masa yang salah. */
  private async tanya(o: object): Promise<Response> {
    const l = this.laptop(), tiada = async () => balas('d' in o ? 503 : 200, { ada: false, sejak: await this.sejak() });
    if (!l) return tiada();
    const no = ++this.no, d = await new Promise<string | null>((ok) => {
      const jam = setTimeout(() => { this.tunggu.delete(no); ok(null); }, TUNGGU);
      this.tunggu.set(no, (x) => { clearTimeout(jam); ok(x); }); l.send(JSON.stringify({ ...o, no }));
    });
    return d ? balas(200, { ada: true, d }) : tiada();
  }
}
function tutup(w: WebSocket, kod: number, sebab: string): void { try { w.close(kod, sebab); } catch { /* dah ditutup */ } }
