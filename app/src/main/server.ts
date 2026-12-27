import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { APP, JENIS, PERMUKAAN, type Peristiwa } from '../types.ts';
import { semakPermintaan, type Keluaran, type Permintaan } from './pending-requests.ts';

const HAD = 64 * 1024, HAD_TUNGGU = 8 * 1024 * 1024, PORT_MULA = 47813, PORT_AKHIR = 47822;
const teks = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : undefined);
const dalam = <T extends string>(v: unknown, s: readonly T[]): v is T => s.includes(v as T);

/** Hanya dua laman ini, tanpa query dan hash. */
function pautanSah(v: unknown): string | undefined {
  if (typeof v !== 'string' || v.length > 300 || !URL.canParse(v)) return undefined;
  const u = new URL(v); return u.origin === 'https://claude.ai' || u.origin === 'https://chatgpt.com' ? u.origin + u.pathname : undefined;
}

/** Terima hanya medan yang dikenali. Pulangkan null kalau bentuknya salah. */
export function semakPeristiwa(j: unknown, kini: number): Peristiwa | null {
  if (!j || typeof j !== 'object') return null;
  const o = j as Record<string, unknown>;
  if (o['v'] !== 1 || !dalam(o['app'], APP) || !dalam(o['permukaan'], PERMUKAAN) || !dalam(o['jenis'], JENIS) || typeof o['sesi'] !== 'string' || !o['sesi']) return null;
  const p: Peristiwa = { v: 1, app: o['app'], permukaan: o['permukaan'], jenis: o['jenis'], sesi: o['sesi'].slice(0, 200), masa: Number.isFinite(o['masa']) ? Math.min(o['masa'] as number, kini) : kini };
  const tajuk = teks(o['tajuk'], 60), isi = teks(o['teks'], 160), projek = teks(o['projek'], 100), kunci = teks(o['kunci'], 200);
  if (tajuk) p.tajuk = tajuk;
  if (isi) p.teks = isi;
  if (projek) p.projek = projek;
  if (kunci) p.kunci = kunci;
  if (Number.isInteger(o['pid']) && (o['pid'] as number) > 0) p.pid = o['pid'] as number;
  const pautan = pautanSah(o['pautan']);
  if (pautan) p.pautan = pautan;
  if (o['agen'] === true) p.agen = true;
  if (o['teka'] === true) p.teka = true;
  if (o['sambung'] === true) p.sambung = true;
  if (o['tab'] === true) p.tab = true;
  if (Array.isArray(o['latar'])) p.latar = o['latar'].slice(0, 50).flatMap((x) => teks(x, 160) ?? []);
  return p;
}

export interface OpsyenPelayan { token: string; asalExtension: string; pada: (p: Peristiwa) => void; port?: number;
  /** Hook jawapan: tahan sambungan sampai `jawab` dipanggil. Pulangkan fungsi untuk dibuang kalau helper putus. */
  tunggu?: (p: Permintaan, jawab: (k: Keluaran) => void) => () => void }
export function mulaPelayan({ token, asalExtension, pada, tunggu, port = PORT_MULA }: OpsyenPelayan): Promise<{ port: number; pelayan: Server }> {
  let portSebenar = port;
  const jawab = (r: ServerResponse, kod: number) => { r.writeHead(kod, { 'X-PixelMe': '1', 'Content-Length': 0, Connection: 'close' }); r.end(); };
  const pelayan = createServer((q: IncomingMessage, r) => {
    const asal = q.headers.origin;
    const boleh = q.method === 'POST' && q.headers.host === `127.0.0.1:${portSebenar}`
      && (asal === undefined ? q.headers['x-pixelme-token'] === token : asal === asalExtension);
    if (!boleh) return jawab(r, 403);
    if (q.url === '/hai') return jawab(r, 204);
    const tahan = q.url === '/tunggu', had = tahan ? HAD_TUNGGU : HAD;
    if (tahan ? asal !== undefined || !tunggu : q.url !== '/peristiwa') return jawab(r, 404);
    if (!/^application\/json\b/.test(q.headers['content-type'] ?? '')) return jawab(r, 415);
    const b: Buffer[] = []; let n = 0;
    q.on('data', (d: Buffer) => { n += d.length; if (n <= had) b.push(d); else if (!r.headersSent) { jawab(r, 413); } });
    q.on('end', () => {
      if (r.headersSent) return;
      let j: unknown;
      try { j = JSON.parse(Buffer.concat(b).toString('utf8')); } catch { /* bukan JSON */ }
      if (tahan) {
        const m = semakPermintaan(j, Date.now()); let siap = false;
        if (!m) return jawab(r, 400);
        const putus = tunggu!(m, (k) => {
          if (siap || r.destroyed) return;
          siap = true; const isi = Buffer.from(k.badan, 'utf8');
          r.writeHead(k.kod, { 'X-PixelMe': '1', 'Content-Length': isi.length, Connection: 'close' }); r.end(isi);
        });
        r.on('close', () => { if (!siap) { siap = true; putus(); } });
        return;
      }
      const p = semakPeristiwa(j, Date.now());
      if (!p) return jawab(r, 400);
      jawab(r, 204); pada(p);
    });
  });
  pelayan.requestTimeout = 5000; pelayan.headersTimeout = 5000;
  return new Promise((ok, gagal) => {
    pelayan.on('error', (e: NodeJS.ErrnoException) => {
      if ((e.code === 'EADDRINUSE' || e.code === 'EACCES') && portSebenar < PORT_AKHIR) pelayan.listen(++portSebenar, '127.0.0.1'); else gagal(e);
    });
    pelayan.listen(portSebenar, '127.0.0.1', () => ok({ port: portSebenar, pelayan }));
  });
}
