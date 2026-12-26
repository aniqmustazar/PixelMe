// Extension dalam Chrome dan Edge sebenar, profil sementara, halaman tiruan, tanpa internet luar.
// node tests/screen/extension.mjs Chrome   kemudian Edge (hentikan PixelMe dahulu supaya port 47813 kosong)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as tidur } from 'node:timers/promises';
import { mulaPelayan } from '../../src/main/server.ts';
const akar = resolve(import.meta.dirname, '../../..'), id = JSON.parse(readFileSync(join(akar, 'extension/id.json'))).id;
const BROWSER = { Chrome: 'C:/Program Files/Google/Chrome/Application/chrome.exe', Edge: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' };
const peristiwa = [], keputusan = []; const semak = (n, ok, d = '') => { keputusan.push(`${ok ? 'LULUS' : 'GAGAL'}  ${n}${d ? `  (${d})` : ''}`); console.log(keputusan.at(-1)); };
const { port, pelayan } = await mulaPelayan({ token: 'x', asalExtension: `chrome-extension://${id}`, pada: (p) => peristiwa.push({ ...p, tiba: Date.now() }) });
if (port !== 47813) { console.log('PixelMe lain sedang jalan'); process.exit(2); }

const HTML = (t) => `<!doctype html><html lang="en-US"><title>${t}</title><main><div id="chat">Ujian</div><div id="bar"></div></main><script>
const bar = document.getElementById('bar'), chat = document.getElementById('chat'), claude = location.hostname === 'claude.ai';
function stop(ada) { bar.innerHTML = !ada ? '' : claude ? '<button data-testid="' + (location.pathname.startsWith('/code') ? 'code-prompt-stop' : 'chat-input-stop') + '" aria-label="Stop response">x</button>' : '<button data-composer-primary-action="" aria-label="Stop">x</button>'; }
function balas(n) { let d = document.getElementById('a'); if (!d) { d = document.createElement('div'); d.id = 'a'; d.dataset.testid = 'assistant-message'; chat.append(d); } d.textContent = 'a'.repeat(n); }
function kad(ada) { document.getElementById('kad')?.remove(); if (ada) { const d = document.createElement('div'); d.id = 'kad'; d.innerHTML = '<p>Guna alat?</p><div><button>Deny</button><button>Allow once</button></div>'; chat.append(d); } }
</script>`;

async function buka(nama) {
  const profil = join(akar, 'out', `profil-${nama}`); rmSync(profil, { recursive: true, force: true }); mkdirSync(profil, { recursive: true });
  const c = spawn(BROWSER[nama], [`--user-data-dir=${profil}`, '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--no-first-run', '--no-default-browser-check', '--window-size=700,500',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--enable-features=IntensiveWakeUpThrottling:grace_period_seconds/1', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  let n = 0, baki = ''; const tunggu = new Map(), dengar = new Set();
  c.stdio[4].on('data', (d) => { const b = (baki + d).split('\0'); baki = b.pop(); for (const x of b) { const m = JSON.parse(x); if (m.id) { tunggu.get(m.id)?.(m); tunggu.delete(m.id); } else for (const f of dengar) f(m); } });
  const cmd = (method, params = {}, sessionId) => new Promise((ok, gagal) => { const i = ++n; setTimeout(() => gagal(new Error(`${method}: tiada jawapan`)), 15000).unref(); tunggu.set(i, (m) => m.error ? gagal(new Error(`${method}: ${m.error.message}`)) : ok(m.result)); c.stdio[3].write(JSON.stringify({ id: i, method, params, sessionId }) + '\0'); });
  await cmd('Browser.getVersion'); for (let i = 0; i < 50 && !(await cmd('Target.getTargets')).targetInfos.some((t) => t.type === 'page'); i++) await tidur(100);
  await tidur(2000); // Edge abaikan arahan extension yang sampai terlalu awal
  const ext = await cmd('Extensions.loadUnpacked', { path: join(akar, 'extension') });
  async function tab(url, tajuk) {
    const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' }), { sessionId } = await cmd('Target.attachToTarget', { targetId, flatten: true });
    dengar.add((m) => { if (m.sessionId === sessionId && m.method === 'Fetch.requestPaused') void cmd('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/html' }], body: Buffer.from(HTML(tajuk)).toString('base64') }, sessionId); });
    await cmd('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] }, sessionId); await cmd('Page.navigate', { url }, sessionId); await tidur(1500);
    return { targetId, js: async (e) => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true }, sessionId)).result?.value };
  }
  return { nama, cmd, tab, ext, tutup: async () => { await cmd('Browser.close').catch(() => {}); for (let i = 0; i < 50 && c.exitCode === null; i++) await tidur(100); await tidur(300); try { rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { console.log('profil sementara belum dibuang:', profil); } } };
}
const urut = (sesi) => peristiwa.filter((p) => p.sesi === sesi).map((p) => p.jenis).join(' ');
const cari = (tajuk) => peristiwa.find((p) => p.tajuk === tajuk);
/** Satu giliran penuh: fikir, tulis, siap. Dipandu dari luar supaya tab belakang tak melambatkan ujian sendiri. */
async function giliran(t) { await t.js('stop(true)'); await tidur(1300); for (let i = 1; i <= 8; i++) { await t.js(`balas(${i * 30})`); await tidur(150); } const akhir = Date.now(); await t.js('stop(false)'); await tidur(2600); return akhir; }

const jadiSembunyi = async (t) => { for (let i = 0; i < 25; i++) { if (await t.js('document.hidden') === true) return true; await tidur(200); } return false; };
async function uji(nama) {
  const b = await buka(nama), S = (x, ok, d) => semak(`${nama}: ${x}`, ok, d);
  try {
    S('ID extension tetap', b.ext.id === id, b.ext.id);
    const laman = [['https://claude.ai/new', 'claude-chat'], ['https://claude.ai/code', 'claude-code'], ['https://chatgpt.com/', 'chatgpt'], ['https://chatgpt.com/codex', 'codex']];
    const tabs = [];
    for (const [url, app] of laman) tabs.push({ app, tajuk: `${nama} ${app}`, t: await b.tab(url, `${nama} ${app}`) });
    await b.cmd('Target.activateTarget', { targetId: tabs[3].t.targetId });
    // Hanya tab terakhir di depan; tiga lagi di belakang dengan pelambatan Chrome yang paling ketat.
    S('tiga tab memang tersembunyi', (await Promise.all(tabs.slice(0, 3).map((x) => jadiSembunyi(x.t)))).every(Boolean), (await Promise.all(tabs.map(async (x) => `${x.app} tetingkap ${(await b.cmd('Browser.getWindowForTarget', { targetId: x.t.targetId })).windowId} hidden=${await x.t.js('document.hidden')}`))).join(', '));
    await Promise.all(tabs.map(async (x) => {
      const akhir = await giliran(x.t), p = cari(x.tajuk), s = peristiwa.findLast((q) => q.sesi === p?.sesi && q.jenis === 'siap');
      S(`${x.app}: buka, fikir, kerja, siap`, p?.app === x.app && p.permukaan === 'web' && urut(p.sesi) === 'buka prompt alat siap', `${urut(p?.sesi)}; siap ${s ? s.tiba - akhir : '-'} ms selepas Stop hilang`);
    }));
    const a = tabs[0], sesi = cari(a.tajuk)?.sesi, dari = () => peristiwa.filter((p) => p.sesi === sesi).length; let n = dari();
    const { windowId } = await b.cmd('Browser.getWindowForTarget', { targetId: a.t.targetId });
    await b.cmd('Target.activateTarget', { targetId: a.t.targetId }); await b.cmd('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } }); const sembunyi = await jadiSembunyi(a.t); await giliran(a.t);
    S('tetingkap diminimumkan', sembunyi && urut(sesi).split(' ').slice(n).join(' ') === 'prompt alat siap', `document.hidden=${sembunyi}; ${urut(sesi).split(' ').slice(n).join(' ')}`); n = dari();
    await b.cmd('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
    await a.t.js('stop(true)'); await tidur(600); await a.t.js('kad(true)'); await tidur(600); await a.t.js('kad(false)'); await tidur(600); await a.t.js('document.querySelector("#bar button").click(); stop(false)'); await tidur(2200);
    S('kad Allow, kemudian user tekan Stop', urut(sesi).split(' ').slice(n).join(' ') === 'prompt perlu_allow dijawab batal', urut(sesi).split(' ').slice(n).join(' '));
    await a.t.js('stop(true)'); await tidur(500); const t0 = Date.now(); await b.cmd('Target.closeTarget', { targetId: a.t.targetId }); await tidur(1500);
    const tt = peristiwa.find((p) => p.sesi === sesi && p.jenis === 'tutup'); S('tab ditutup semasa AI menjana', !!tt, tt ? `${tt.tiba - t0} ms` : urut(sesi));
  } catch (e) { S('ujian terhenti', false, e.message); } finally { await b.tutup(); }
}
await Promise.all((process.argv[2] ? process.argv[2].split(',') : Object.keys(BROWSER)).map(uji));
semak('tiada medan lain dihantar selain bentuk rasmi', peristiwa.every((p) => !p.teks && Object.keys(p).every((k) => ['v', 'app', 'permukaan', 'sesi', 'jenis', 'tajuk', 'kunci', 'masa', 'tiba'].includes(k))));
writeFileSync(join(akar, 'private/evidence/fasa6-extension' + (process.argv[2] ? '-' + process.argv[2] : '') + '.txt'), `${new Date().toISOString()}\n${keputusan.join('\n')}\n`);
pelayan.close(); process.exit(keputusan.some((k) => k.startsWith('GAGAL')) ? 1 : 0);
