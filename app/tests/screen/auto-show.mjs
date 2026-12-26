// Muncul sendiri bila tetingkap app baru wujud, tetap satu avatar, dan kekal tertutup bila hanya tukar fokus.
import { alat, halaman, jeda, log, semak, tamat, tetingkap, akar, DATA, EXE, HUJAH } from './base.mjs'; import { spawn, execSync } from 'node:child_process';
const nAvatar = () => tetingkap().filter((t) => t.h === 440).length, baris = () => log().split('\n').length;
const tutup = async () => { const js = await halaman('avatar'); await js("setTimeout(()=>pixelme.hantar('panel:aksi',{jenis:'tutup'}),30);1"); await jeda(600); };
const kod = () => alat('senarai', 'Code').split('\n').filter(Boolean).map((b) => b.split(' ')[0]), kodAsal = new Set(kod());
await tutup(); semak('"Tutup PixelMe": avatar hilang, tiada tetingkap', tetingkap().length === 0);
let n = baris(); alat('desktop', 'tunggu', 700, 'desktop'); await jeda(900);
semak('tukar fokus antara tetingkap lama tak memunculkan avatar', nAvatar() === 0 && !log().split('\n').slice(n - 1).join().includes('muncul'));
n = baris(); execSync('code -n', { shell: true, stdio: 'ignore' }); for (let i = 0; i < 100 && !nAvatar(); i++) await jeda(50);
{ const b = log().split('\n').slice(n - 1), t = (s) => Date.parse(b.find((x) => x.includes(s))?.slice(0, 24)); const ms = t('avatar nampak') - t('tetingkap baru vscode'); semak('tetingkap VS Code baru: avatar nampak dalam 1 saat', ms >= 0 && ms < 1000, `${ms} ms`); }
execSync('code -n', { shell: true, stdio: 'ignore' }); await jeda(2500);
for (let i = 0; i < 3; i++) spawn(EXE, [...HUJAH, `--data=${DATA}`], { cwd: `${akar}/app`, stdio: 'ignore' }); await jeda(2500);
semak('tetingkap kedua dan ikon dibuka tiga kali: tetap satu avatar', nAvatar() === 1, `${nAvatar()} avatar`);
for (const h of kod().filter((x) => !kodAsal.has(x))) alat('wmtutup', h); await jeda(1200);
semak('app AI ditutup: avatar kekal', nAvatar() === 1); semak('hanya tetingkap ujian ditutup', [...kodAsal].every((h) => kod().includes(h)));
await tutup(); spawn(EXE, [...HUJAH, `--data=${DATA}`], { cwd: `${akar}/app`, stdio: 'ignore' }); await jeda(1500); semak('klik ikon selepas ditutup: avatar kembali', nAvatar() === 1);
tamat();
