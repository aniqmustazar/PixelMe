// Ukur kelajuan app telefon dan widget di laptop: node tests/screen/speed.mjs. Rangkaian dan CPU diperlahankan supaya lebih dekat dengan telefon. Tiada sesi AI.
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { akar, jeda, semak, tamat } from './base.mjs';
import { pautanQr } from './phone-base.mjs';
import { jalankan } from './scriptable.mjs';
import { bersih, buka, iphone, nampak, peristiwa, R, sim, tekan } from './phone-simulator.mjs';

const tengah = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], bulat = (n) => Math.round(n * 10) / 10;
await buka(await pautanQr(join(akar, 'out/laju-qr.png'))); await nampak('Disambung', 8000); await nampak('Pasang widget'); await tekan('Tutup: Pasang widget');

// ---------- Buka app ----------
const RTT = 80; await iphone.hantar('Network.enable'); await iphone.hantar('Page.enable'); await iphone.hantar('Network.emulateNetworkConditions', { offline: false, latency: RTT, downloadThroughput: 1.25e6, uploadThroughput: 6e5 });
await iphone.hantar('Page.addScriptToEvaluateOnNewDocument', { source: "addEventListener('DOMContentLoaded',()=>{const t=window.__t={};const f=()=>{const s=document.querySelector('#papan')?.textContent??'';if(s&&!t.lukis)t.lukis=performance.now();if(s.includes('Disambung'))t.sambung=performance.now();else requestAnimationFrame(f)};f()})" });
const mulaApp = async () => { await iphone.hantar('Page.navigate', { url: 'about:blank' }); await jeda(300); await iphone.hantar('Page.navigate', { url: `${R.alamat}/` }); for (let i = 0; i < 200; i++) { const t = await iphone.js('window.__t?.sambung ? window.__t : null'); if (t) { await jeda(300); return t; } await jeda(50); } throw new Error('app tak menyambung'); };
await mulaApp(); await jeda(1500); const buka5 = []; for (let i = 0; i < 5; i++) buka5.push(await mulaApp());
const lukisMs = tengah(buka5.map((t) => t.lukis)), sambungMs = tengah(buka5.map((t) => t.sambung));
console.log(`UKUR  buka app, rangkaian ${RTT} ms: nampak ${bulat(lukisMs)} ms, disambung ${bulat(sambungMs)} ms`);

// ---------- Kelancaran ----------
await iphone.hantar('Performance.enable'); await iphone.hantar('Emulation.setCPUThrottlingRate', { rate: 4 });
const metrik = async () => Object.fromEntries((await iphone.hantar('Performance.getMetrics')).result.metrics.map((m) => [m.name, m.value]));
const lancar = async (nama) => { await jeda(1000); const a = await metrik(); await jeda(5000); const b = await metrik(), d = (k) => (b[k] - a[k]) * 1000 / 5; const h = { kerja: d('TaskDuration'), skrip: d('ScriptDuration'), susun: d('LayoutDuration') + d('RecalcStyleDuration'), kali: (b.LayoutCount - a.LayoutCount) / 5 }; console.log(`UKUR  ${nama}, CPU 4x perlahan: ${bulat(h.kerja)} ms kerja sesaat (skrip ${bulat(h.skrip)}, susun atur ${bulat(h.susun)}, ${bulat(h.kali)} susun atur sesaat)`); return h; };
const relaks = await lancar('relaks'); sim('kerja'); await nampak('Sedang buat'); const kerja = await lancar('sedang buat'); await bersih();
await peristiwa('codex', 'prompt', { tajuk: 'Uji' }); await peristiwa('codex', 'siap', { teks: 'Dah siap. '.repeat(12) }); await nampak('Siap!'); const siap = await lancar('siap'); await tekan('Tutup: Siap!'); await peristiwa('codex', 'tutup'); await bersih();
await iphone.hantar('Emulation.setCPUThrottlingRate', { rate: 1 });

// ---------- Widget ----------
const kekal = await iphone.js('JSON.parse(localStorage.pixelme)'), keychain = { pixelme: JSON.stringify({ rumah: 'https://rumah.uji', kod: kekal.rahsia }) }, skrip = readFileSync(join(akar, 'worker/public/pixelme.txt'), 'utf8'), cache = join(akar, 'out/cache-laju');
const W = async (family) => { const t = Date.now(), w = await jalankan(skrip, { alamat: R.alamat, cache, keychain, family }); return { ms: Date.now() - t, w, minit: (w.widget.refreshAfterDate - Date.now()) / 60_000 }; };
const berat = async (k) => { const { token } = await import('../../src/phone/crypto.ts'); return (await (await fetch(`${R.alamat}/api/widget?k=${k}`, { headers: { Authorization: `Bearer ${token(kekal.rahsia)}` } })).text()).length / 1024; };
rmSync(cache, { recursive: true, force: true }); sim('kerja'); await jeda(300); const sejuk = await W('medium'), panas = await W('medium'), besar = await W('large'); await bersih(); const rehat = await W('medium');
const saiz = {}; for (const k of ['kecil', 'sederhana', 'besar', 'kunci']) saiz[k] = Math.round(await berat(k));
console.log(`UKUR  widget sederhana: sejuk ${sejuk.ms} ms, panas ${panas.ms} ms. besar panas ${besar.ms} ms. KB sebalasan: ${JSON.stringify(saiz)}`);
console.log(`UKUR  widget minta disegar semula: bekerja ${bulat(sejuk.minit)} minit, rehat ${bulat(rehat.minit)} minit`);

semak('ukuran siap', true); tamat();
