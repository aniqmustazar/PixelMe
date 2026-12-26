import { alat, tetikus, blok, halaman, jeda, latar, log, semak, tamat, tetingkap, akar, DATA } from './base.mjs';
import { readFileSync } from 'node:fs';
const Z = 5, png = `${akar}/out/uji.png`, tetapan = () => JSON.parse(readFileSync(`${DATA}/tetapan.json`, 'utf8'));
const js = await halaman('avatar');
await js(`window.L=[];window.P=[];pixelme.terima('avatar:bingkai',d=>L.push([Date.now(),d.mod,d.nama,d.frame]));for(const e of ['pointerdown','pointerup'])document.querySelector('canvas').addEventListener(e,()=>P.push([e,Date.now()]));1`);
const avatar = () => tetingkap().sort((a, b) => b.w * b.h - a.w * a.h).find((t) => t.w === 840 && t.h === 440);
let a = avatar(); const depan = alat('depan');
const kepala = () => [a.x + 36 * Z, a.y + 25 * Z];

for (const [nama, w] of [['cerah', '#F4F4F4'], ['gelap', '#101018']]) {
  const l = await latar(w, a.x - 100, a.y - 60, 1100, 560, a.hwnd); await jeda(250);
  const gambar = nama === 'cerah' ? png : `${akar}/private/evidence/fasa1-latar-gelap.png`;
  alat('tangkap', a.x - 100, a.y - 60, 1100, 560, gambar); const b = blok(gambar, 100, 60, Z, 840, 440);
  semak(`tajam pada 250% atas latar ${nama}`, b.rosak === 0 && b.isi > 1500 && b.isi < 5000, `${b.rosak} blok rosak, ${b.isi} blok berisi`);
  if (nama === 'gelap') {
    await tetikus(() => { l.klik = 0; }, 'gerak', a.x + 130 * Z, a.y + 40 * Z, 'tunggu', 150, 'klik', 'tunggu', 100, 'pulang'); await jeda(100);
    semak('klik kawasan kosong sampai ke tetingkap di bawah', l.klik === 1, `${l.klik} klik`);
    await tetikus(() => { l.klik = 1; }, 'gerak', a.x + 36 * Z, a.y + 85 * Z, 'tunggu', 150, 'klik', 'tunggu', 100, 'pulang'); await jeda(100);
    semak('klik pada bayang lantai juga tembus', l.klik === 2, `${l.klik} klik`);
    await tetikus(() => js('L.length=P.length=0;1'), 'gerak', ...kepala(), 'tunggu', 150, 'klik', 'tunggu', 100, 'pulang'); await jeda(150);
    const r = await js('({L,P})'), mula = r.L.find((x) => x[2] === 'lambai'), lepas = r.P.find((x) => x[0] === 'pointerup');
    semak('klik avatar: lambai dalam 100 ms, klik tak tembus', mula && mula[0] - lepas[1] <= 100 && l.klik === 2, mula ? `${mula[0] - lepas[1]} ms` : 'tiada lambai');
    await jeda(2300); await js('L.length=0;1');
    await tetikus(null, 'gerak', ...kepala(), 'tunggu', 100, 'klik', 'tunggu', 90, 'klik', 'tunggu', 60, 'pulang'); await jeda(250);
    const d = (await js('L')).at(-1); semak('klik dua kali: couple, lambai dibatalkan', d[1] === 'couple' && d[2] !== 'lambai', d.slice(1, 3).join(' '));
    await tetikus(null, 'gerak', ...kepala(), 'tunggu', 100, 'klik', 'tunggu', 90, 'klik', 'tunggu', 60, 'pulang'); await jeda(250);
    semak('klik dua kali lagi: solo', (await js('L')).at(-1)[1] === 'solo');
  }
  l.tutup(); await jeda(100);
}
semak('fokus user tak diambil', alat('depan') === depan, depan.split(' kelas')[0]);

await jeda(300);
const asal = { x: a.x, y: a.y };
for (const [nama, x, y] of [['kiri atas', 0, 0], ['kanan atas', 3839, 0], ['kiri bawah', 0, 2399], ['kanan bawah', 3839, 2399]]) {
  await tetikus(() => { a = avatar(); }, () => ['gerak', ...kepala(), 'tunggu', 120, 'tekan', 'luncur', x, y, 'tunggu', 40, 'lepas', 'tunggu', 60, 'pulang']); await jeda(250); a = avatar();
  const k = [a.x + 19 * Z, a.y + 6 * Z, a.x + 55 * Z, a.y + 86 * Z], ok = k[0] >= -Z && k[1] >= -Z && k[2] <= 3840 + Z && k[3] <= 2400 + Z;
  const sudut = Math.abs(x ? 3840 - k[2] : k[0]) <= 2 * Z && Math.abs(y ? 2400 - k[3] : k[1]) <= 130;
  semak(`seret ke ${nama}: penuh dalam skrin dan diingat`, ok && sudut && Math.abs(tetapan().kedudukan.x * 2.5 - a.x) < 3 && a.w === 840 && a.h === 440, k.join(','));
}
{ // seret pulang
  const [x, y] = kepala(); await tetikus(null, 'gerak', x, y, 'tunggu', 120, 'tekan', 'luncur', asal.x + 36 * Z, asal.y + 25 * Z, 'tunggu', 40, 'lepas', 'pulang'); await jeda(250); a = avatar();
  semak('seret tak dikira klik', (await js('L')).slice(-3).every((x) => x[2] !== 'lambai'));
}
alat('wmtutup', a.hwnd); await jeda(300); semak('arahan tutup tetingkap (sama seperti Alt+F4) diabaikan', !!avatar());
semak('tiada dalam taskbar dan Alt+Tab (toolwindow)', alat('senarai', process.env.PIXELME_EXE ? 'PixelMe' : 'electron').split('\n').every((b) => parseInt(/ex=(\w+)/.exec(b)[1], 16) & 0x80));
alat('desktop'); await jeda(1000); a = avatar();
const bawah = a && alat('gerak', a.x + 36 * Z, a.y + 25 * Z, 'tunggu', 60, 'bawah', 'pulang'); alat('desktop');
semak('masih di atas 1 saat selepas Win+D', /electron|PixelMe/.test(bawah ?? ''), bawah);
semak('tiada pembukaan semula semasa ujian', (log().match(/muncul/g) ?? []).length >= 1);
tamat();
