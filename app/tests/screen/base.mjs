// Bantuan ujian skrin sebenar. App mesti dah jalan melalui scripts/run-dev.sh.
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bacaPng } from '../../scripts/png.mjs';
export const akar = join(import.meta.dirname, '../../..'), ALAT = join(akar, 'helper/bin/screen-tool.exe'), /** PIXELME_UJI=-b: folder data dan port sendiri, supaya boleh jalan serentak dengan `test:hook`. */ SET = process.env.PIXELME_UJI ?? '', PORT = SET ? 9343 : 9333, DATA = join(akar, `out/data-uji${SET}`);
/** PIXELME_EXE=laluan app yang dipasang: uji versi itu, bukan versi pembangunan. */
export const EXE = process.env.PIXELME_EXE ?? join(akar, 'app/node_modules/electron/dist/electron.exe'), HUJAH = process.env.PIXELME_EXE ? [] : ['.'];
/** Git Bash dicari melalui git: PowerShell biasa tiada `bash` dalam PATH. */
export const bash = (...a) => execFileSync(join(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../bin/bash.exe'), a, { cwd: join(akar, 'app'), stdio: 'ignore' });
export const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
export const alat = (...a) => execFileSync(ALAT, a.map(String), { encoding: 'utf8' }).trim();
export const log = () => readFileSync(join(DATA, 'log.txt'), 'utf8');
let gagal = 0;
/** Langkah tetikus. `sedia` dijalankan sebelum setiap cubaan. Diulang kalau user menggerakkan tetikus serentak. */
export async function tetikus(sedia, ...a) {
  for (let i = 0; i < 8; i++) {
    await sedia?.();
    try { return alat(...(typeof a[0] === 'function' ? a[0]() : a)); } catch (e) { if (e.status !== 3) throw e; console.log('  (tetikus diganggu, ulang)'); await jeda(1200); }
  }
  throw new Error('tetikus sentiasa diganggu');
}
export const semak = (nama, ok, info = '') => { if (!ok) gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${nama}${info !== '' ? `  (${info})` : ''}`); };
export const tamat = () => { console.log(gagal ? `${gagal} gagal` : 'Semua lulus'); process.exit(gagal ? 1 : 0); };
/** `bawah` ialah hwnd PixelMe yang paling bawah. Latar diletak betul-betul di belakangnya. */
export async function latar(warna, x, y, w, h, bawah, ms = 60000) {
  const c = spawn(ALAT, ['latar', warna, x, y, w, h, ms, bawah].map(String)), o = { klik: 0, tutup: () => c.kill() };
  await new Promise((r) => c.stdout.on('data', (d) => { for (const b of String(d).split('\n')) { if (b.startsWith('sedia')) r(); if (b.startsWith('klik')) o.klik++; } }));
  await jeda(150); return o;
}
/** Tingkap PixelMe pada skrin: {hwnd, x, y, w, h}. */
export const tetingkap = (proses = process.env.PIXELME_EXE ? 'PixelMe' : 'electron') => alat('senarai', proses).split('\n').filter(Boolean).map((b) => { const m = /^(\d+) .* (-?\d+),(-?\d+) (\d+)x(\d+)/.exec(b); return { hwnd: m[1], x: +m[2], y: +m[3], w: +m[4], h: +m[5] }; });
export async function halaman(nama) {
  const t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.url.endsWith(`${nama}.html`));
  if (!t) return null;
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const tunggu = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); tunggu.get(d.id)?.(d); };
  return async (js) => {
    const d = await new Promise((r) => { tunggu.set(++id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: js, awaitPromise: true, returnByValue: true } })); });
    if (d.result?.exceptionDetails) throw new Error(JSON.stringify(d.result.exceptionDetails));
    return d.result?.result?.value;
  };
}
/** Semua blok Z x Z dari penjuru (ox, oy) mesti satu warna. Pulangkan bilangan blok yang gagal dan blok bukan latar. */
export function blok(png, ox, oy, Z, w, h) {
  const p = typeof png === 'string' ? bacaPng(png) : png, px = (x, y) => p.data.readUInt32LE((y * p.w + x) * 4), latarPx = px(0, 0); let rosak = 0, isi = 0;
  for (let y = oy; y + Z <= oy + h; y += Z) for (let x = ox; x + Z <= ox + w; x += Z) {
    const a = px(x, y); let ok = true; for (let j = 0; j < Z && ok; j++) for (let i = 0; i < Z; i++) if (px(x + i, y + j) !== a) { ok = false; break; }
    if (!ok) rosak++; if (a !== latarPx) isi++;
  }
  return { rosak, isi };
}
