// Rupa widget iPhone: kad licin di atas latar bergradien. Hanya avatar dan ikon yang piksel. Dilukis oleh laptop. Koordinat dalam u, 1u = 2 pt.
import TEL from '../../data/phone.json';
import { NAMA_APP } from '../brain/text.ts';
import type { BarisSenarai, Keadaan, Mod, Senarai } from '../types.ts';
import { T, type Bahasa, type Teks } from '../language.ts';
import { peta, type Papan } from '../renderer/base.ts';
import { avatar, imej, satuWarna, ukur, type Aksi, type Helaian, type Ikon, type Kad } from './draw.ts';
import type { JenisKad, KadTelefon, KotakWidget, SaizWidget } from './messages.ts';
import { DUDUK, ikonKad, jam, siluet } from './screens.ts';

export interface DataWidget { bahasa: Bahasa; mod: Mod; k: Keadaan; kad: KadTelefon | null; senarai: { jumlah: number; baris: BarisSenarai[] }; masa: number }
export interface IsiWidget { kad: Kad; a: Aksi; pendek: string; app: string; n: number; id?: string }
type Kotak = Omit<KotakWidget, 'id'>;

const PENDEK: Record<JenisKad, Teks> = { kebenaran: 'Perlu izin', jawapan: 'Ada soalan', plan: 'Ada plan', siap: 'Siap!', ralat: 'Ada ralat', kerja: 'Sedang buat', fikir: 'Sedang fikir' };
/** Satu bingkai yang paling jelas bagi setiap keadaan, sebab widget tak bergerak. */
const POSE: Record<JenisKad, [Aksi['nama'], number]> = { kebenaran: ['jam', 3], jawapan: ['jam', 3], plan: ['jam', 3], siap: ['taip', 5], ralat: ['berdiri', 0], kerja: ['taip', 1], fikir: ['fikir', 4] };
/** Latar atas dan bawah. Warna memberitahu keadaan sebelum teks dibaca. */
const TENANG = ['#F6F8FD', '#D9E0F0'] as const, KUNING = ['#FFF9EA', '#FBDF9F'] as const, BIRU = ['#F1F5FF', '#C6D5FA'] as const;
const LATAR: Partial<Record<Ikon, readonly [string, string]>> = { kebenaran: KUNING, jawapan: KUNING, siap: ['#F1FCF5', '#BDE9CD'], ralat: ['#FFF4F2', '#F9C9C3'], kerja: BIRU, fikir: BIRU };
const BARIS = 18, TEPI = 8;

const lebar = (a: Aksi) => a.mod === 'couple' || DUDUK.has(a.nama);
/** Kedudukan avatar dan kad. `bawah`: hujung bawah kad. Widget besar mengekalkan ruang tiga baris, jadi susunannya tak melompat bila senarai berubah. */
function susun(k: SaizWidget, a: Aksi, baris: number): { z: number; kiri: number; kx: number; w: number; bawah: number } {
  const z = k === 'besar' && baris < 4 && a.mod === 'solo' ? 5 : TEL.zAvatar.widget, [k0, k1] = siluet(a), kiri = lebar(a) ? 5 : 13, kx = Math.round(kiri + (k1 - k0) * z / 6 + (lebar(a) ? 9 : 11));
  return { z, kiri: kiri - k0 * z / 6, kx, w: 164 - kx, bawah: k === 'besar' && baris < 4 ? 74 + BARIS : 74 };
}

export function isiWidget(p: Papan, d: DataWidget, saiz: SaizWidget): IsiWidget {
  const k = d.kad, n = d.senarai.jumlah;
  if (!k) return { kad: { ikon: 'senarai', tajuk: 'PixelMe', isi: T('Tiada tugas tertunggak.'), sumber: T('Dikemas kini {jam}', { jam: jam(d.masa) }) }, a: { mod: d.mod, nama: 'berdiri', frame: 0 }, pendek: T('Relaks'), app: jam(d.masa), n };
  // Pasangan yang duduk selebar 99u, jadi tak muat di sebelah kad widget. Mod couple berdiri.
  const [nama, frame]: [Aksi['nama'], number] = d.mod === 'couple' && DUDUK.has(POSE[k.jenis][0]) ? ['berdiri', 0] : POSE[k.jenis], app = NAMA_APP[k.app], isi = k.arahan ? `${k.isi} ${k.arahan}` : k.isi;
  const asas = { a: { mod: d.mod, nama, frame }, pendek: T(PENDEK[k.jenis]), app, n }, kd: Kad = { ikon: ikonKad(k.jenis), tajuk: k.tajuk, isi, sumber: `${app} · ${k.jenis === 'siap' || k.jenis === 'ralat' ? jam(k.sejak) : T('sejak {jam}', { jam: jam(k.sejak) })}` };
  if (k.jenis === 'jawapan') return { ...asas, kad: { ...kd, sumber: `${app} · ${T('ketik untuk jawab')}` } };
  if (k.jenis !== 'kebenaran' && k.jenis !== 'plan') return { ...asas, kad: kd };
  if (k.boleh !== 'jawab') return { ...asas, kad: { ...kd, sumber: k.boleh === 'buka' ? `${app} · ${T('ketik untuk buka')}` : T('Jawab di laptop.') } };
  // Allow hanya kalau seluruh arahan betul-betul boleh dibaca dalam dua baris widget.
  const muat = k.jenis === 'kebenaran' && k.penuh && !/\n|\t| {2}/.test(k.arahan) && ukur(p, isi, 't-isi semua', susun(saiz, asas.a, d.senarai.baris.length).w - 2 * TEPI).h <= 18;
  return { ...asas, id: k.id, kad: { ...kd, sumber: '', blok: [muat ? { jenis: 'pilih2', kiri: ['siap', T('Benarkan')], kanan: ['tutup', T('Tak')] } : { jenis: 'butang', teks: T('Buka') }] } };
}
export const isiPutus = (mod: Mod, ms: number): IsiWidget => ({ kad: { ikon: 'laptop_putus', tajuk: T('Laptop terputus'), isi: T('Kali terakhir disambung {jam}.', { jam: jam(ms) }), sumber: '' }, a: { mod, nama: 'berdiri', frame: 0 }, pendek: T('Terputus'), app: T('sejak {jam}', { jam: jam(ms) }), n: 0 });

/** Segi empat bersudut licin. `ekor`: jarak ekor di sebelah kiri dari atas. */
function bulat(p: Papan, x: number, y: number, w: number, h: number, r: number, warna: string | readonly [string, string], o: { bayang?: boolean; ekor?: number } = {}): void {
  p.licin(x, y, (g) => {
    if (typeof warna === 'string') g.fillStyle = warna; else { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, warna[0]); c.addColorStop(1, warna[1]); g.fillStyle = c; }
    if (o.bayang) { g.shadowColor = 'rgba(39, 51, 95, .16)'; g.shadowBlur = 7 * p.Z; g.shadowOffsetY = 2 * p.Z; } // bayang kanvas tak ikut scale
    g.beginPath(); g.roundRect(0, 0, w, h, r);
    if (o.ekor !== undefined) { const t = o.ekor; g.moveTo(1, t + 6); g.quadraticCurveTo(-2, t + 2, -6, t + 1); g.quadraticCurveTo(-2, t - 1, 1, t - 5); }
    g.fill();
  });
}
function butang(p: Papan, x: number, y: number, w: number, teks: string, ikon: Ikon | null, utama: boolean): void {
  const gaya = utama ? 'w-butang' : 'w-butang gelap', l = ukur(p, teks, gaya).w, x0 = x + (w - l - (ikon ? 14 : 0)) / 2;
  bulat(p, x, y, w, 17, 8.5, utama ? ['#5B7CCB', '#4460A5'] : '#EDF0F7'); if (ikon) p.gambar(imej(ikon), Math.round(x0), y + 3); p.teks(teks, gaya, x0 + (ikon ? 14 : 0), y, l + 1, 17);
}

/** Lukis satu widget. Pulangkan kawasan butang dalam pt. `sudut`: untuk gambar rujukan sahaja, sebab iOS memotong sudut widget sendiri. */
export function lukisWidget(p: Papan, h: Helaian, k: SaizWidget, w: IsiWidget, senarai: Senarai, sudut = 0): Kotak[] {
  const [lp, tp] = TEL.widget[k] as [number, number], L = lp / 2, H = tp / 2, kotak: Kotak[] = [];
  if (k === 'kunci') {
    // iPhone 14 sebenar memotong kira-kira 4 pt di tepi gambar ini, jadi semuanya duduk 6 pt ke dalam.
    avatar(p, h, w.a, -3, 7, TEL.zAvatar.kunci, satuWarna);
    const tx = lebar(w.a) ? 29 : 17, tl = 77 - tx; p.teks(w.app, 'k-tajuk', tx, 5, tl, 9); p.teks(w.pendek, 'k-isi', tx, 14, tl, 8); p.teks(w.n ? T('{n} belum selesai', { n: w.n }) : T('Tiada tugas'), 'k-isi', tx, 22, tl, 8);
    return kotak;
  }
  bulat(p, 0, 0, L, H, sudut, LATAR[w.kad.ikon] ?? TENANG);
  const [k0, k1] = siluet(w.a);
  if (k === 'kecil') {
    p.gambar(imej(w.kad.ikon), 6, 7); p.teks(w.pendek, 'w-butang gelap', 20, 5, w.n ? 45 : 54, 9); p.teks(w.app, 't-sumber', 20, 13, 50, 7);
    avatar(p, h, w.a, Math.round((39.5 - (k0 + k1) / 3) * 3) / 3, 74 - 85 * 2 / 3, TEL.zAvatar.widget);
    if (w.n) { bulat(p, 66, 5, 10, 10, 5, '#E5484D'); p.teks(String(w.n), 't-lencana', 66, 5, 10, 10); }
    return kotak;
  }
  const s = susun(k, w.a, senarai.baris.length), x = s.kx + TEPI, dalam = s.w - 2 * TEPI, blok = w.kad.blok?.[0];
  avatar(p, h, w.a, s.kiri, s.bawah - 1 - 85 * s.z / 6, s.z);
  bulat(p, s.kx, 5, s.w, s.bawah - 5, 9, '#FFFFFF', { bayang: true, ekor: 21 });
  p.gambar(imej(w.kad.ikon), x, 12); p.teks(w.kad.tajuk, 't-tajuk', x + 15, 12, dalam - 15, 11);
  const baris = blok ? 2 : s.bawah > 74 ? 5 : 3; p.teks(w.kad.isi, `t-isi blok${blok ? ' dua' : baris === 5 ? ' lima' : ''}`, x, 26, dalam, baris * 9);
  const yb = s.bawah - 7 - 17;
  if (blok?.jenis === 'pilih2') {
    // Sama lebar, kecuali perkataan di kiri perlukan lebih ruang. 14: ikon.
    const semua = dalam - 4, [kiri, kanan] = [blok.kiri, blok.kanan].map((b) => ukur(p, b[1], 'w-butang').w + 14) as [number, number], l1 = Math.max(Math.floor(semua / 2), kiri + Math.min(9, Math.floor((semua - kiri - kanan) / 2))), l2 = semua - l1;
    ([[x, l1, blok.kiri, 'allow'], [x + dalam - l2, l2, blok.kanan, 'tak']] as const).forEach(([bx, l, [ikon, teks], buat]) => { butang(p, bx, yb, l, teks, ikon, buat === 'allow'); kotak.push({ x: bx * 2, y: yb * 2, w: l * 2, h: 34, buat }); });
  } else if (blok?.jenis === 'butang') butang(p, x, yb, dalam, blok.teks, null, true);
  else {
    const sumber = ukur(p, w.kad.sumber, 't-sumber').w > dalam ? w.kad.sumber.split(' · ').at(-1)! : w.kad.sumber; p.teks(sumber.charAt(0).toUpperCase() + sumber.slice(1), 't-sumber', x, s.bawah - 15, dalam, 8);
    // Gambar "Terputus" dipapar tanpa kawasan tekan, jadi butang tak dilukis di situ.
    if (w.kad.ikon !== 'laptop_putus') {
      const lebarCip = (t: string) => (t ? ukur(p, t, 't-cip').w + 20 : 15), penuh = w.n === 1 ? T('1 tugas') : T('{n} tugas', { n: w.n }), t = k === 'besar' || !w.n ? '' : lebarCip(penuh) <= s.kx - 7 ? penuh : String(w.n), l = lebarCip(t);
      bulat(p, 5, 5, l, 15, 7.5, 'rgba(255, 255, 255, .8)'); p.gambar(imej('segar'), 7, 7); if (t) p.teks(t, 't-cip', 20, 5, l - 19, 15); kotak.push({ x: 4, y: 4, w: l * 2 + 12, h: 38, buat: 'segar' });
    }
  }
  if (k === 'besar') {
    const y = s.bawah + 5, baris = senarai.baris.slice(0, 4), n = baris.length, lagi = senarai.jumlah - n;
    bulat(p, 5, y, 159, H - 5 - y, 9, '#FFFFFF', { bayang: true }); p.teks(T('Belum selesai'), 'w-butang gelap', 13, y + 6, 70, 9);
    if (lagi > 0) p.teks(T('dan {n} lagi', { n: lagi }), 't-sumber kanan', 80, y + 6, 58, 9);
    if (n) { bulat(p, 142, y + 5, 14, 11, 5.5, '#4460A5'); p.teks(String(senarai.jumlah), 't-lencana', 142, y + 5, 14, 11); }
    else { p.teks(T('Tiada tugas tertunggak.'), 't-isi', 13, y + 28, 143, 9); p.teks(T('Hantar prompt baru bila-bila masa.'), 't-sumber', 13, y + 38, 143, 8); }
    baris.forEach((b, i) => {
      const c = y + 19 + i * BARIS; p.segi('#E6EAF3', i ? 28 : 13, c, i ? 128 : 143, 0.5);
      p.gambar(peta(b.ikon), 13, c + 4); p.teks(b.tajuk, 't-isi', 28, c + 1, 128, 9); p.teks(b.keterangan, 't-sumber', 28, c + 10, 128, 7);
    });
  }
  return kotak;
}
