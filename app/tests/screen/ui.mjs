// Bubble, senarai, menu dan tetapan dengan tetikus sebenar.
import { alat, tetikus, halaman, jeda, latar, semak, tamat, tetingkap, akar, DATA } from './base.mjs';
import { bacaPng } from '../../scripts/png.mjs'; import { execFileSync } from 'node:child_process'; import { readFileSync } from 'node:fs';
const sim = (...n) => execFileSync(process.execPath, [`${akar}/app/scripts/sim.mjs`, ...n, `--data=${DATA}`]);
const tetapan = () => JSON.parse(readFileSync(`${DATA}/tetapan.json`, 'utf8')), bukti = (n) => `${akar}/private/evidence/${n}.png`;
const avatar = await halaman('avatar'), bubble = await halaman('bubble'); let panel = null;
const teks = (h) => h("[...document.querySelectorAll('span')].filter(e=>!e.closest('.ukur')).map(e=>e.textContent)");
const kedudukan = (h) => h('({x:screenX*devicePixelRatio,y:screenY*devicePixelRatio,w:innerWidth*devicePixelRatio,h:innerHeight*devicePixelRatio})');
/** Titik tengah kawalan dengan label ini, dalam piksel skrin. */
async function titik(h, label) { const r = await h(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label').startsWith(${JSON.stringify(label)}));if(!e)return null;const b=e.getBoundingClientRect();return [(screenX+b.x+b.width/2)*devicePixelRatio,(screenY+b.y+b.height/2)*devicePixelRatio].map(Math.round)})()`); if (!r) throw new Error('tiada kawalan: ' + label); return r; }
const klik = async (h, label, x = 'klik') => {
  await h("window.P??=(()=>{const P=[];document.addEventListener('pointerup',e=>P.push(e.target.getAttribute('aria-label')),true);return P})();P.length=0;1");
  const [a, b] = await titik(h, label), o = await tetikus(null, 'gerak', a, b, 'tunggu', 180, 'bawah', x, 'tunggu', 60, 'pulang'); await jeda(350);
  const P = await h('window.P'); if (P?.length !== 1) console.log('  klik', label, 'di', a, b, '->', JSON.stringify(P), o);
};
/** Dicari setiap kali: dekat tepi skrin, avatar yang duduk dialih supaya mejanya tak terpotong. */
const avatarKini = () => tetingkap().find((t) => t.w === 840 && t.h === 440), kepala = () => { const t = avatarKini(); return [t.x + 180, t.y + 125]; }, a = avatarKini();
const papar = async (h) => (await h("document.visibilityState")) === 'visible';
const nampakPanel = () => tetingkap().some((t) => Math.abs(t.w - 680) < 12 || Math.abs(t.w - 630) < 12);
const l = await latar('#6F7FA8', a.x - 450, a.y - 1000, 1500, 1900, a.hwnd), depan = alat('depan');

sim('bersih', 'kerja', 'siap'); await jeda(500);
semak('bubble Siap', (await teks(bubble)).join('|').startsWith('Siap!|Borang log masuk dah dibaiki dan 12 ujian lulus.|Claude Code · projek-web'), (await teks(bubble)).join('|'));
alat('tangkap', a.x - 100, a.y - 320, 1000, 780, bukti('fasa2-siap'));
await klik(bubble, 'Siap!'); semak('klik bubble penuh: tutup', (await teks(bubble)).length === 0);
sim('allow'); await jeda(500); semak('bubble Perlukan kebenaran', (await teks(bubble)).includes('Claude Code nak jalankan arahan: npm install'), (await teks(bubble)).join('|'));
alat('tangkap', a.x - 100, a.y - 320, 1000, 780, bukti('fasa2-allow'));
await klik(bubble, 'Perlukan kebenaran'); semak('klik bubble Allow: jadi mini', !!(await titik(bubble, 'Buka: Perlukan kebenaran')));
await klik(bubble, 'Buka: Perlukan kebenaran'); semak('klik mini: penuh semula', (await teks(bubble)).includes('Perlukan kebenaran'));
await klik(bubble, 'Senarai tugas'); panel = await halaman('panel');
semak('hamburger buka senarai', nampakPanel() && (await teks(panel))[0] === 'Belum selesai (1)' && (await teks(panel))[2] === 'Claude Code · tunggu kebenaran', (await teks(panel)).join('|'));
semak('butang hamburger kekal semasa senarai terbuka', (await teks(bubble)).join() === '1');
await klik(bubble, 'Senarai tugas'); semak('hamburger sekali lagi: tutup', !nampakPanel());
sim('lulus', 'siap'); await jeda(300); await klik(bubble, 'Siap!');
await tetikus(null, 'gerak', ...kepala(), 'tunggu', 400); semak('tetikus atas avatar: hamburger muncul tanpa bubble', !!(await titik(bubble, 'Senarai tugas')) && (await teks(bubble)).length === 0);
alat('tangkap', a.x - 100, a.y - 100, 1000, 560, bukti('fasa2-hamburger')); alat('gerak', a.x - 300, a.y - 700); await jeda(1100);
const nButang = () => bubble("document.querySelectorAll('button').length"), awal = await nButang(); await jeda(900); const akhir = await nButang(); semak('hilang 1.5 saat selepas tetikus keluar', awal === 2 && akhir === 0, `${awal} lalu ${akhir}`);

await tetikus(null, 'gerak', ...kepala(), 'tunggu', 180, 'kanan', 'tunggu', 60); await jeda(400);
semak('klik kanan: menu', (await teks(panel)).join('|') === 'Tukar ke mod couple|Senarai tugas|Tetapan notifikasi|Sambung telefon|Saiz avatar|K|S|B|Bahasa|BM|EN|Tutup PixelMe', (await teks(panel)).join('|'));
{ const [x, y] = await titik(panel, 'Senarai tugas'); alat('gerak', x, y); await jeda(200); alat('tangkap', a.x - 100, a.y - 60, 1000, 560, bukti('fasa2-menu')); }
{ const p = tetingkap().find((t) => t.w === 630), f = `${akar}/out/uji.png`; alat('tangkap', p.x, p.y, p.w, p.h, f); const g = bacaPng(f); const c = [[2, p.h - 3], [627, 2], [627, p.h - 3]].map(([x, y]) => g.data.subarray((y * g.w + x) * 4, (y * g.w + x) * 4 + 3).toString('hex')); semak('penjuru panel lutsinar', c.every((x) => x === '6f7fa8'), `${p.w}x${p.h} ${c}`); }
for (const [n, w] of [['Kecil', 680], ['Besar', 1180], ['Sederhana', 840]]) { await klik(panel, `Saiz ${n}`); semak(`saiz ${n}`, tetingkap().some((t) => t.w === w), tetingkap().map((t) => t.w).join()); }
const b = tetingkap().find((t) => t.w === 840 && t.h === 440); semak('kaki avatar kekal di tempat asal selepas tukar saiz', Math.abs(b.x - a.x) <= 3 && Math.abs(b.y - a.y) <= 3, `${b.x - a.x},${b.y - a.y}`);
await klik(panel, 'Tetapan notifikasi'); semak('tetapan terbuka', (await teks(panel))[0] === 'Tetapan notifikasi');
alat('tangkap', a.x - 100, a.y - 960, 1000, 1420, bukti('fasa2-tetapan'));
const suis = [['Tugas siap', 'siap'], ['Perlukan kebenaran', 'kebenaran'], ['Perlukan jawapan', 'jawapan'], ['Ada ralat', 'ralat'], ['Claude Code', 'claude-code'], ['Codex', 'codex'], ['Claude chat', 'claude-chat'], ['ChatGPT', 'chatgpt'], ['Bunyi', 'bunyi'], ['Beritahu walaupun ditutup', 'walauTutup'], ['Hantar ke telefon', 'telefon'], ['Jawab dari telefon', 'jawabTelefon'], ['Notifikasi', 'semua']];
let ok = 0; for (const [label, k] of suis) { const mula = tetapan().notifikasi[k]; await klik(panel, label); if (tetapan().notifikasi[k] === !mula) ok++; await panel(`[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')===${JSON.stringify(label)}).click();1`); await jeda(80); if (tetapan().notifikasi[k] === mula) ok++; }
semak('13 suis notifikasi bertukar dan balik semula, disimpan', ok === 26, `${ok}/26`);
await panel("dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));1"); await jeda(200); semak('Esc menutup panel', !nampakPanel());
await tetikus(null, 'gerak', ...kepala(), 'tunggu', 180, 'kanan', 'tunggu', 60, 'pulang'); await jeda(400); const buka = nampakPanel();
process.env.LATAR_AKTIF = '1'; const aktif = await latar('#334455', a.x + 500, a.y - 900, 300, 300, a.hwnd); delete process.env.LATAR_AKTIF;
await tetikus(null, 'gerak', a.x + 650, a.y - 750, 'tunggu', 100, 'klik'); await jeda(1900); aktif.tutup();
semak('klik di luar menutup panel', buka && !nampakPanel(), `buka ${buka}`);
sim('bersih'); l.tutup(); tamat();
