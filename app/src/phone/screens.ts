// Susun atur skrin app. Dikongsi oleh app web dan gambar rujukan. Widget: widget.ts.
import TEL from '../../data/phone.json';
import { masa } from '../brain/text.ts';
import type { Senarai } from '../types.ts';
import { T } from '../language.ts';
import type { Papan } from '../renderer/base.ts';
import { avatar, butang, cip, kad, senarai, suisBahasa, ukur, type Aksi, type Helaian, type Ikon, type Kad, type Sentuh } from './draw.ts';
import type { JenisKad } from './messages.ts';

export const DUDUK: ReadonlySet<string> = new Set(['fikir', 'tulis', 'taip']);
/** Lajur pertama dan terakhir yang diisi avatar, dalam piksel art. */
export const siluet = (a: Aksi): [number, number] => (a.mod === 'couple' ? [19, DUDUK.has(a.nama) ? 166 : 93] : DUDUK.has(a.nama) ? [19, 90] : [19, 55]);
const lantai = (p: Papan, y: number, w: number, h: number) => { p.segi('#B4BCCD', 0, y, w, 1); p.segi(TEL.lantai, 0, y + 1, w, h - y - 1); };

export interface IsiApp {
  kad: Kad | null; /** null: skrin sebelum disambung, tanpa cip dan senarai. */ senarai: Senarai | null; ada: boolean;
  /** Menentukan kedudukan. */ a: Aksi; /** Bingkai semasa. */ bingkai?: () => Aksi;
  /** u. `atas`: beza ruang atas berbanding skrin penuh iPhone 14. */ lebar: number; tinggi: number; atas?: number; anjak?: number;
  /** Butang Widget di atas. */ widget?: boolean; /** Suis bahasa di atas. */ suis?: boolean; /** Bilangan pada butang Sesi Aktif. Tiada: butang itu tak dilukis. */ sesi?: number; /** Untuk membaca: utamakan kotak teks yang besar. */ luas?: boolean;
  /** Dibuka oleh Scriptable, yang meletak butang × dan Kongsi di kedua-dua penjuru atas. */ scriptable?: boolean;
  sentuh?: Sentuh; lantai?: (y: number) => void;
}
/** Kotak teks tak mengecil lebih daripada enam baris selagi ada ruang lain yang boleh dikurangkan. */
const BACA = 63;
/** Susun supaya semuanya muat pada satu skrin: kotak teks mengecil, senarai jadi pendek, avatar mengecil, senarai jadi satu bar, dan akhirnya avatar disorok.
    shortcut: kad soalan yang sangat panjang masih memanjangkan halaman, tukar kepada kad yang boleh ditatal kalau itu berlaku.
    Pulangkan tinggi dalam u, sekurang-kurangnya `tinggi`. */
export function skrinApp(p: Papan, h: Helaian, o: IsiApp): number {
  const s = o.senarai, y0 = o.atas ?? 0, w = o.lebar - 16, [k0, k1] = siluet(o.a);
  const b0 = o.kad?.blok?.[0], kotak = b0?.jenis === 'arahan' && b0.tinggi ? { ...b0, tinggi: b0.tinggi } : null;
  // Tanpa kad, 47u di atas avatar hanyalah ruang kosong.
  const asal = o.kad ? kad(p, o.kad, 8, 0, w, { ukur: true }) : 47;
  let kiri = o.lebar - 5; // tepi kiri cip yang terakhir dilukis, ditambah jarak 3
  if (s) {
    const kata = o.ada ? T('Disambung') : T('Terputus'), kanan = cip(p, o.scriptable ? Math.round((o.lebar + ukur(p, kata, 'f-sumber').w + 23) / 2) : o.lebar - 8, y0 + 26, o.ada ? 'laptop' : 'laptop_putus', kata) - 4;
    if (o.widget) { kiri = cip(p, kanan, y0 + 26, 'saiz', 'Widget'); o.sentuh?.('widget', kiri, y0 + 23, kanan - kiri, 23); }
  }
  if (o.suis) { kiri -= 29; suisBahasa(p, kiri, y0 + 26, 26, 17); o.sentuh?.('bahasa', kiri, y0 + 23, 26, 23); }
  // Telefon yang lebih sempit daripada iPhone 14: suis dan cip didahulukan daripada nama app.
  if (!o.scriptable && 8 + ukur(p, 'PixelMe', 'f-app').w < kiri) p.teks('PixelMe', 'f-app', 8, y0 + 26, 0, 17);
  if (o.sesi !== undefined) { butang(p, 8, y0 + 48, w, 22, `${T('Sesi Aktif')} (${o.sesi})`, 'senarai', false); o.sentuh?.('sesi', 8, y0 + 48, w, 22); }
  const atas = y0 + (o.sesi === undefined ? 48 : 75), boleh = !o.kad ? 47 : kotak && !o.luas ? Math.max(0, kotak.tinggi - BACA) : 0;
  const n = s?.baris.length ?? 0, penuh = TEL.zAvatar[o.a.mod], tinggiSenarai = (r: number) => (!s ? 0 : r < 0 ? 15 : r ? 20 + r * 24 + (s.jumlah > r ? 9 : 0) : 48);
  /** Dari bawah kad ke bahagian atas senarai. */
  const kaki = (z: number) => (z ? 8 - Math.floor(5 * z / 6) + 85 * z / 6 : 0), ySenarai = (r: number) => o.tinggi - (s ? 20 : 0) - tinggiSenarai(r), ruang = ([r, z]: readonly [number, number]) => ySenarai(r) - atas - kaki(z) - 8;
  /** [baris senarai, atau -1 untuk bar; z avatar, atau 0 untuk tiada] */
  const cuba: [number, number][] = [...Array.from({ length: Math.max(n, 1) }, (_, i): [number, number] => [n - i, penuh]), [Math.min(n, 1), penuh - 2], [-1, penuh - 2], [-1, 0]];
  const pilih = cuba.find((x) => asal - boleh <= ruang(x)) ?? cuba.at(-1)!, [r, z] = pilih, lebih = Math.max(0, asal - ruang(pilih));
  let isi = o.kad, t = asal;
  if (!isi) t = Math.max(0, asal - lebih); else if (kotak && lebih) { const kurang = Math.min(Math.ceil(lebih), Math.max(0, kotak.tinggi - 21)); isi = { ...isi, blok: [{ ...kotak, tinggi: kotak.tinggi - kurang }, ...isi.blok!.slice(1)] }; t = asal - kurang; }
  const anjak = Math.max(0, Math.min(o.anjak ?? 0, ruang(pilih) - t)), yk = atas + anjak, art = z / 6, ax = Math.round((o.lebar / 2 - (k0 + k1) / 2 * art) * 3) / 3;
  if (isi) kad(p, isi, 8, yk, w, { ...(z ? { ekor: ax + 36 * art } : {}), ...(o.sentuh ? { sentuh: o.sentuh } : {}) });
  const yl = Math.max(ySenarai(r), yk + t + kaki(z) + 8), tinggi = Math.max(o.tinggi, s ? yl + tinggiSenarai(r) + 20 : yl), yLantai = z ? yk + t + kaki(z) - 7 : yl - 8;
  if (o.lantai) o.lantai(yLantai); else lantai(p, yLantai, o.lebar, tinggi);
  if (z) avatar(p, h, o.bingkai ?? o.a, ax, yk + t + 8 - Math.floor(5 * art), z);
  if (s) senarai(p, s.baris.slice(0, Math.max(r, 0)), s.jumlah, 8, yl, w, r < 0);
  return tinggi;
}

const IKON: Record<JenisKad, Ikon> = { kebenaran: 'kebenaran', jawapan: 'jawapan', plan: 'jawapan', siap: 'siap', ralat: 'ralat', kerja: 'kerja', fikir: 'fikir' };
export const ikonKad = (j: JenisKad): Ikon => IKON[j];
export const jam = (ms: number): string => { const d = new Date(ms); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const lalu = (ms: number): string => (ms < 60_000 ? T('baru saja') : T('{masa} lalu', { masa: masa(ms) }));
