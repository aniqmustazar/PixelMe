// Sesi Aktif, butang Benarkan dan Tak, bunyi dan notifikasi semasa ditutup, di laptop. Mulakan dengan: bash scripts/run-dev.sh. Tiada sesi AI, dan ujian ini tak pernah menekan Benarkan.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
import { akar, alat, DATA, halaman, jeda, latar, log, semak, tamat, tetingkap } from './base.mjs';
const { port, token } = JSON.parse(readFileSync(join(DATA, 'runtime.json'), 'utf8')), HELPER = join(akar, 'helper/bin/pixelme-helper.exe'), bukti = (n) => join(akar, `private/evidence/fasa19-${n}.png`);
const peristiwa = (app, jenis, o = {}) => fetch(`http://127.0.0.1:${port}/peristiwa`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PixelMe-Token': token }, body: JSON.stringify({ v: 1, app, permukaan: 'terminal', sesi: 'uji-laptop', projek: 'portfolio', jenis, masa: Date.now(), ...o }) });
/** Permintaan terus ke pelayan, seperti yang dihantar oleh helper. Pulangkan apa yang hook akan cetak. */
const minta = (app, command, o = {}) => { const h = { siap: false }, p = { v: 1, app, permukaan: 'terminal', sesi: 'uji-laptop', projek: 'portfolio', peristiwa: 'PermissionRequest', alat: 'Bash', kunci: `Bash:${command.length}`, input: { command }, teks: '', masa: Date.now(), ...o };
  h.janji = peristiwa(app, 'perlu_allow', { kunci: p.kunci, teks: command, ...o }).then(() => fetch(`http://127.0.0.1:${port}/tunggu`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PixelMe-Token': token }, body: JSON.stringify(p) })).then(async (r) => { h.siap = true; h.kod = r.status; h.isi = await r.text(); return h; }); return h; };
const bubble = await halaman('bubble'); const teks = (h) => h("[...document.querySelectorAll('span')].filter(e=>!e.closest('.ukur')).map(e=>e.textContent).join('|')"), butang = (h) => h("[...document.querySelectorAll('button')].map(e=>e.getAttribute('aria-label')).join('|')");
const tekan = async (h, l) => { if (/^(Benarkan|Allow)/.test(l)) throw new Error('ujian tak boleh menekan Benarkan'); if (!await h(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label').startsWith(${JSON.stringify(l)}));b?.click();return !!b})()`)) throw new Error(`tiada butang ${l}: ${await butang(h)}`); await jeda(250); };
const tunggu = async (f, ms = 4000) => { for (let i = 0; i < ms / 50; i++) { if (await f()) return true; await jeda(50); } return false; }, a = tetingkap().find((t) => t.w === 840 && t.h === 440);
await bubble("pixelme.hantar('panel:aksi',{jenis:'putuskan'});1"); await jeda(300); // telefon tiruan daripada ujian lain: permintaan akan ditahan untuknya
const l = await latar('#6F7FA8', a.x - 450, a.y - 1000, 1500, 1900, a.hwnd), gambar = (n, y = 420, h = 880) => alat('tangkap', a.x - 100, a.y - y, 1000, h, bukti(n));
for (const s of ['uji-laptop', 'dua']) for (const p of ['claude-code', 'codex', 'chatgpt']) await peristiwa(p, 'tutup', { sesi: s }); await jeda(200);

// ---------- Bubble ----------
await peristiwa('claude-code', 'prompt', { tajuk: 'Pasang pakej npm' }); let m = minta('claude-code', 'npm install'); await jeda(350);
semak('bubble: Benarkan dan Tak dengan arahan penuh', (await teks(bubble)).startsWith('Perlukan kebenaran|Claude Code nak jalankan arahan:\nnpm install|portfolio · terminal|Benarkan|Tak'), JSON.stringify(await teks(bubble)));
await tekan(bubble, 'Tak: '); semak('klik pada 700 ms pertama diabaikan', !m.siap); await jeda(700); gambar('bubble-benarkan');
await tekan(bubble, 'Tak: '); await m.janji; semak('Tak di bubble: hook menerima deny', m.kod === 200 && JSON.parse(m.isi).hookSpecificOutput.decision.behavior === 'deny', m.isi); semak('bubble hilang selepas dijawab', (await teks(bubble)) === '', await teks(bubble));
const PJG = 'cd "C:/kerja/portfolio/app" && npm run build -- --mode production --base /portfolio/ && node scripts/semak-hasil.mjs --ketat\necho siap'; m = minta('claude-code', PJG); await jeda(350);
semak('arahan dua baris nampak penuh', (await teks(bubble)).includes(PJG)); gambar('bubble-panjang');
await peristiwa('claude-code', 'dijawab', { kunci: `Bash:${PJG.length}` }); await m.janji; semak('dijawab di terminal: hook dilepaskan tanpa output', m.kod === 204 && !m.isi);
m = minta('claude-code', 'x'.repeat(260)); await jeda(350); semak('arahan terlalu panjang: tiada butang Benarkan', !/Benarkan/.test(await butang(bubble)) && (await teks(bubble)).includes('Perlukan kebenaran')); await peristiwa('claude-code', 'dijawab', { kunci: 'Bash:260' });

// ---------- Panel Sesi Aktif ----------
const konsol = spawn('conhost.exe', ['cmd.exe', '/k', 'title Ujian PixelMe'], { detached: true, windowsHide: false }); await jeda(900);
const pidCmd = Number(execFileSync('powershell.exe', ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter "ParentProcessId=${konsol.pid}" | Where-Object Name -eq cmd.exe).ProcessId`], { encoding: 'utf8' }).trim());
await peristiwa('codex', 'prompt', { sesi: 'dua', tajuk: 'Kemas kini README', pid: pidCmd }); await peristiwa('chatgpt', 'prompt', { permukaan: 'web', projek: '', tajuk: 'Ringkaskan nota minggu 10' }); await peristiwa('chatgpt', 'siap', { permukaan: 'web' });
m = minta('codex', 'npm install', { sesi: 'dua', pid: pidCmd }); await jeda(900); semak('Codex, tetingkapnya di depan: dialog Codex tak tertahan', m.siap && m.kod === 204, alat('depan'));
await bubble("pixelme.hantar('bubble:sesi');1"); await jeda(900); let panel = await halaman('panel'); m = minta('codex', 'npm install', { sesi: 'dua', pid: pidCmd }); await jeda(900);
semak('panel di depan, bukan terminal: permintaan Codex ditahan', !m.siap, alat('depan'));
semak('panel: semua sesi, yang perlukan user di atas', await teks(panel) === 'Sesi Aktif (3)|Kemas kini README|Codex · terminal · tunggu kebenaran|npm install|Benarkan|Tak|Ringkaskan nota minggu 10|ChatGPT · browser · rehat|Pasang pakej npm|Claude Code · terminal · sedang buat' || /^Sesi Aktif \(3\)\|Kemas kini README\|Codex · terminal · tunggu kebenaran\|npm install\|Benarkan\|Tak\|/.test(await teks(panel)), await teks(panel)); gambar('panel-sesi', 600, 1040);
await tekan(panel, 'Tak: '); await m.janji; semak('Tak di panel: hook menerima deny', m.kod === 200 && JSON.parse(m.isi).hookSpecificOutput.decision.behavior === 'deny'); semak('butang hilang, sesi kekal dalam senarai', !/Benarkan/.test(await butang(panel)) && (await teks(panel)).includes('Codex · terminal · sedang buat'), `${alat('depan')} ${await teks(panel)}`);
m = minta('claude-code', 'npm ci'); await jeda(500); semak('baris Claude Code yang menunggu tak terpotong', (await teks(panel)).includes('Claude Code · terminal · tunggu kebenaran') && await panel("![...document.querySelectorAll('.t-sumber')].some(e=>!e.closest('.ukur')&&e.scrollWidth>e.clientWidth)"), await teks(panel)); await peristiwa('claude-code', 'dijawab', { kunci: 'Bash:6' }); await m.janji; await jeda(200);
const adaPanel = () => tetingkap().some((t) => Math.abs(t.w - 910) < 12), terbuka = adaPanel();
await tekan(panel, 'Pergi ke Kemas kini README'); semak('klik baris: tetingkap terminal sesi itu naik ke depan', await tunggu(() => new RegExp(`conhost|cmd|OpenConsole`, 'i').test(alat('depan'))) && log().includes('sesi dibuka: codex terminal tepat'), alat('depan')); await jeda(300); semak('panel tertutup sendiri', terbuka && !adaPanel());

// ---------- Bunyi ----------
const suis = async (x) => { await bubble("pixelme.hantar('avatar:kanan');1"); await jeda(300); await bubble(`pixelme.hantar('panel:aksi',{jenis:'suis',suis:'${x}'});1`); await jeda(150); await bubble("pixelme.hantar('panel:tutup');1"); }, kira = (x) => log().split(x).length - 1;
semak('suis Bunyi OFF: tiada bunyi', kira(' bunyi ') === 0); await suis('bunyi'); await peristiwa('claude-code', 'siap', { teks: 'Dah siap.' }); await jeda(900); await peristiwa('claude-code', 'prompt'); m = minta('claude-code', 'npm test'); await jeda(900); await suis('bunyi');
semak('bunyi siap sekali, bunyi perlukan user sekali', kira(' bunyi siap') === 1 && kira(' bunyi perlu') === 1, log().split('\n').filter((x) => x.includes(' bunyi ')).join(' ')); await peristiwa('claude-code', 'batal');

// ---------- Ditutup ----------
if (JSON.parse(readFileSync(join(DATA, 'tetapan.json'), 'utf8')).munculSendiri) await suis('munculSendiri'); await bubble("pixelme.hantar('panel:aksi',{jenis:'tutup'});1").catch(() => undefined); await jeda(700);
semak('Tutup PixelMe semasa AI berjalan: avatar hilang, proses kekal', existsSync(join(DATA, 'runtime.json')) && !tetingkap().some((t) => t.w === 840 && t.h === 440));
await peristiwa('claude-code', 'prompt'); m = minta('claude-code', 'npm install'); await m.janji; semak('ditutup tanpa telefon: permintaan tak ditahan', m.kod === 204); await jeda(400); await peristiwa('claude-code', 'siap', { teks: 'Ujian PixelMe: abaikan notifikasi ini.' }); await jeda(900);
if (kira('notifikasi Windows ditolak')) {
  const avatar = () => tetingkap().some((t) => t.w === 840 && t.h === 440), baru = async () => { let h = null; await tunggu(async () => (h = await halaman('bubble')) && (await teks(h)) !== ''); return h; }; let b = await baru();
  semak('Windows menolak notifikasi: avatar muncul sendiri dengan bubble', avatar() && (await teks(b)).startsWith('Siap!|Ujian PixelMe'), await teks(b)); await tekan(b, 'Siap!'); semak('bubble ditutup: avatar hilang semula', await tunggu(() => !avatar()));
  await peristiwa('claude-code', 'prompt'); m = minta('claude-code', 'npm install'); await jeda(500); b = await baru(); semak('kebenaran semasa ditutup: bubble dengan butang', (await butang(b)).includes('Tak: '), await teks(b)); await jeda(700); await tekan(b, 'Tak: '); await m.janji; semak('Tak dihantar, dan avatar hilang semula', m.kod === 200 && await tunggu(() => !avatar()));
} else console.log('LANGKAU  notifikasi Windows dihidupkan pada laptop ini: semak dengan mata');
for (const [p, s] of [['claude-code', 'uji-laptop'], ['codex', 'dua'], ['chatgpt', 'uji-laptop']]) await peristiwa(p, 'tutup', { sesi: s, ...(p === 'chatgpt' ? { permukaan: 'web' } : {}) });
semak('semua sesi tamat: PixelMe berhenti sendiri', await tunggu(() => !existsSync(join(DATA, 'runtime.json')), 32_000));
{ const f = join(DATA, 'tetapan.json'), t = JSON.parse(readFileSync(f, 'utf8')); writeFileSync(f, JSON.stringify({ ...t, munculSendiri: true })); } // ujian lain bermula dengan suis ini hidup
l.tutup(); try { execFileSync('taskkill.exe', ['/PID', String(pidCmd), '/T', '/F'], { stdio: 'ignore' }); } catch { /* dah ditutup */ } tamat();
