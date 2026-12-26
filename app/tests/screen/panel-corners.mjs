// Panel dibuka berulang kali: penjuru mesti kekal lutsinar.
import { alat, halaman, jeda, latar, semak, tamat, tetingkap, akar } from './base.mjs'; import { bacaPng } from '../../scripts/png.mjs';
const js = await halaman('avatar'), a = tetingkap().find((t) => t.w === 840 && t.h === 440), f = `${akar}/out/uji.png`, hasil = [];
const buka = async () => { await js("pixelme.hantar('panel:aksi',{jenis:'tetapan'});1"); for (let i = 0; i < 40; i++) { await jeda(50); const p = tetingkap().find((t) => t.w === 680); if (p) { await jeda(200); return p; } } throw new Error('panel tak terbuka'); }, tutup = async () => { await js("pixelme.hantar('panel:tutup');1"); await jeda(120); };
// Latar ikut tempat sebenar panel, sebab panel boleh berada di atas, bawah atau tepi avatar.
const q = await buka(); await tutup(); const l = await latar('#6F7FA8', q.x - 20, q.y - 20, q.w + 40, q.h + 40, a.hwnd);
for (let i = 0; i < 5; i++) {
  const p = await buka(); alat('tangkap', p.x, p.y, p.w, p.h, f); const g = bacaPng(f), c = (x, y) => g.data.subarray((y * g.w + x) * 4, (y * g.w + x) * 4 + 3).toString('hex');
  const warna = [c(2, 2), c(677, 2), c(2, p.h - 3), c(677, p.h - 3)]; hasil.push(warna.every((x) => x === '6f7fa8') ? 'ok' : `${warna.join(' ')} pada ${p.x},${p.y} ${p.w}x${p.h}`); await tutup();
}
semak('penjuru panel lutsinar pada 5 bukaan', hasil.every((x) => x === 'ok'), hasil.join()); l.tutup(); tamat();
