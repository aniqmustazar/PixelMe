// Menu dan suis tanpa tetikus sebenar, jadi boleh dijalankan walaupun skrin terkunci. ui.mjs menguji perkara sama dengan tetikus.
import { readFileSync } from 'node:fs'; import { DATA, halaman, jeda, semak, tamat } from './base.mjs';
const a = await halaman('avatar'), tetapan = () => JSON.parse(readFileSync(`${DATA}/tetapan.json`, 'utf8')).notifikasi;
const buka = async (jenis) => { await a(`pixelme.hantar('panel:aksi',{jenis:'${jenis}'});1`); await jeda(700); return halaman('panel'); }, teks = (p) => p("[...document.querySelectorAll('span')].filter(e=>!e.closest('.ukur')).map(e=>e.textContent).join('|')");
await a("pixelme.hantar('avatar:kanan');1"); await jeda(700); let p = await halaman('panel'), t = await teks(p); semak('menu', t === 'Tukar ke mod couple|Senarai tugas|Tetapan notifikasi|Sambung telefon|Saiz avatar|K|S|B|Bahasa|BM|EN|Tutup PixelMe', t);
p = await buka('tetapan'); let ok = 0; const suis = { 'Tugas siap': 'siap', 'Perlukan kebenaran': 'kebenaran', 'Perlukan jawapan': 'jawapan', 'Ada ralat': 'ralat', 'Claude Code': 'claude-code', Codex: 'codex', 'Claude chat': 'claude-chat', ChatGPT: 'chatgpt', Bunyi: 'bunyi', 'Beritahu walaupun ditutup': 'walauTutup', 'Hantar ke telefon': 'telefon', 'Jawab dari telefon': 'jawabTelefon', Notifikasi: 'semua' };
for (const [l, k] of Object.entries(suis)) for (const mahu of [!tetapan()[k], tetapan()[k]]) { await p(`[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')===${JSON.stringify(l)}).click();1`); await jeda(70); if (tetapan()[k] === mahu) ok++; }
semak('13 suis bertukar dan balik semula, disimpan', ok === 26, `${ok}/26`);
t = await teks(await buka('telefon')); semak('tanpa rumah: panel memberitahu', t.includes('Rumah belum dipasang.') || t.includes('Imbas'), t); tamat();
