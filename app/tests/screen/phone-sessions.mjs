// Butang Widget, Session Active, dan susun atur satu skrin pada iPhone tiruan. Ujian ini tak pernah menekan Allow.
import { join } from 'node:path';
import { mulaTempatan } from '../../../worker/local.mjs';
import { halaman, jeda, log, semak, tamat } from './base.mjs';
import { pautanQr } from './phone-base.mjs';
import { bersih, BUKTI, buka, butang, gambar, helper, iphone, minta, muat, nampak, peristiwa, R, sim, tak, taip, tekan, teks } from './phone-simulator.mjs';
const kotak = () => iphone.js("(e=>e.hidden?'':e.textContent)(document.getElementById('arahan'))"), saiz = (width, height) => iphone.hantar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: true });
/** Papan kekunci iOS tiruan: bahagian yang nampak mengecil, dan iOS menolak halaman ke atas. */
const papanKekunci = (h, y) => iphone.js(`(()=>{const v=visualViewport;for(const [n,x] of [['height',${h}],['offsetTop',${y}]]) if(x===null) delete v[n]; else Object.defineProperty(v,n,{get:()=>x,configurable:true}); v.dispatchEvent(new Event('resize')); return 1})()`);
/** Kedudukan pada skrin yang nampak, selepas ditolak `y`. */
const letak = (y = 0) => iphone.js(`(()=>{const r=(e)=>{if(!e||e.hidden)return null;const b=e.getBoundingClientRect();return [Math.round(b.top-${y}),Math.round(b.bottom-${y})]};const b=(l)=>[...document.querySelectorAll('#papan button')].find(e=>e.getAttribute('aria-label').startsWith(l));return {medan:r(document.getElementById('medan')),hantar:r(b('Hantar')),kad:r(b('Tutup')),teks:r(document.getElementById('arahan')),tajuk:[...document.querySelectorAll('#papan span')].some(e=>e.textContent==='PixelMe'),bar:[...document.querySelectorAll('#papan span')].some(e=>e.textContent.startsWith('Belum selesai')),tatal:document.getElementById('skrin').scrollHeight-document.getElementById('skrin').clientHeight}})()`);
/** Kotak tulisan yang timbul: kedudukannya, latar kabur, dan apa yang dilanggar jari di tengah butang `l`. */
const timbul = (y, l) => iphone.js(`(()=>{const m=document.getElementById('medan'),q=m.getBoundingClientRect(),b=[...document.querySelectorAll('#papan button')].find(e=>e.getAttribute('aria-label').startsWith('${l}')).getBoundingClientRect(),P=document.getElementById('papan');return {medan:[Math.round(q.top-${y}),Math.round(q.bottom-${y})],lebar:q.width,kabur:getComputedStyle(P).filter,mati:P.inert,jari:document.elementFromPoint(b.left+b.width/2,Math.min(b.top+b.height/2,innerHeight-2)).id,tatal:m.scrollHeight-m.clientHeight}})()`);
const okTimbul = (u) => u.medan[0] >= 0 && u.medan[1] <= 423 && u.medan[1] - u.medan[0] >= 250 && u.lebar > 340 && u.kabur.startsWith('blur') && u.mati && ['kabur', 'medan'].includes(u.jari);
const fokus = (ya) => iphone.js(`document.getElementById('medan').${ya ? 'focus' : 'blur'}();1`);
const PANJANG = (n) => `Jawapan ${n}\n\n${Array.from({ length: 30 }, (_, i) => `Baris ${i + 1} dalam jawapan ini.`).join('\n')}`;
const siap = async (app, n, o = {}) => { await peristiwa(app, 'prompt', { tajuk: 'Baiki borang log masuk', ...o }); const h = helper(app === 'codex' ? 'codex' : 'claude', { hook_event_name: 'Stop', last_assistant_message: PANJANG(n), ...(o.sesi ? { session_id: o.sesi } : {}) }); await peristiwa(app, 'siap', { teks: `Jawapan ${n}`, ...o }); return h; };
await buka(await pautanQr(join(BUKTI, '../../out/qr-sesi.png'))); await iphone.hantar('Emulation.setFocusEmulationEnabled', { enabled: true }); await nampak('Disambung', 8000);

// ---------- Widget ----------
semak('Pasang widget keluar sekali', await nampak('Tukar nama skrip itu kepada PixelMe.')); await gambar('fasa16-widget'); await iphone.js("window.open=()=>null;1");
await tekan('Tutup: Pasang widget'); semak('× menutupnya', !(await teks()).includes('Pasang widget')); await tekan('Widget'); semak('butang Widget membukanya semula', await nampak('Pasang widget') && (await butang()).includes('Salin skrip|Sambung'));
await tekan('Widget'); semak('tekan sekali lagi: tutup', !(await teks()).includes('Pasang widget'));

// ---------- Session Active ----------
await tekan('Session Active'); semak('tiada sesi: diberitahu', await nampak('Tiada sesi Claude Code atau Codex')); await tekan('Session Active');
for (let i = 1; i <= 3; i++) { const h = siap('claude-code', i); await nampak('Nak betulkan'); if (i < 3) await taip('lagi') && await tekan('Hantar ke Claude Code'); else globalThis.akhir = h; if (i < 3) { await h; await nampak('Dihantar.'); await jeda(1700); } }
semak('kad Siap: kotak balas, butang dan bar bawah nampak serentak', (await butang()).includes('Hantar ke Claude Code') && (await teks()).includes('Belum selesai')); await gambar('fasa16-siap');
await peristiwa('codex', 'prompt', { sesi: 'lain', projek: 'pixelme', tajuk: 'Tukar ikon' }); await tekan('Tutup: Siap!'); await nampak('Sedang fikir');
await tekan('Session Active'); semak('senarai sesi dengan projek dan status', await nampak('Session Active (2)') && /Tukar ikon\|Codex · pixelme · sedang fikir/.test(await teks()) && /Baiki borang log masuk\|Claude Code · portfolio · menunggu prompt/.test(await teks()), await teks()); await gambar('fasa16-senarai');
await tekan('Baiki borang log masuk'); semak('jawapan terbaru, walaupun kad Siap dah ditutup', await nampak('Jawapan 3 daripada 3') && (await kotak()).startsWith('Jawapan 3\n')); await gambar('fasa16-baca');
const t = await iphone.js("(e=>[e.clientHeight,e.scrollHeight])(document.getElementById('arahan'))"); semak('teks panjang ditatal dalam kotak, bukan halaman', t[1] > t[0] && t[0] > 300, `kotak ${t[0]} pt, teks ${t[1]} pt`);
await tekan('Lebih lama'); await tekan('Lebih lama'); semak('jawapan lama', (await kotak()).startsWith('Jawapan 1\n') && !(await butang()).includes('Lebih lama')); await tekan('Lebih baru'); semak('jawapan lebih baru', (await kotak()).startsWith('Jawapan 2\n'));

// ---------- Panel dan permintaan ----------
const panjang = Array.from({ length: 9 }, (_, i) => `echo "baris ${i + 1}"`).join('\n'); let h = helper('codex', { ...minta('Bash', { command: panjang }), session_id: 'lain' });
semak('permintaan Allow baru keluar di atas panel', await nampak('Perlukan Allow') && !(await butang()).includes('Allow')); await tekan('Buka'); await jeda(300);
const k = await iphone.js("(e=>[e.clientHeight,e.scrollHeight])(document.getElementById('arahan'))"), b = await butang(); semak('Allow ikut apa yang nampak: tersembunyi sebahagian, tiada Allow', k[1] - k[0] > 6 ? !b.includes('Allow') : b.includes('Allow'), `kotak ${k[0]} pt, teks ${k[1]} pt, butang ${b}`); await gambar('fasa16-allow');
await saiz(390, 560); await jeda(500); const k2 = await iphone.js("(e=>[e.clientHeight,e.scrollHeight])(document.getElementById('arahan'))"); console.log('  skrin pendek:', k2.join('/'), await butang()); await saiz(390, 797);
await tekan('Tak'); await h; semak('panel kembali selepas dijawab', await nampak('Jawapan 2 daripada 3'));
h = helper('codex', { ...minta('Bash', { command: 'npm install' }), session_id: 'lain' }); await nampak('npm install'); await jeda(800); await fokus(1); await papanKekunci(462, 190); await jeda(300);
{ const u = await timbul(190, 'Tak'); semak('menaip pada kad Allow: kotak timbul, Allow dan Tak tak boleh ditekan', okTimbul(u), JSON.stringify(u)); await iphone.gambar(join(BUKTI, 'fasa16-allow-menaip.png')); await papanKekunci(250, 0); await jeda(300);
  // Ketik latar kabur betul-betul di atas butang Tak: hanya menutup kotak.
  const [x, y] = await iphone.js("(b=>[b.left+b.width/2,b.top+b.height/2])([...document.querySelectorAll('#papan button')].find(e=>e.getAttribute('aria-label')==='Tak').getBoundingClientRect())"), atas = await iphone.js(`document.elementFromPoint(${x},${y}).id`);
  if (atas === 'kabur') for (const type of ['mousePressed', 'mouseReleased']) await iphone.hantar('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await jeda(900);
  semak('ketik latar kabur: kotak tertutup, dan permintaan tak terjawab', atas === 'kabur' && await papanKekunci(null, null) && await iphone.js("document.activeElement.id!=='medan'&&document.getElementById('kabur').hidden") && (await butang()).includes('Allow|Tak') && !/Dihantar|Menghantar/.test(await teks()), atas); }
await tekan('Tak'); await h; await jeda(1700);
h = helper('codex', { ...minta('Bash', { command: panjang }), session_id: 'lain' }); await peristiwa('codex', 'perlu_allow', { sesi: 'lain', kunci: 'Bash:1', teks: 'echo' }); await nampak('Perlukan Allow'); await tekan('Session Active'); semak('user boleh buka panel di atas kad Allow', await nampak('tunggu Allow')); await tekan('Baiki borang log masuk'); await nampak('Jawapan 3 daripada 3'); await iphone.js("{const a=document.getElementById('arahan');a.scrollTop=a.scrollHeight;1}"); await jeda(200);
await tekan('Session Active'); await tekan('Session Active'); semak('menatal jawapan dalam panel tak membuka Allow', await nampak('Perlukan Allow') && !(await butang()).includes('Allow'), await butang()); await tekan('Tak'); await h; await jeda(1700);

// ---------- Balas dari panel ----------
await tekan('Session Active'); await tekan('Baiki borang log masuk'); await nampak('Jawapan 3 daripada 3'); await tekan('Balas Claude Code'); semak('Balas membuka semula kad Siap yang ditutup', await nampak('Nak betulkan')); await taip('Tukar warna'); await tekan('Hantar ke Claude Code'); const r = await globalThis.akhir; semak('balasan sampai', r.kod === 2 && r.r === 'User tulis dari telefon: Tukar warna', r.r);
await jeda(1700); await tekan('Session Active'); await tekan('Baiki borang log masuk'); semak('jawapan kekal selepas dibalas, dan Balas hilang bila AI tak menunggu', await nampak('Jawapan 3 daripada 3') && !(await butang()).includes('Balas')); await tekan('Session Active'); await tekan('Session Active'); await peristiwa('codex', 'tutup', { sesi: 'lain' });

// ---------- Saiz dan kandungan ----------
await bersih(); sim('tiga'); await siapkanSoalan(); async function siapkanSoalan() {
  const q = { questions: [{ question: 'Mana satu cara simpan data yang patut digunakan untuk projek ini?', header: 'Data', multiSelect: false, options: ['SQLite', 'Fail JSON', 'Postgres', 'Tiada'].map((label) => ({ label, description: 'Sesuai untuk projek kecil, tetapi perlu disalin sendiri bila bertukar laptop.' })) }] }; h = helper('claude', minta('AskUserQuestion', q));
  await nampak('Postgres'); await gambar('fasa16-soalan'); await fokus(1); await papanKekunci(462, 190); await jeda(300); const u = await timbul(190, 'SQLite'); semak('menaip jawapan sendiri: kotak timbul di atas soalan', okTimbul(u), JSON.stringify(u)); await iphone.gambar(join(BUKTI, 'fasa16-soalan-menaip.png')); await fokus(0); await papanKekunci(null, null); await jeda(900); await tekan('SQLite'); await tekan('Hantar'); await h; await jeda(1700);
}
await bersih(); for (const n of [1, 2, 3, 4]) await peristiwa('codex', 'prompt', { sesi: `x${n}`, tajuk: `Tugas ${n}` }); const hs = siap('claude-code', 9); await nampak('Nak betulkan'); for (const [n, w, t2] of [['iPhone 14 dengan bar status', 390, 797], ['iPhone 14 penuh', 390, 844], ['mini', 375, 812], ['Pro Max', 430, 932]]) { await saiz(w, t2); await jeda(400); await muat(n); }
// ---------- Papan kekunci ----------
await saiz(390, 797); await jeda(300); const sebelum = JSON.stringify(await letak()), PJG = Array.from({ length: 24 }, (_, i) => `Baris ${i + 1} yang saya tulis dari telefon.`).join('\n'); await fokus(1); let q = await timbul(0, 'Hantar'); semak('kotak timbul sebaik ditekan, sebelum papan kekunci habis naik', okTimbul(q), JSON.stringify(q));
await papanKekunci(462, 190); await jeda(300); await taip('Tukar warna butang kepada biru, dan pastikan tulisannya masih jelas.'); q = await timbul(190, 'Hantar'); semak('menaip: kotak besar di atas papan kekunci, latar kabur', okTimbul(q) && q.tatal === 0, JSON.stringify(q)); await iphone.gambar(join(BUKTI, 'fasa16-menaip.png'));
await taip(PJG); await papanKekunci(462, 120); await jeda(300); q = await timbul(120, 'Hantar'); semak('tulisan panjang ditatal dalam kotak, dan kotak kekal pada bahagian yang nampak', okTimbul(q) && q.tatal > 50, JSON.stringify(q)); await iphone.gambar(join(BUKTI, 'fasa16-menaip-panjang.png'));
await fokus(0); await jeda(100); const turun = JSON.stringify(await letak(120)).replace(/-?\d+/g, ''); await papanKekunci(null, null); await jeda(900); semak('tick: kotak balik ke saiz asal dengan semua tulisan', JSON.stringify(await letak()) === sebelum && turun === sebelum.replace(/-?\d+/g, '') && await iphone.js("document.getElementById('medan').value") === PJG && !(await iphone.js("document.getElementById('papan').inert"))); await iphone.gambar(join(BUKTI, 'fasa16-lepas-menaip.png')); await taip('');
await (await halaman('avatar'))("pixelme.hantar('panel:aksi',{jenis:'mod'});1"); await jeda(500); await gambar('fasa16-couple'); await (await halaman('avatar'))("pixelme.hantar('panel:aksi',{jenis:'mod'});1");
semak('semua keadaan muat pada satu skrin', !tak.length, tak.join(' ')); for (const n of [1, 2, 3, 4]) await peristiwa('codex', 'tutup', { sesi: `x${n}` }); await bersih(); await hs; semak('log tiada isi', !/Baris 1|Tukar warna|borang/.test(log()));

// ---------- Dibuka dari widget: Scriptable meletak × dan Kongsi di dua penjuru atas, 46 hingga 91 pt ----------
const hw = siap('claude-code', 10), kod = await iphone.js('JSON.parse(localStorage.pixelme).rahsia'); await buka(`${R.alamat}/#w${kod}`); await saiz(390, 844); await nampak('Nak betulkan', 9000); await gambar('fasa16-scriptable'); q = await letak();
const cip = await iphone.js("(e=>[Math.round(e.left),Math.round(e.right)])([...document.querySelectorAll('#papan span')].find(e=>e.textContent==='Disambung').getBoundingClientRect())"); semak('Scriptable: tiada apa di bawah × dan Kongsi', !q.tajuk && cip[0] > 85 && cip[1] < 305 && q.kad[0] > 91, JSON.stringify([cip, q.kad]));
await fokus(1); await papanKekunci(509, 150); await jeda(300); q = await timbul(150, 'Hantar'); semak('Scriptable, menaip: kotak di bawah × dan Kongsi, dan di atas bar iOS', okTimbul({ ...q, medan: [q.medan[0], q.medan[1] - 25] }) && q.medan[0] >= 92, JSON.stringify(q)); await iphone.gambar(join(BUKTI, 'fasa16-scriptable-menaip.png')); await fokus(0); await papanKekunci(null, null); await bersih(); await hw;

// ---------- Internet putus semasa permintaan tergantung ----------
let hasil = null; const hp = helper('codex', minta('Bash', { command: 'npm install' })).then((r) => { hasil = r; return r; }); await nampak('npm install'); R.tutup();
semak('internet putus: telefon tunjuk Terputus, tiada butang', await nampak('Terputus') && (await butang()) === '', await butang()); await jeda(3000); semak('internet putus: permintaan terus menunggu, tiada jawapan', hasil === null, JSON.stringify(hasil));
const R2 = await mulaTempatan(Number(new URL(R.alamat).port), { rahsia: R.rahsia, kekal: true }); process.on('exit', () => R2.tutup()); semak('internet kembali: telefon dan laptop sambung sendiri', await nampak(async () => (await butang()).includes('Tak'), 40_000)); await tekan('Tak'); const akhir = await hp; semak('selepas sambung semula: Tak masih sampai', JSON.parse(akhir.k).hookSpecificOutput.decision.behavior === 'deny');
tamat();
