// Ujian terima bahagian 12: tiga sesi serentak, empat penjuru, tukar skala. Guna PIXELME_EXE untuk uji versi yang dipasang.
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs';
import { akar, alat, bash, blok, DATA, halaman, jeda, latar, semak, tamat, tetingkap } from './base.mjs';
const mod = process.argv[2] ?? 'semua', sh = (f) => bash(`scripts/${f}.sh`);
const mulaDi = (x, y) => { sh('stop-dev'); writeFileSync(`${DATA}/tetapan.json`, JSON.stringify({ kedudukan: { x, y } })); sh('run-dev'); };
const sim = (...n) => execFileSync('node', ['scripts/sim.mjs', ...n, `--data=${DATA}`], { cwd: `${akar}/app` });
const besar = () => tetingkap().sort((a, b) => b.w * b.h - a.w * a.h), avatar = (Z) => besar().find((t) => t.w === 168 * Z && t.h === 88 * Z);
const teks = async (h) => (await h("[...document.querySelectorAll('span,button')].map(e=>e.textContent).filter(Boolean)")) ?? [];
const imej = `${akar}/out/uji.png`;

if (mod !== 'skala') {
  mulaDi(700, 520); let a = avatar(5); const l = await latar('#6F7FA8', a.x - 450, a.y - 1000, 1700, 1700, a.hwnd);
  const js = await halaman('avatar'); await js("window.F=null;pixelme.terima('avatar:bingkai',d=>{window.F=d});1");
  sim('tiga'); await jeda(1700); const bubble = await halaman('bubble'), b = (await teks(bubble)).join('|');
  semak('tiga sesi: bubble Allow di depan, lencana 3', b.includes('Perlukan kebenaran') && b.includes('Codex nak jalankan arahan: npm install') && /(^|\|)3(\||$)/.test(b), b);
  semak('tiga sesi: animasi berdiri menunggu user, bukan kerja', ['berdiri', 'jam'].includes((await js('F')).nama), (await js('F')).nama);
  await js("pixelme.hantar('panel:aksi',{jenis:'senarai'});1"); await jeda(900); const p = (await teks(await halaman('panel'))).join('|');
  semak('tiga sesi: senarai lengkap, perlu user di atas', p.startsWith('Belum selesai (3)|Pasang pakej npm|Codex · tunggu kebenaran') && p.includes('Baiki borang log masuk|Claude Code · sedang buat') && p.includes('Ringkaskan nota minggu 10|ChatGPT · sedang fikir'), p);
  alat('tangkap', a.x - 100, a.y - 640, 1000, 1100, `${akar}/private/evidence/fasa9-tiga-sesi.png`);
  await js("pixelme.hantar('panel:tutup');1"); l.tutup();

  for (const [nama, x, y] of [['kiri atas', -500, -500], ['kanan atas', 9000, -500], ['kiri bawah', -500, 9000], ['kanan bawah', 9000, 9000]]) {
    mulaDi(x, y); sim('tiga'); await jeda(700); const k = (await (await halaman('avatar'))('({w:screen.availWidth*devicePixelRatio,h:screen.availHeight*devicePixelRatio})'));
    const dalam = (t) => t && t.x >= 0 && t.y >= 0 && t.x + t.w <= Math.round(k.w) + 1 && t.y + t.h <= Math.round(k.h) + 1;
    a = avatar(5); const j = await halaman('avatar'), bb = await halaman('bubble');
    const kb = await bb("(()=>{const e=document.querySelector('button').getBoundingClientRect();return {t:e.top,l:e.left}})()"), wb = tetingkap().find((t) => t.hwnd !== a.hwnd), hasil = [`bubble ${wb.x},${wb.y} ${wb.w}x${wb.h}`]; let ok = !!kb && dalam({ ...wb, w: Math.min(wb.w, 750 + 45) - (wb.w > 760 ? 0 : 10), h: wb.h - 10 }); // tetingkap ada ruang lutsinar kerana saiznya gandaan 4 DIP
    for (const q of ['senarai', 'tetapan']) { const ada = new Set(tetingkap().map((t) => t.hwnd)); await j(`pixelme.hantar('panel:aksi',{jenis:'${q}'});1`); await jeda(700); const w = tetingkap().find((t) => t.w === 680 && (!ada.has(t.hwnd) || q === 'tetapan')); hasil.push(w ? `${q} ${w.x},${w.y} ${w.w}x${w.h}` : `${q} tiada`); ok &&= dalam(w); }
    semak(`penjuru ${nama}: bubble dan panel penuh dalam skrin`, ok, hasil.join('; '));
  }
}
if (mod !== 'penjuru') {
  mulaDi(400, 380); sim('allow'); await jeda(500); const asal = +alat('skala', 0); const bentuk = () => { const s = tetingkap(); return s; };
  try {
    for (const s of [100, 150]) {
      alat('skala', s); await jeda(2500); const Za = Math.max(1, Math.round(2.1 * s / 100)), a = avatar(Za);
      if (!a) { semak(`skala ${s}%`, false, JSON.stringify(bentuk())); continue; }
      const l = await latar('#6F7FA8', a.x - 60 * Za, a.y - 60 * Za, 270 * Za, 170 * Za, a.hwnd); await jeda(200);
      alat('tangkap', a.x - 20 * Za, a.y - 58 * Za, 200 * Za, 150 * Za, imej); const r = blok(imej, 20 * Za, 58 * Za, Za, 168 * Za, 88 * Za), b = tetingkap().find((t) => t.hwnd !== a.hwnd), jarak = (a.x + 36 * Za) - b.x;
      alat('tangkap', a.x - 20 * Za, a.y - 58 * Za, 200 * Za, 150 * Za, `${akar}/private/evidence/fasa9-skala-${s}.png`);
      semak(`skala ${s}%: tajam (Z=${Za})`, r.rosak === 0 && r.isi > 1500, `${r.rosak} blok rosak, ${r.isi} blok berisi`);
      semak(`skala ${s}%: bubble atas kepala`, b.y + b.h > a.y - 6 * Za && b.y < a.y && jarak > 0 && jarak < b.w, `avatar ${a.x},${a.y} bubble ${b.x},${b.y} ${b.w}x${b.h}`);
      l.tutup(); await jeda(150);
    }
  } finally { alat('skala', asal); await jeda(2000); }
  semak('skala asal dipulihkan', +alat('skala', 0) === asal && !!avatar(5), `${asal}%`);
}
sh('stop-dev'); tamat();
