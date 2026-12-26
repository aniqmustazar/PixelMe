// App yang disimpan dalam telefon: terbuka tanpa internet, bertukar sendiri kepada versi baru, dan tak menyimpan rahsia. node tests/screen/app-version.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { extname, join } from 'node:path';
import { akar, jeda, semak, tamat } from './base.mjs';
import { APP, cdp, E } from './phone-base.mjs';

const awam = join(akar, 'worker/public'), data = join(akar, 'out/data-versi'), PORT = 9361, RAHSIA = 'R'.repeat(42) + 'A', jenis = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.txt': 'text/plain' };
const fail = Object.fromEntries(readdirSync(awam).map((f) => [f === 'index.html' ? '/' : `/${f}`, readFileSync(join(awam, f))])), lama = /open\("([0-9a-f]{16})"\)/.exec(fail['/sw.js'])[1]; let versi = 1, hidup = true, minta = [];
const kepala = Object.fromEntries(readFileSync(join(awam, '_headers'), 'utf8').split('\n').filter((b) => /^ {2}\S/.test(b)).map((b) => b.trim().split(/:\s(.*)/).slice(0, 2)));
const pelayan = createServer((q, r) => {
  const l = decodeURIComponent(new URL(q.url, 'http://x').pathname); minta.push(l); if (!hidup) return q.socket.destroy();
  if (!fail[l]) return r.writeHead(404).end();
  const isi = l === '/app.js' ? `window.versi=${versi};${fail[l]}` : l === '/sw.js' && versi > 1 ? String(fail[l]).replaceAll(lama, `${versi}`.repeat(16)) : fail[l]; r.writeHead(200, { ...kepala, 'Content-Type': jenis[extname(l) || '.html'] ?? 'application/octet-stream' }).end(isi);
});
await new Promise((r) => pelayan.listen(0, '127.0.0.1', r)); const alamat = `http://127.0.0.1:${pelayan.address().port}`;
rmSync(data, { recursive: true, force: true }); const c = spawn(E, ['scripts/phone-main.cjs', `--remote-debugging-port=${PORT}`, `--data=${data}`], { cwd: APP, stdio: 'ignore' }); process.on('exit', () => c.kill());
const t = await cdp(PORT), buka = async (l) => { await t.hantar('Page.navigate', { url: 'about:blank' }); await jeda(200); minta = []; await t.hantar('Page.navigate', { url: alamat + l }); }, tunggu = async (x, ms = 6000) => { for (let i = 0; i < ms / 50; i++) { try { if (await t.js(x)) return true; } catch { /* halaman sedang dimuat semula */ } await jeda(50); } return false; };

await buka(`/?i=kad-rahsia#${RAHSIA}`); semak('kali pertama: app terbuka dan disimpan', await tunggu(`(async()=>window.versi===1&&!!navigator.serviceWorker.controller&&(await caches.keys()).length===1)()`));
const isi = await t.js('(async()=>{const c=await caches.open((await caches.keys())[0]);return (await c.keys()).map(q=>q.url)})()'); semak('simpanan: hanya fail app, tiada rahsia, tiada id kad', isi.length === Object.keys(fail).length - 3 && !isi.some((u) => /[?#]|RRR|rahsia|\/api\//.test(u)), `${isi.length} fail`);
semak('kepala keselamatan kekal pada halaman yang disimpan', await t.js("(async()=>/default-src 'none'/.test((await caches.match('/')).headers.get('content-security-policy')))()"));
hidup = false; await buka(`/#${RAHSIA}`); semak('tanpa internet: app masih terbuka', await tunggu("window.versi===1&&document.querySelectorAll('#papan span').length>0")); hidup = true;
await buka(`/#${RAHSIA}`); await tunggu('window.versi===1'); await jeda(500); semak('kali kedua: tiada fail dimuat turun, hanya semakan versi', !minta.some((l) => l !== '/sw.js' && l !== '/api/ws'), minta.join(' '));
versi = 2; await buka(`/#${RAHSIA}`); semak('selepas deploy: bertukar sendiri kepada versi baru', await tunggu('window.versi===2')); semak('simpanan lama dibuang, dan rahsia pada ikon kekal', await tunggu("(async()=>(await caches.keys()).join()==='2222222222222222')()") && await t.js('location.hash.length') === 44);
await jeda(300); await t.js('window.tanda=1'); await jeda(1500); semak('tiada gelung muat semula', await t.js('window.tanda') === 1);
versi = 3; await t.js("(()=>{const m=document.getElementById('medan');m.hidden=false;m.disabled=false;m.focus();m.value='sedang menaip';m.dispatchEvent(new Event('input'));return 1})()"); await t.js('navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>1)'); await jeda(1500); semak('semasa menaip: tak dimuat semula', await t.js('window.versi') === 2);
await buka(`/#${RAHSIA}`); semak('dibuka semula: versi terbaru', await tunggu('window.versi===3')); tamat();
