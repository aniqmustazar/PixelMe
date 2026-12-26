// Pembangunan sahaja: melukis gambar rujukan iPhone 14. Koordinat pt, dan 2 pt = 1u. #1 hingga #4 ialah helaian, #s1 hingga #s10 ialah skrin penuh 1170 x 2532.
import M from '../../data/sprite.json';
import TEL from '../../data/phone.json';
import UI from '../../data/ui.json';
import type { BarisSenarai, DataSprite } from '../types.ts';
import { avatar, butang, imej, kad, type Aksi, type Helaian, type Kad } from '../phone/draw.ts';
import type { SaizWidget } from '../phone/messages.ts';
import { skrinApp } from '../phone/screens.ts';
import { lukisWidget, type IsiWidget } from '../phone/widget.ts';
import { Papan, peta, petak, sediaFon } from './base.ts';
import QR from '../../data/qr-sample.json';

const data = M as unknown as DataSprite, sf = devicePixelRatio, mod = location.hash.slice(1);
const bawah = document.getElementById('bawah')!, p = new Papan(document.body);
await sediaFon();
const h: Helaian = Object.fromEntries(await Promise.all(Object.entries(data.helaian).map(async ([id, x]) => [id, await createImageBitmap(await (await fetch(encodeURIComponent(x.fail))).blob())] as const)));

type Gaya = Partial<Record<string, string | number>>;
function el(induk: Element, x: number, y: number, w: number, t: number, gaya: Gaya = {}, isi = '', kelas = ''): HTMLDivElement {
  const e = document.createElement('div'); e.className = kelas; if (isi) e.innerHTML = isi;
  Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: w ? `${w}px` : 'auto', height: t ? `${t}px` : 'auto', ...gaya }); induk.append(e); return e;
}
const tulis = (s: string, kelas: string, x: number, y: number, w = 0) => el(bawah, x, y, w, 0, w ? { whiteSpace: 'normal' } : { whiteSpace: 'nowrap' }, s, kelas);
/** Lukis dengan asal (x, y) pt. */
function di(x: number, y: number, fn: () => void): void { p.asal = { x: x * sf, y: y * sf }; fn(); p.asal = { x: 0, y: 0 }; }

// ---------- iPhone 14: skrin 390 x 844, takuk 162 x 33, tepi hitam 11 ----------
const S = TEL.skrin;
function skrin(x: number, y: number, latar: string, bingkai: boolean): HTMLDivElement {
  if (bingkai) {
    for (const [bx, by, bt] of [[-14, 166, 32], [-14, 226, 62], [-14, 304, 62], [401, 250, 98]] as const) el(bawah, x + bx, y + by, 3, bt, { background: '#3A4154', borderRadius: '2px' });
    el(bawah, x - 12, y - 12, S.lebar + 24, S.tinggi + 24, { background: '#0B0C12', borderRadius: '59px', boxShadow: '0 0 0 2px #3A4154, inset 0 0 0 1px #20242F' });
  }
  const s = el(bawah, x, y, S.lebar, S.tinggi, { background: latar, borderRadius: bingkai ? '47px' : '0', overflow: 'hidden' });
  return s;
}
function bar(s: HTMLDivElement, cerah: boolean, bingkai: boolean, jam = true): void {
  const w = cerah ? '#FFFFFF' : '#15171F';
  if (bingkai) el(s, 114, 0, 162, 33, { background: '#0B0C12', borderRadius: '0 0 20px 20px' });
  if (jam) el(s, 24, 14, 66, 22, { font: '600 17px/22px "Segoe UI Variable Text","Segoe UI"', textAlign: 'center', color: w }, '10:42', 'ios');
  el(s, 300, 18, 70, 14, {}, `<svg width="70" height="14" fill="${w}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="6" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/><path d="M31 12.2l2.4-2.9a3.7 3.7 0 0 0-4.8 0zM26.9 7.3l1.2 1.4a4.6 4.6 0 0 1 5.8 0l1.2-1.4a6.5 6.5 0 0 0-8.2 0zM24.4 4.3l1.2 1.4a8.6 8.6 0 0 1 10.8 0l1.2-1.4a10.4 10.4 0 0 0-13.2 0z"/><rect x="43" y=".5" width="22" height="11.5" rx="3.6" fill="none" stroke="${w}" stroke-opacity=".45"/><rect x="44.6" y="2.1" width="16" height="8.3" rx="2.2"/><rect x="66.2" y="4.2" width="1.6" height="4" rx=".8" opacity=".5"/></svg>`);
}
const garisRumah = (s: HTMLDivElement, cerah: boolean) => el(s, 126, 831, 138, 5, { background: cerah ? '#FFFFFF' : '#15171F', borderRadius: '3px' });

/** Ikon app 45 x 45 piksel art. iOS memotong penjurunya sendiri. */
const N = 45;
const artIkon = ((): OffscreenCanvas => {
  const c = new OffscreenCanvas(N, N), g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
  g.fillStyle = UI.palet.B; g.fillRect(0, 0, N, N);
  const a = data.animasi.solo.berdiri, l = data.helaian[a.helaian]!, k = data.skalaEksport;
  g.drawImage(h[a.helaian]!, 0, a.baris * data.tinggiSel * k, l.lebarSel * k, 46 * k, 22 - a.sauhX, 1, l.lebarSel, 46); return c;
})();
function ikonApp(x: number, y: number, saiz: number, jejari: number): void {
  const n = Math.round(saiz * sf), c = new OffscreenCanvas(n, n), g = c.getContext('2d')!;
  g.beginPath(); g.roundRect(0, 0, n, n, jejari * sf); g.clip(); g.imageSmoothingEnabled = n % N !== 0; g.imageSmoothingQuality = 'high'; g.drawImage(artIkon, 0, 0, n, n);
  di(x, y, () => p.gambar(c, 0, 0, { Z: 1 }));
}

// ---------- Contoh isi ----------
const KERJA: BarisSenarai = { ikon: 'kerja', tajuk: 'Baiki borang log masuk', keterangan: 'Claude Code · sedang buat · 4 min' };
const FIKIR: BarisSenarai = { ikon: 'fikir', tajuk: 'Ringkaskan nota minggu 10', keterangan: 'ChatGPT · sedang fikir' };
const LATAR: BarisSenarai = { ikon: 'kerja', tajuk: 'Tulis ujian untuk borang', keterangan: 'Claude Code · belum siap' };
const TUNGGU: BarisSenarai = { ikon: 'kebenaran', tajuk: 'Pasang pakej npm', keterangan: 'Codex · tunggu kebenaran' };
const TAIP: Aksi = { mod: 'solo', nama: 'taip', frame: 1 }, JAM: Aksi = { mod: 'solo', nama: 'jam', frame: 3 }, BERFIKIR: Aksi = { mod: 'solo', nama: 'fikir', frame: 4 }, GEMBIRA: Aksi = { mod: 'solo', nama: 'taip', frame: 5 };

// ---------- App web ----------
function app(x: number, y: number, bingkai: boolean, k: Kad, a: Aksi, baris: BarisSenarai[] | null, anjak = 0): void {
  const s = skrin(x, y, TEL.dinding, bingkai);
  di(x, y, () => skrinApp(p, h, { kad: k, senarai: baris && { jumlah: baris.length, baris }, ada: true, a, lebar: 195, tinggi: 422, anjak, lantai: (l) => el(s, 0, l * 2, S.lebar, S.tinggi - l * 2, { background: TEL.lantai, borderTop: '2px solid #B4BCCD' }) }));
  bar(s, false, bingkai); garisRumah(s, false);
}
const appKerja = (x: number, y: number, b: boolean) => app(x, y, b, { ikon: 'kerja', tajuk: 'Sedang buat', isi: 'Baiki borang log masuk', sumber: 'Claude Code · projek-web · 4 min' }, TAIP, [KERJA, FIKIR, LATAR], 26);
const appAllow = (x: number, y: number, b: boolean) => app(x, y, b, { ikon: 'kebenaran', tajuk: 'Perlukan kebenaran', isi: 'Codex nak jalankan arahan:', sumber: 'portfolio · terminal · 1 min lalu', blok: [{ jenis: 'arahan', teks: 'npm install' }, { jenis: 'pilih2', kiri: ['siap', 'Benarkan'], kanan: ['tutup', 'Tak'] }, { jenis: 'medan', teks: 'Atau tulis apa patut dibuat' }] }, JAM, [TUNGGU, KERJA]);
const appJawapan = (x: number, y: number, b: boolean) => app(x, y, b, { ikon: 'jawapan', tajuk: 'Perlukan jawapan', isi: 'Claude Code tanya: nak guna tema mana untuk portfolio?', sumber: '', blok: [{ jenis: 'pilihan', senarai: ['Tema cerah', 'Tema gelap', 'Ikut tetapan telefon'], pilih: 1 }, { jenis: 'medan', teks: 'Atau tulis jawapan sendiri' }] }, { mod: 'couple', nama: 'berdiri', frame: 0 }, [{ ikon: 'jawapan', tajuk: 'Reka laman portfolio', keterangan: 'Claude Code · tunggu jawapan' }]);
const appSiap = (x: number, y: number, b: boolean) => app(x, y, b, { ikon: 'siap', tajuk: 'Siap!', isi: 'Borang log masuk dah dibaiki dan 12 ujian lulus.', sumber: 'Claude Code · projek-web · 4 min', blok: [{ jenis: 'seksyen', teks: 'Nak betulkan atau tambah apa-apa?' }, { jenis: 'medan', baris: 2, terisi: true, teks: 'Tukar warna butang jadi hijau, dan besarkan tulisan sikit.' }, { jenis: 'butang', teks: 'Hantar ke Claude Code', ikon: 'hantar' }] }, GEMBIRA, [FIKIR]);


// ---------- Kali pertama ----------
function panelQr(x: number, y: number): void {
  di(x, y, () => {
    const w = 126, n = QR.length, q = n * 2, x0 = (w - q) / 2; p.gambar(petak('panel_kepala', w, 15), 0, 0); p.gambar(petak('panel_badan', w, 155), 0, 15); p.teks('Sambung telefon', 't-kepala', 6, 1, w - 12, 13);
    QR.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'K') p.segi(UI.palet.I, x0 + x * 2, 23 + y * 2, 2, 2); }));
    const l = 23 + q + 6; ['1. Imbas dengan kamera iPhone.', '2. Kongsi, Add to Home Screen.', '3. Buka PixelMe di telefon.'].forEach((t, i) => p.teks(t, 't-isi', 7, l + i * 10, w - 12, 9)); p.titik(6, l + 33, w - 12); p.gambar(imej('laptop'), 7, l + 38); p.teks('Menunggu telefon', 't-sumber', 22, l + 38, 96, 11);
  });
}
const LAMBAI: Aksi = { mod: 'solo', nama: 'lambai', frame: 1 }, ALAMAT = 'pixelme-contoh.workers.dev', IOS = '"Segoe UI Variable Text","Segoe UI"';
function skrinKamera(x: number, y: number, b: boolean): void {
  const s = skrin(x, y, 'linear-gradient(170deg,#2B3040 0%,#1B1E29 60%,#101219 100%)', b); bar(s, true, b); el(s, 0, 640, 390, 204, { background: 'rgba(0,0,0,.55)' });
  panelQr(x + 69, y + 150);
  for (const [ax, ay, k] of [[104, 178, 'TopLeft'], [258, 178, 'TopRight'], [104, 338, 'BottomLeft'], [258, 338, 'BottomRight']] as const) { const [v, h] = k.startsWith('Top') ? ['Top', k.slice(3)] : ['Bottom', k.slice(6)]; el(s, ax, ay, 28, 28, { [`border${v}`]: '4px solid #FFD60A', [`border${h}`]: '4px solid #FFD60A', [`border${k}Radius`]: '8px', zIndex: 3 }); }
  el(s, 75, 536, 240, 38, { background: '#FFD60A', borderRadius: '19px', font: `600 15px/38px ${IOS}`, textAlign: 'center', color: '#15171F' }, ALAMAT, 'ios');
  el(s, 163, 700, 64, 64, { background: '#FFFFFF', borderRadius: '32px', boxShadow: '0 0 0 4px #15171F, 0 0 0 7px #FFFFFF' }); garisRumah(s, true);
}
function skrinSafari(x: number, y: number, b: boolean): void {
  app(x, y, b, { ikon: 'telefon', tajuk: 'Tambah ke Home Screen', isi: 'Supaya notifikasi boleh masuk.', sumber: '', blok: [{ jenis: 'langkah', senarai: ['Tekan ⋯, kemudian Share.', 'Pilih Add to Home Screen.', 'Buka PixelMe dari Home Screen.'] }, { jenis: 'butang', teks: 'Salin kod sambungan' }] }, { mod: 'solo', nama: 'berdiri', frame: 0 }, null);
  const s = bawah.lastElementChild!, bulat = { background: 'rgba(255,255,255,.86)', borderRadius: '24px', font: `600 20px/44px ${IOS}`, textAlign: 'center', color: '#15171F' };
  el(s, 20, 768, 48, 48, bulat, '‹', 'ios'); el(s, 78, 768, 234, 48, { ...bulat, font: `500 15px/48px ${IOS}` }, ALAMAT, 'ios'); el(s, 322, 768, 48, 48, bulat, '⋯', 'ios');
}
const appNotis = (x: number, y: number, b: boolean) => app(x, y, b, { ikon: 'loceng', tajuk: 'Hidupkan notifikasi', isi: 'PixelMe beritahu bila AI siap, atau bila AI perlukan anda.', sumber: '', blok: [{ jenis: 'butang', teks: 'Hidupkan notifikasi' }] }, LAMBAI, []);
const appWidget = (x: number, y: number, b: boolean) => app(x, y, b, { ikon: 'saiz', tajuk: 'Pasang widget', isi: '', sumber: '', blok: [{ jenis: 'langkah', senarai: ['Pasang app percuma Scriptable dari App Store.', 'Tekan Salin skrip. Buka Scriptable, tekan +, tampal, dan namakan PixelMe.', 'Balik ke sini dan tekan Sambung.'] }, { jenis: 'pilih2', kiri: [null, 'Salin skrip'], kanan: [null, 'Sambung'] }] }, { mod: 'solo', nama: 'berdiri', frame: 0 }, []);

// ---------- Widget ----------
type Keadaan = 'kerja' | 'fikir' | 'allow' | 'siap' | 'putus' | 'jawapan';
const W: Record<Keadaan, IsiWidget> = {
  kerja: { kad: { ikon: 'kerja', tajuk: 'Sedang buat', isi: 'Baiki borang log masuk', sumber: 'Claude Code · sejak 10:38' }, a: TAIP, pendek: 'Sedang buat', app: 'Claude Code', n: 3 },
  fikir: { kad: { ikon: 'fikir', tajuk: 'Sedang fikir', isi: 'Ringkaskan nota minggu 10', sumber: 'ChatGPT · sejak 10:41' }, a: BERFIKIR, pendek: 'Sedang fikir', app: 'ChatGPT', n: 1 },
  allow: { kad: { ikon: 'kebenaran', tajuk: 'Perlukan kebenaran', isi: 'Codex nak jalankan arahan: npm install', sumber: '', blok: [{ jenis: 'pilih2', kiri: ['siap', 'Benarkan'], kanan: ['tutup', 'Tak'] }] }, a: JAM, pendek: 'Perlu izin', app: 'Codex', n: 2 },
  jawapan: { kad: { ikon: 'jawapan', tajuk: 'Perlukan jawapan', isi: 'Nak guna tema cerah atau gelap?', sumber: 'Claude Code · ketik untuk jawab' }, a: JAM, pendek: 'Ada soalan', app: 'Claude Code', n: 1 },
  siap: { kad: { ikon: 'siap', tajuk: 'Siap!', isi: 'Borang log masuk dah dibaiki dan 12 ujian lulus.', sumber: 'Claude Code · 10:42' }, a: GEMBIRA, pendek: 'Siap!', app: 'Claude Code', n: 0 },
  putus: { kad: { ikon: 'laptop_putus', tajuk: 'Laptop terputus', isi: 'Kali terakhir disambung 10:42.', sumber: '' }, a: { mod: 'solo', nama: 'berdiri', frame: 0 }, pendek: 'Terputus', app: 'sejak 10:42', n: 0 },
};
const widget = (x: number, y: number, saiz: SaizWidget, k: Keadaan, baris: BarisSenarai[] = []) => di(x, y, () => lukisWidget(p, h, saiz, W[k], { jumlah: baris.length, baris }, 12.5));
const widgetKecil = (x: number, y: number, k: Keadaan) => widget(x, y, 'kecil', k), widgetSederhana = (x: number, y: number, k: Keadaan) => widget(x, y, 'sederhana', k), widgetKunci = (x: number, y: number, k: Keadaan) => widget(x, y, 'kunci', k);
const widgetBesar = (x: number, y: number) => widget(x, y, 'besar', 'kerja', [KERJA, FIKIR, LATAR]);

// ---------- iOS ----------
function ikonLain(s: HTMLDivElement, x: number, y: number): void { el(s, x, y, 60, 60, { background: 'rgba(255,255,255,.34)', borderRadius: '15px' }); el(s, x + 12, y + 67, 36, 6, { background: 'rgba(255,255,255,.4)', borderRadius: '3px' }); }
function skrinUtama(x: number, y: number, b: boolean): void {
  const s = skrin(x, y, 'linear-gradient(160deg,#A9BCE8 0%,#7E94CF 45%,#5B6FB0 100%)', b); bar(s, true, b);
  const nama = (ax: number, ay: number, t: string) => el(s, ax - 14, ay, 88, 16, { font: '500 12px/16px "Segoe UI Variable Text","Segoe UI"', textAlign: 'center', color: '#FFFFFF' }, t, 'ios');
  widgetSederhana(x + 26, y + 70, 'kerja'); nama(165, 232, 'Scriptable');
  widgetKecil(x + 26, y + 268, 'kerja'); nama(75, 430, 'Scriptable');
  for (const [ax, ay] of [[212, 270], [302, 270], [212, 366], [302, 366], [28, 468], [120, 468], [212, 468], [302, 468], [28, 562], [120, 562], [302, 562]] as const) ikonLain(s, ax, ay);
  ikonApp(x + 212, y + 562, 60, 15); nama(212, 627, 'PixelMe');
  el(s, 258, 554, 22, 22, { background: '#FF3B30', borderRadius: '11px', font: '600 13px/22px "Segoe UI Variable Text","Segoe UI"', textAlign: 'center', color: '#FFFFFF', zIndex: 2 }, '1', 'ios');
  el(s, 14, 736, 362, 88, { background: 'rgba(255,255,255,.28)', borderRadius: '34px' }); for (const ax of [28, 120, 212, 302]) el(s, ax, 750, 60, 60, { background: 'rgba(255,255,255,.5)', borderRadius: '15px' });
  garisRumah(s, true);
}
function notis(s: HTMLDivElement, x: number, y: number, t: number, tajuk: string, isi: string, masa: string): void {
  const k = el(s, 10, t, 370, 0, { background: 'rgba(238,241,250,.88)', borderRadius: '24px', padding: '13px 16px 14px 64px', minHeight: '66px' }, `<b style="font:600 15px/20px 'Segoe UI Variable Text','Segoe UI';color:#15171F;display:block">${tajuk}</b><i style="font:400 15px/20px 'Segoe UI Variable Text','Segoe UI';color:#15171F;display:block;white-space:normal">${isi}</i>`, 'ios');
  el(k, 270, 13, 84, 18, { font: '400 13px/18px "Segoe UI Variable Text","Segoe UI"', color: '#5B647C', textAlign: 'right' }, masa, 'ios'); ikonApp(x + 24, y + t + 14, 38, 9);
}
const MALAM = 'linear-gradient(170deg,#5E74B8 0%,#3E5191 42%,#27335F 100%)';
function kunci(s: HTMLDivElement, x: number, y: number, k: Keadaan): void {
  el(s, 0, 62, 390, 26, { font: '600 20px/26px "Segoe UI Variable Text","Segoe UI"', color: '#FFFFFF', textAlign: 'center' }, 'Jumaat, 25 Disember', 'ios');
  el(s, 0, 80, 390, 100, { font: '600 92px/100px "Segoe UI Variable Display","Segoe UI"', color: '#FFFFFF', textAlign: 'center', letterSpacing: '-2px' }, '10:42', 'ios');
  widgetKunci(x + 26, y + 190, k);
  for (const ax of [206, 288]) el(s, ax, 192, 72, 72, { background: 'rgba(255,255,255,.14)', borderRadius: '36px' });
  for (const ax of [46, 294]) el(s, ax, 756, 50, 50, { background: 'rgba(255,255,255,.18)', borderRadius: '25px' });
}
function skrinNotis(x: number, y: number, b: boolean): void {
  const s = skrin(x, y, MALAM, b); bar(s, true, b, false); kunci(s, x, y, 'allow');
  notis(s, x, y, 420, 'Perlukan kebenaran', 'Codex nak jalankan arahan: npm install<br>portfolio · terminal', 'sekarang');
  notis(s, x, y, 515, 'Siap!', 'Borang log masuk dah dibaiki dan 12 ujian lulus.<br>Claude Code · projek-web · VS Code', '3 min lalu');
  notis(s, x, y, 630, 'Siap!', 'Jawapan untuk "Ringkaskan nota minggu 10" dah siap.<br>ChatGPT · browser', '12 min lalu');
  garisRumah(s, true);
}
function skrinLangsung(x: number, y: number, b: boolean): void {
  const s = skrin(x, y, MALAM, b); bar(s, true, b, false); kunci(s, x, y, 'allow');
  const langsung = (ly: number, k: Keadaan, sumber: string): void => {
    const e = el(s, 10, ly, 370, 158, { background: TEL.dinding, borderRadius: '26px', overflow: 'hidden' }), w = W[k], berdiri = w.a.nama === 'jam'; el(e, 0, 134, 370, 40, { background: TEL.lantai, borderTop: '2px solid #B4BCCD' });
    di(x + 10, y + ly, () => { avatar(p, h, w.a, berdiri ? 1 : -5, 74 - 85 * 2 / 3, TEL.zAvatar.widget); const kx = berdiri ? 50 : 66; kad(p, { ...w.kad, sumber }, kx, 7, 179 - kx, { gaya: 'widget', sisi: 14 }); });
  };
  langsung(338, 'allow', ''); langsung(504, 'kerja', 'Claude Code · 04:12');
  notis(s, x, y, 670, 'Siap!', 'Codex: halaman portfolio dah dikemas kini.', '9 min lalu');
  garisRumah(s, true);
}

// ---------- Helaian ----------
const mulaHelaian = (w: number, t: number, tajuk: string, sub: string) => { const siap = p.mula(w, t, sf); document.body.style.background = '#E6EBF6'; tulis(tajuk, 'r-tajuk', 24, 16); tulis(sub, 'r-sub', 24, 54); return siap; };
const label = (x: number, y: number, a: string, b: string, w = 414) => { tulis(a, 'r-h', x, y); tulis(b, 'r-k', x, y + 21, w); };
const satu: Record<string, (x: number, y: number, b: boolean) => void> = { s1: skrinUtama, s2: skrinNotis, s3: appKerja, s4: appAllow, s5: appJawapan, s6: appSiap, s7: skrinKamera, s8: skrinSafari, s9: appNotis, s10: appWidget };
if (satu[mod]) { const siap = p.mula(392, 844, sf); satu[mod](0, 0, false); siap(); }
else if (mod === '1') {
  const siap = mulaHelaian(1336, 1020, 'PixelMe di iPhone 14: luar app', 'Skrin 390 × 844 pt (1170 × 2532 piksel). Avatar dan kepingan piksel dilukis terus daripada data projek. Kotak kelabu ialah app lain.');
  label(36, 86, '1. Widget di Home Screen', 'iOS kemas kini ikut masanya sendiri, biasanya 15 hingga 60 minit.'); skrinUtama(36, 144, true);
  label(472, 86, '2. Tarik notifikasi ke bawah', 'Avatar dalam widget skrin kunci. Notifikasi sampai serta-merta.'); skrinNotis(472, 144, true);
  label(908, 86, '3. Pilihan berbayar: Live Activity', 'Avatar berwarna dan butang Benarkan dalam notifikasi. US$99 setahun.'); skrinLangsung(908, 144, true);
  siap();
} else if (mod === '2') {
  const siap = mulaHelaian(1772, 1020, 'PixelMe di iPhone 14: dalam app', 'App web PixelMe, dibuka dari ikon di Home Screen atau dari notifikasi. Satu skrin sahaja: bubble, avatar, senarai.');
  label(36, 86, '4. AI sedang bekerja', 'Avatar bergerak terus selagi app dibuka.'); appKerja(36, 144, true);
  label(472, 86, '5. Perlukan kebenaran', 'Benarkan, Tak, atau tulis arahan lain. Laptop terus sambung.'); appAllow(472, 144, true);
  label(908, 86, '6. Perlukan jawapan (mod couple)', 'Pilih satu, atau tulis jawapan sendiri.'); appJawapan(908, 144, true);
  label(1344, 86, '7. Siap, dan beri maklum balas', 'Tulis pembetulan. AI di laptop terus buat.'); appSiap(1344, 144, true);
  siap();
} else if (mod === '4') {
  const siap = mulaHelaian(1772, 1020, 'PixelMe di iPhone 14: cara sambung', 'Sekali sahaja. Selepas ini telefon dan laptop berhubung sendiri selagi dua-dua ada internet.');
  label(36, 86, '17. Imbas QR', 'Di laptop: klik kanan avatar, Sambung telefon.'); skrinKamera(36, 144, true);
  label(472, 86, '18. Tambah ke Home Screen', 'Halaman ini dibuka dalam Safari.'); skrinSafari(472, 144, true);
  label(908, 86, '19. Hidupkan notifikasi', 'Dibuka dari ikon PixelMe. iOS tanya izin sekali.'); appNotis(908, 144, true);
  label(1344, 86, '20. Pasang widget', 'Skrip itu tiada kata laluan di dalamnya.'); appWidget(1344, 144, true);
  siap();
} else {
  const siap = mulaHelaian(1340, 1096, 'PixelMe di iPhone 14: widget, sambungan dan kepingan', 'Saiz widget rasmi untuk skrin 390 × 844: kecil 158 × 158, sederhana 338 × 158, besar 338 × 354, skrin kunci 160 × 72.');
  const LANGIT = 'linear-gradient(170deg,#93A8DE 0%,#6A80BF 60%,#5468AB 100%)', cerah = (x: number, y: number, a: string, b: string) => { tulis(a, 'r-h cerah', x, y); tulis(b, 'r-k putih', x, y + 21); };
  el(bawah, 24, 84, 736, 852, { background: LANGIT, borderRadius: '14px' });
  cerah(40, 96, '8. Widget kecil', 'Ketik untuk buka dan jawab.'); (['kerja', 'fikir', 'allow', 'putus'] as const).forEach((k, i) => widgetKecil(40 + (i % 2) * 176, 142 + (i >> 1) * 174, k));
  cerah(406, 96, '9. Widget sederhana', 'Benarkan dan Tak boleh ditekan terus. Butang bulat: kemas kini.'); (['kerja', 'allow', 'jawapan', 'siap'] as const).forEach((k, i) => widgetSederhana(406, 142 + i * 174, k));
  cerah(40, 506, '10. Widget besar', 'Bersama senarai belum selesai.'); widgetBesar(40, 552);
  el(bawah, 24, 952, 736, 124, { background: MALAM, borderRadius: '14px' }); cerah(40, 962, '11. Widget skrin kunci', ''); tulis('Nampak bila tarik notifikasi ke bawah. iOS buang semua warna di sini.', 'r-k putih', 216, 965);
  (['kerja', 'allow', 'fikir'] as const).forEach((k, i) => widgetKunci(48 + i * 236, 994, k));
  // Di laptop
  const px = 776;
  label(px, 86, '12. Di laptop: menu', 'Satu baris baru.'); di(px, 132, () => {
    p.gambar(petak('bingkai', 126, 116), 0, 0);
    ([['hati', 'Tukar ke mod couple'], ['senarai', 'Senarai tugas'], ['loceng', 'Tetapan notifikasi'], ['telefon', 'Sambung telefon']] as const).forEach(([i, t], n) => { const y = 5 + n * 17; if (n === 3) p.gambar(petak('sorot', 118, 17), 4, y); p.gambar(imej(i), 7, y + 3); p.teks(t, 't-isi', 23, y, 96, 17); });
    p.gambar(peta('saiz'), 7, 76); p.teks('Saiz avatar', 't-isi', 23, 73, 56, 17); (['K', 'S', 'B'] as const).forEach((s, i) => { p.gambar(petak(s === 'S' ? 'cip_pilih' : 'cip', 12, 13), 80 + i * 13, 75); p.teks(s, s === 'S' ? 't-cip pilih' : 't-cip', 80 + i * 13, 75, 12, 13); });
    p.titik(6, 91, 114); p.gambar(peta('tutup'), 7, 97); p.teks('Tutup PixelMe', 't-isi', 23, 94, 96, 17);
  });
  label(px, 384, '13. Di laptop: sambung telefon', 'Imbas sekali sahaja. Kod contoh.'); panelQr(px, 430);
  label(1052, 86, '14. Di laptop: tetapan', 'Satu seksyen baru: Telefon.'); di(1052, 132, () => {
    const R = ['Notifikasi', '#Beritahu saya bila', 'Tugas siap', 'Perlukan kebenaran', 'Perlukan jawapan', 'Ada ralat', '#Daripada', 'Claude Code', 'Codex', 'Claude chat', 'ChatGPT', '#Telefon', 'Hantar ke telefon', 'Jawab dari telefon', '#Lain-lain', 'Muncul sendiri bila buka app AI'];
    const w = 136, t = 19 + R.reduce((n, r) => n + (r[0] === '#' ? 11 : 13), 0) + 4; p.gambar(petak('panel_kepala', w, 15), 0, 0); p.gambar(petak('panel_badan', w, t - 15), 0, 15); p.teks('Tetapan notifikasi', 't-kepala', 6, 1, w - 12, 13);
    let y = 19; for (const r of R) { if (r[0] === '#') { p.titik(6, y + 1, w - 12); p.teks(r.slice(1), 't-seksyen', 7, y + 3, w - 14, 7); y += 11; } else { p.teks(r, 't-isi', 7, y, 104, 13); p.gambar(peta('suis_on'), 112, y + 2); y += 13; } }
  });
  label(1052, 596, '15. Di laptop: dah disambung', 'Panel yang sama selepas telefon disambung.'); di(1052, 642, () => {
    const w = 136; p.gambar(petak('panel_kepala', w, 15), 0, 0); p.gambar(petak('panel_badan', w, 50), 0, 15); p.teks('Telefon', 't-kepala', 6, 1, w - 12, 13);
    p.gambar(imej('telefon'), 7, 22); p.teks('iPhone disambung', 't-isi', 23, 19, 106, 9); p.teks('Kali terakhir dilihat: sekarang', 't-sumber', 23, 28, 106, 7);
    butang(p, 7, 41, 63, 18, 'Hantar ujian', null, true, false); butang(p, 73, 41, 56, 18, 'Putuskan', null, false, false);
  });
  tulis('16. Kepingan baru', 'r-h', 776, 800); (['telefon', 'laptop', 'laptop_putus', 'segar', 'buka'] as const).forEach((k, i) => { const x = 776 + i * 80; di(x, 832, () => p.gambar(imej(k), 0, 0)); tulis(k.replace('_', ' '), 'r-angka', x, 860); });
  di(1174, 822, () => { butang(p, 0, 0, 18, 18, '', null, true); p.gambar(imej('hantar'), 5, 4); }); tulis('hantar', 'r-angka', 1174, 860); ikonApp(1250, 812, 60, 15); tulis('ikon app', 'r-angka', 1258, 876);
  siap();
}
document.title = 'sedia';
