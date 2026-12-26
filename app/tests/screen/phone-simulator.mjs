// iPhone tiruan, PixelMe pembangunan dan rumah tempatan, dikongsi oleh phone.mjs dan phone-sessions.mjs. Kedua-duanya boleh jalan serentak kalau PIXELME_UJI berbeza.
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { akar, DATA, jeda, PORT } from './base.mjs';
import { APP, bash, bukaIphone, cdp, mulaSemua } from './phone-base.mjs';
export const BUKTI = join(akar, 'private/evidence'); mkdirSync(BUKTI, { recursive: true }); export const R = await mulaSemua(PORT === 9333 ? 8792 : 8794);
export const sim = (...n) => execFileSync(process.execPath, [join(APP, 'scripts/sim.mjs'), ...n, `--data=${DATA}`]);
export let iphone = null;
export async function buka(url, ...a) {
  if (iphone) { iphone.c.kill(); await jeda(400); }
  const c = bukaIphone(...a), o = { c, keluar: '' }; c.stdout.on('data', (d) => { o.keluar += d; }); iphone = o; Object.assign(o, await cdp(PORT + 1));
  await o.hantar('Emulation.setDeviceMetricsOverride', { width: 390, height: 797, deviceScaleFactor: 3, mobile: true }); await o.hantar('Page.navigate', { url }); return o; // 797: bar status iOS ada di atas halaman
}
process.on('exit', () => { iphone?.c.kill(); try { bash('scripts/stop-dev.sh'); } catch { /* dah berhenti */ } R.tutup(); });
export const teks = () => iphone.js("[...document.querySelectorAll('#papan span')].map(e=>e.textContent).join('|')"), butang = () => iphone.js("[...document.querySelectorAll('#papan button:not([data-id=widget]):not([data-id=sesi]):not([data-id=bahasa])')].map(e=>e.getAttribute('aria-label')).join('|')");
export const nampak = async (x, ms = 5000) => { for (let i = 0; i < ms / 50; i++) { if (typeof x === 'string' ? (await teks()).includes(x) : await x()) return true; await jeda(50); } console.log('  pada skrin:', await teks()); return false; };
export const tekan = async (l) => { if (l === 'Allow' || l === 'Benarkan') throw new Error('ujian tak boleh menekan Allow'); await jeda(720); if (!await iphone.js(`(()=>{const b=[...document.querySelectorAll('#papan button')].find(e=>e.getAttribute('aria-label')===${JSON.stringify(l)});b?.click();return !!b})()`)) throw new Error(`tiada butang ${l}: ${await butang()}`); };
export const taip = (s) => iphone.js(`(()=>{const m=document.getElementById('medan');m.value=${JSON.stringify(s)};m.dispatchEvent(new Event('input'));return !m.hidden})()`);
/** Semuanya pada satu skrin: halaman tak boleh ditatal, dan bar Belum selesai serta setiap butang ada di dalamnya. */
export const tak = []; export const muat = async (n) => { const r = await iphone.js("(()=>{const H=innerHeight,s=[...document.querySelectorAll('#papan span')].find(e=>e.textContent.startsWith('Belum selesai')),b=[...document.querySelectorAll('#papan button,#medan:not([hidden]),#arahan:not([hidden])')].map(e=>e.getBoundingClientRect());const S=document.getElementById('skrin');return {t:Math.max(document.documentElement.scrollHeight-H,S.scrollHeight-S.clientHeight),s:s?H-s.getBoundingClientRect().bottom:1,b:Math.min(...b.map(r=>H-r.bottom),99),k:Math.min(...b.map(r=>r.height),99)}})()"); if (r.t > 0 || r.s < 0 || r.b < 0) tak.push(`${n} ${JSON.stringify(r)}`); };
export const gambar = async (n) => { await jeda(250); await muat(n); await iphone.gambar(join(BUKTI, `${n.startsWith('fasa') ? n : `fasa12-${n}`}.png`)); };
export const helper = (sumber, o) => { const c = spawn(join(akar, 'helper/bin/pixelme-helper.exe'), ['--jawab', sumber], { env: { ...process.env, PIXELME_DATA: DATA } }); let k = '', r = ''; c.stdout.on('data', (d) => { k += d; }); c.stderr.on('data', (d) => { r += d; }); c.stdin.end(JSON.stringify({ session_id: 'uji-telefon', cwd: 'C:\\kerja\\portfolio', ...o })); return new Promise((ok) => c.on('close', (kod) => ok({ kod, k, r }))); };
export const minta = (tool_name, tool_input) => ({ hook_event_name: 'PermissionRequest', tool_name, tool_input });
/** Tutup semua sesi tiruan supaya langkah seterusnya bermula kosong. */
export const peristiwa = async (app, jenis, o = {}) => { const { port, token } = JSON.parse(readFileSync(join(DATA, 'runtime.json'), 'utf8')); await fetch(`http://127.0.0.1:${port}/peristiwa`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PixelMe-Token': token }, body: JSON.stringify({ v: 1, app, permukaan: 'terminal', sesi: 'uji-telefon', projek: 'portfolio', jenis, masa: Date.now(), ...o }) }); };
export const bersih = async () => { sim('bersih'); for (const app of ['claude-code', 'codex']) await peristiwa(app, 'tutup'); await nampak(async () => (await butang()) === '' && (await teks()).includes('Belum selesai (0)')); };
