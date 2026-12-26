// Skrip widget PixelMe untuk app Scriptable. Tiada kata laluan di sini: kod sambungan disimpan dalam Keychain iPhone.
import nacl from 'tweetnacl';
import { semakKeTelefon, type KotakWidget, type MesejWidget, type SaizWidget } from '../phone/messages.ts';
import { buka, kunci, rahsiaSah, token, tutup, utf8 } from '../phone/crypto.ts';

interface Tindan { size: unknown; backgroundColor: unknown; layoutHorizontally(): void; addSpacer(n?: number): void; addStack(): Tindan; setAction(tajuk: string, o: { id: string }): void }
interface Widget extends Tindan { backgroundImage: unknown; url: string; refreshAfterDate: Date; setPadding(a: number, b: number, c: number, d: number): void; addImage(i: unknown): { imageSize: unknown }; addText(s: string): unknown }
declare const args: { queryParameters: Record<string, string | undefined>; widgetAction?: { id?: string } | null };
declare const config: { runsInWidget: boolean; runsInApp: boolean; widgetFamily: string | null };
declare const Keychain: { contains(k: string): boolean; get(k: string): string; set(k: string, v: string): void; remove(k: string): void };
declare const Script: { name(): string; setWidget(w: unknown): void; complete(): void };
declare const Pasteboard: { pasteString(): string | null; copyString(s: string): void };
declare const FileManager: { local(): { cacheDirectory(): string; joinPath(a: string, b: string): string; fileExists(p: string): boolean; write(p: string, d: unknown): void; readImage(p: string): unknown } };
declare const Data: { fromBase64String(s: string): unknown }; declare const Image: { fromData(d: unknown): unknown }; declare const UUID: { string(): string };
declare const Request: new (u: string) => { method: string; headers: Record<string, string>; body: string; timeoutInterval: number; loadString(): Promise<string>; response: { statusCode: number } };
declare const Alert: new () => { title: string; message: string; addAction(s: string): void; addCancelAction(s: string): void; presentAlert(): Promise<number> };
declare const WebView: new () => { loadURL(u: string): Promise<void>; present(penuh: boolean): Promise<void> };
declare const ListWidget: new () => Widget; declare const Color: new (h: string, a: number) => unknown; declare const Size: new (w: number, h: number) => unknown;

// Scriptable tiada WebCrypto. Setiap UUID iOS ada 122 bit rawak, jadi empat dicincang menjadi 32 bait.
nacl.setPRNG((x, n) => { for (let i = 0; i < n; i += 32) x.set(nacl.hash(utf8([0, 1, 2, 3].map(() => UUID.string()).join(''))).subarray(0, Math.min(32, n - i)), i); });

const NAMA = 'pixelme', SAIZ: Record<string, SaizWidget> = { small: 'kecil', medium: 'sederhana', large: 'besar', accessoryRectangular: 'kunci' };
interface Sambungan { rumah: string; kod: string }
const bacaKod = (rumah: unknown, kod: unknown): Sambungan | null => (typeof rumah === 'string' && /^https:\/\/[\w.-]+$/.test(rumah) && rahsiaSah(kod) ? { rumah, kod } : null);
function simpanan(): Sambungan | null { try { const j = JSON.parse(Keychain.get(NAMA)) as Partial<Sambungan>; return bacaKod(j.rumah, j.kod); } catch { return null; } }
async function beritahu(tajuk: string, isi: string, ya = 'OK', tak = ''): Promise<boolean> { const a = new Alert(); a.title = tajuk; a.message = isi; a.addAction(ya); if (tak) a.addCancelAction(tak); return (await a.presentAlert()) === 0; }

let s = Keychain.contains(NAMA) ? simpanan() : null;
if (config.runsInApp) {
  const q = args.queryParameters ?? {}, baru = bacaKod(q['rumah'], q['kod']) ?? (s ? null : dariPapan());
  if (baru && baru.kod !== s?.kod && (!s || await beritahu('Tukar sambungan PixelMe?', 'Widget akan guna sambungan yang baru.', 'Tukar', 'Batal'))) {
    s = baru; Keychain.set(NAMA, JSON.stringify(baru)); await beritahu('PixelMe disambung', 'Sekarang tambah widget Scriptable di Home Screen, dan pilih skrip ini.');
  } else if (!s) await beritahu('Belum disambung', 'Buka app PixelMe di Home Screen, dan tekan Sambung.');
  else if (!q['kod']) { const w = new WebView(); await w.loadURL(`${s.rumah}/#w${s.kod}`); await w.present(true); }
}
if (!config.runsInApp || !s) Script.setWidget(await widget(SAIZ[config.widgetFamily ?? ''] ?? 'sederhana'));
Script.complete();

function dariPapan(): Sambungan | null { const [r, k] = (Pasteboard.pasteString() ?? '').trim().split('/#'), x = bacaKod(r, k); if (x) Pasteboard.copyString(''); return x; }
async function minta(x: Sambungan, laluan: string, isi?: string): Promise<{ kod: number; ada: boolean; m: ReturnType<typeof semakKeTelefon> }> {
  const r = new Request(x.rumah + laluan); r.headers = { Authorization: `Bearer ${token(x.kod)}` }; r.timeoutInterval = 12; if (isi) { r.method = 'POST'; r.body = isi; }
  try { const j = JSON.parse(await r.loadString() || '{}') as { ada?: boolean; d?: string }; return { kod: r.response.statusCode, ada: j.ada === true, m: j.ada ? semakKeTelefon(buka(j.d, kunci(x.kod, 'ke-telefon'))) : null }; } catch { return { kod: 0, ada: false, m: null }; }
}

async function widget(k: SaizWidget): Promise<Widget> {
  const w = new ListWidget(); w.setPadding(0, 0, 0, 0); w.url = `scriptable:///run/${encodeURIComponent(Script.name())}`;
  if (!s) { w.addText('Buka app PixelMe dan tekan Sambung.'); return w; }
  const [buat, id] = (args.widgetAction?.id ?? '').split(':');
  if ((buat === 'allow' || buat === 'tak') && id) await minta(s, '/api/jawab', tutup({ v: 1, t: 'jawab', masa: Date.now(), id, buat, teks: '', pilih: [] }, kunci(s.kod, 'ke-laptop')));
  const h = await minta(s, `/api/widget?k=${k}`), fm = FileManager.local(), fail = fm.joinPath(fm.cacheDirectory(), `pixelme-${k}.png`);
  if (h.kod === 401) { w.addText('Sambungan PixelMe tamat. Sambung semula dari laptop.'); return w; }
  // Gambar lama yang diulang oleh sesiapa di tengah tak boleh dipapar sebagai baru.
  const m = h.m?.t === 'widget' && Math.abs(Date.now() - h.m.masa) < 600_000 ? h.m : null;
  if (m) fm.write(fail, Data.fromBase64String(m.putus));
  const gambar = m ? Image.fromData(Data.fromBase64String(m.png)) : fm.fileExists(fail) ? fm.readImage(fail) : null;
  // iOS tak menyegar sebelum masa ini, jadi masa yang jauh menjadikan widget lapuk. 5 minit ialah paling rapat yang iOS layan. 15 minit semasa rehat kekal dalam had 40 hingga 70 kali sehari.
  w.refreshAfterDate = new Date(Date.now() + (m?.kerja || !h.kod ? 5 : 15) * 60_000);
  if (!gambar) { w.addText('Laptop terputus.'); return w; }
  if (k === 'kunci') { w.addImage(gambar).imageSize = new Size(160, 72); return w; }
  w.backgroundImage = gambar; if (m) butang(w, m); return w;
}
/** Kawasan hampir lutsinar di atas butang yang dilukis dalam gambar. */
function butang(w: Widget, m: MesejWidget): void {
  let y = 0; const baris = new Map<number, KotakWidget[]>(); for (const b of m.kotak) baris.set(b.y, [...(baris.get(b.y) ?? []), b]);
  for (const [by, isi] of [...baris].sort((a, b) => a[0] - b[0])) {
    w.addSpacer(by - y); const r = w.addStack(); r.layoutHorizontally(); let x = 0;
    for (const b of isi.sort((a, c) => a.x - c.x)) {
      r.addSpacer(b.x - x); const t = r.addStack(); t.size = new Size(b.w, b.h); t.backgroundColor = new Color('#FFFFFF', 0.01);
      t.setAction(b.buat === 'allow' ? 'Allow' : b.buat === 'tak' ? 'Tak' : 'Kemas kini', { id: b.id ? `${b.buat}:${b.id}` : b.buat }); x = b.x + b.w;
    }
    r.addSpacer(); y = by + isi[0]!.h;
  }
  w.addSpacer();
}
