// Panel dibuka berulang kali: penjuru mesti kekal lutsinar.
import { alat, halaman, jeda, latar, semak, tamat, tetingkap, akar } from './base.mjs'; import { bacaPng } from '../../scripts/png.mjs';
const js = await halaman('avatar'), a = tetingkap().find((t) => t.w === 840 && t.h === 440), f = `${akar}/out/uji.png`, l = await latar('#6F7FA8', a.x - 450, a.y - 1200, 1500, 1700, a.hwnd), hasil = [];
for (let i = 0; i < 5; i++) {
  await js("pixelme.hantar('panel:aksi',{jenis:'tetapan'});1"); await jeda(i ? 250 : 700);
  const p = tetingkap().find((t) => t.w === 680); if (!p) { hasil.push('tiada'); continue; }
  alat('tangkap', p.x, p.y, p.w, p.h, f); const g = bacaPng(f), c = (x, y) => g.data.subarray((y * g.w + x) * 4, (y * g.w + x) * 4 + 3).toString('hex');
  hasil.push([c(2, 2), c(677, 2), c(2, p.h - 3), c(677, p.h - 3)].every((x) => x === '6f7fa8') ? 'ok' : c(2, 2));
  await js("pixelme.hantar('panel:tutup');1"); await jeda(120);
}
semak('penjuru panel lutsinar pada 5 bukaan', hasil.every((x) => x === 'ok'), hasil.join()); l.tutup(); tamat();
