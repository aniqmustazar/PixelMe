// Dikongsi oleh phone.mjs (automatik) dan scripts/test-hook.mjs (user menekan sendiri).
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bacaPng } from '../../scripts/png.mjs';
import { mulaTempatan } from '../../../worker/local.mjs';
import { akar, bash, DATA, halaman, jeda, PORT, SET } from './base.mjs';
import { bacaQr } from './qr.mjs';
export const APP = join(akar, 'app'), E = join(APP, 'node_modules/electron/dist/electron.exe'), TEL = join(akar, `out/data-telefon${SET}`);
export { bash };

/** Rumah tempatan dan PixelMe pembangunan yang belum disambung. */
export async function mulaSemua(port) {
  bash('scripts/stop-dev.sh'); rmSync(TEL, { recursive: true, force: true }); rmSync(join(DATA, 'telefon.json'), { force: true }); const R = await mulaTempatan(port); mkdirSync(DATA, { recursive: true });
  writeFileSync(join(DATA, 'rumah.json'), JSON.stringify({ alamat: R.alamat, rahsia: R.rahsia })); bash('scripts/run-dev.sh', '--abai-hadir'); await jeda(500); return R;
}
export async function cdp(port, padan = () => true) {
  let t; for (let i = 0; i < 60 && !t; i++) { await jeda(150); t = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((x) => x.find((y) => y.type === 'page' && padan(y.url)), () => null); } if (!t) throw new Error(`tiada halaman pada ${port}`);
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const tunggu = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); tunggu.get(d.id)?.(d); };
  const hantar = (method, params) => new Promise((r, x) => { const j = setTimeout(() => x(new Error(`${method} tak dijawab`)), 4000); tunggu.set(++id, (d) => { clearTimeout(j); r(d); }); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (x) => { const d = await hantar('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (d.result?.exceptionDetails) throw new Error(JSON.stringify(d.result.exceptionDetails).slice(0, 400)); return d.result?.result?.value; };
  return { js, hantar, gambar: async (f) => writeFileSync(f, Buffer.from((await hantar('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')), tutup: () => ws.close() };
}
/** Panel tertutup sendiri bila tetingkap lain dapat fokus, dan panel yang tersorok tak boleh ditangkap. */
export async function gambarPanel(f) { const a = await halaman('avatar'); for (let i = 0; i < 6; i++) { await a("pixelme.hantar('panel:aksi',{jenis:'telefon'});1"); await jeda(700); const p = await cdp(PORT, (u) => u.endsWith('panel.html')); try { await p.gambar(f); return; } catch { console.log('  (panel tertutup, ulang)'); } finally { p.tutup(); } } throw new Error('panel sentiasa tertutup'); }
/** Buka panel QR dan baca pautan daripada piksel yang dilukis. */
export async function pautanQr(f) {
  await gambarPanel(f); const g = bacaPng(f), gelap = (x, y) => { const i = (y * g.w + x) * 4; return g.data[i] + g.data[i + 1] + g.data[i + 2] < 240; }, Z = Math.round(2.1 * await (await halaman('avatar'))('devicePixelRatio'));
  const n = [33, 37, 41, 45].find((m) => { const x0 = (126 - m * 2) / 2 * Z + Z, y0 = 24 * Z; return [0, 6, m - 7, m - 1].every((k) => gelap(x0 + k * 2 * Z, y0)) && !gelap(x0 - 2 * Z, y0); }); if (!n) throw new Error('QR tak dijumpai pada panel');
  return bacaQr(Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => gelap((126 - n * 2) / 2 * Z + Z + x * 2 * Z, 24 * Z + y * 2 * Z))));
}
export const bukaIphone = (...a) => spawn(E, ['scripts/phone-main.cjs', `--remote-debugging-port=${PORT + 1}`, ...a, `--data=${TEL}`], { cwd: APP, stdio: ['ignore', 'pipe', 'pipe'] });
