// UI telefon: widget dan app web. Guna Papan yang sama dengan desktop. Semua koordinat dalam u, dan 1u = 2 pt pada iPhone 14.
import M from '../../data/sprite.json';
import TEL from '../../data/phone.json';
import UI from '../../data/ui.json';
import { petaKeKanvas, selAvatar, sembilanPetak } from '../../data/drawing.js';
import { bahasa, T } from '../language.ts';
import type { BarisSenarai, DataSprite, Mod, NamaAnimasi } from '../types.ts';
import { peta, petak, type NamaPeta, type Papan } from '../renderer/base.ts';

export type Ikon = NamaPeta | keyof typeof TEL.peta;
export type Helaian = Record<string, ImageBitmap>;
export interface Aksi { mod: Mod; nama: NamaAnimasi; frame: number }
export type Blok =
  /** `tinggi` u: ruang untuk elemen HTML yang boleh diskrol, jadi teks tak dilukis di sini. */
  | { jenis: 'arahan'; teks: string; tinggi?: number }
  | { jenis: 'pilih2'; kiri: [Ikon | null, string]; kanan: [Ikon | null, string]; padam?: boolean | 'kiri' | 'kanan' }
  | { jenis: 'pilihan'; senarai: (string | [label: string, huraian: string])[]; pilih?: number | number[] }
  | { jenis: 'medan'; teks: string; baris?: number; terisi?: boolean; padam?: boolean }
  | { jenis: 'butang'; teks: string; ikon?: Ikon; padam?: boolean }
  | { jenis: 'seksyen'; teks: string }
  | { jenis: 'langkah'; senarai: string[] };
/** Kawasan yang boleh ditekan atau diisi, dalam u. */
export type Sentuh = (nama: 'kepala' | 'penuh' | 'kiri' | 'kanan' | 'medan' | 'hantar' | 'butang' | 'arahan' | 'widget' | 'sesi' | 'bahasa' | `pilihan${number}`, x: number, y: number, w: number, h: number) => void;
export interface Kad { ikon: Ikon; tajuk: string; isi: string; sumber: string; blok?: Blok[]; /** Tunjuk × di kanan tajuk. */ tutup?: boolean; /** Ikon skrin penuh di kiri ×. */ penuh?: boolean }

const data = M as unknown as DataSprite;
const cache = new Map<string, OffscreenCanvas>();
const simpan = (k: string, buat: () => OffscreenCanvas): OffscreenCanvas => { let c = cache.get(k); if (!c) cache.set(k, c = buat()); return c; };
const milikTelefon = (n: Ikon): n is keyof typeof TEL.peta => n in TEL.peta;
export const imej = (n: Ikon): OffscreenCanvas => (milikTelefon(n) ? simpan(n, () => petaKeKanvas(TEL.peta[n], UI.palet)) : peta(n));
/** Bentuk milik telefon diregang dengan sudut 4. Yang lain ikut desktop. */
export const regang = (n: Ikon, w: number, h: number): OffscreenCanvas => (n === 'butang' || milikTelefon(n) ? simpan(`${n}/${w}/${h}`, () => sembilanPetak(imej(n), 4, w, h)) : petak(n as NamaPeta, w, h));

let kotakUkur: HTMLDivElement | undefined; const ukuran = new Map<string, { w: number; h: number }>();
/** Saiz teks dalam u. Dibungkus kalau `w` u diberi. Diingat, sebab setiap ukuran memaksa browser menyusun semula halaman. Panggil hanya selepas `sediaFon`. */
export function ukur(p: Pick<Papan, 'Z' | 'sf'>, teks: string, gaya: string, w = 0): { w: number; h: number } {
  const k = p.Z / p.sf, kunci = `${k}|${w}|${gaya}|${teks}`, ada = ukuran.get(kunci); if (ada) return ada;
  if (!kotakUkur) { kotakUkur = document.createElement('div'); kotakUkur.className = 'ukur'; document.body.append(kotakUkur); }
  const e = document.createElement('span'); e.className = w ? `${gaya} blok` : gaya; e.textContent = teks; if (w) e.style.maxWidth = `${w * k}px`;
  kotakUkur.replaceChildren(e);
  const r = e.getBoundingClientRect(), u = { w: Math.ceil(r.width / k), h: Math.ceil(r.height / k - 0.01) }; if (ukuran.size > 500) ukuran.clear(); ukuran.set(kunci, u); return u;
}

/** x, y: penjuru kanvas 168 x 88 dalam u. `z`: piksel skrin bagi 1 piksel art pada skala 3. */
export function avatar(p: Papan, h: Helaian, a: Aksi | (() => Aksi), x: number, y: number, z: number, ubah?: (c: OffscreenCanvas) => OffscreenCanvas): void {
  const sel = (a: Aksi) => simpan(`sel/${a.mod}/${a.nama}/${a.frame}/${ubah ? 1 : 0}`, () => { const c = selAvatar(h, data, a.mod, a.nama, a.frame); return ubah ? ubah(c) : c; });
  p.gambar(typeof a === 'function' ? () => sel(a()) : sel(a), x, y, { Z: z * p.sf / 3 });
}

/** Bubble dengan isi bertindan. Pulangkan tinggi. `ukur`: kira tinggi sahaja, tanpa melukis. `ekor` ialah x hujung ekor dalam u. */
export function kad(p: Papan, k: Kad, x: number, y: number, w: number, o: { ekor?: number; sisi?: number; gaya?: 'app' | 'widget'; sentuh?: Sentuh; ukur?: boolean } = {}): number {
  const app = o.gaya !== 'widget', T = app ? { tajuk: 'f-tajuk', isi: 'f-isi', sumber: 'f-sumber', tt: 12, ts: 9, tepi: 8, atas: 7 } : { tajuk: 't-tajuk', isi: 't-isi', sumber: 't-sumber', tt: 10, ts: 8, tepi: 6, atas: 5 };
  const dalam = w - 2 * T.tepi, lukis: (() => void)[] = [];
  let c = y + T.atas;
  { const c0 = c; lukis.push(() => { p.gambar(imej(k.ikon), x + T.tepi, c0 + (T.tt - 11) / 2); p.teks(k.tajuk, T.tajuk, x + T.tepi + 15, c0, dalam - (k.penuh ? 47 : k.tutup ? 30 : 15), T.tt); if (k.penuh) p.gambar(imej('penuh'), x + T.tepi + dalam - 28, c0 + (T.tt - 11) / 2); if (k.tutup) p.gambar(imej('tutup'), x + T.tepi + dalam - 11, c0 + (T.tt - 11) / 2); }); c += T.tt + (app ? 2 : 1); }
  const teks = (s: string, gaya: string, jarak: number) => { if (!s) return; const h = ukur(p, s, gaya, dalam).h, c0 = c; lukis.push(() => p.teks(s, `${gaya} blok`, x + T.tepi, c0, dalam, h)); c += h + jarak; };
  teks(k.isi, !app && k.blok ? `${T.isi} dua` : T.isi, 1); // widget dengan butang: dua baris sahaja
  const arahan = k.blok?.[0]?.jenis === 'arahan' ? k.blok[0] : null;
  if (arahan) { const h = arahan.tinggi ?? ukur(p, arahan.teks, 'f-arahan', dalam - 10).h, c0 = c + 1; lukis.push(() => { p.gambar(regang('medan', dalam, h + 8), x + T.tepi, c0); if (arahan.tinggi) o.sentuh?.('arahan', x + T.tepi + 5, c0 + 4, dalam - 10, h); else p.teks(arahan.teks, 'f-arahan blok', x + T.tepi + 5, c0 + 4, dalam - 10, h); }); c = c0 + h + 8 + 2; }
  teks(k.sumber, T.sumber, 0);
  const H = app ? 24 : 18;
  for (const b of k.blok ?? []) {
    if (b === arahan) continue;
    c += b.jenis === 'seksyen' ? 5 : app ? 4 : 3;
    const c0 = c;
    if (b.jenis === 'pilih2') {
      const s = Math.floor((dalam - 4) / 2), kiriPadam = b.padam === true || b.padam === 'kiri', kananPadam = b.padam === true || b.padam === 'kanan';
      lukis.push(() => {
        butang(p, x + T.tepi, c0, s, H, b.kiri[1], b.kiri[0], true, app, kiriPadam); butang(p, x + T.tepi + s + 4, c0, dalam - s - 4, H, b.kanan[1], b.kanan[0], false, app, kananPadam);
        if (!kiriPadam) o.sentuh?.('kiri', x + T.tepi, c0, s, H); if (!kananPadam) o.sentuh?.('kanan', x + T.tepi + s + 4, c0, dalam - s - 4, H);
      }); c += H;
    } else if (b.jenis === 'pilihan') {
      b.senarai.forEach((s, i) => {
        const y0 = c, on = Array.isArray(b.pilih) ? b.pilih.includes(i) : i === b.pilih, [label, huraian] = typeof s === 'string' ? [s, ''] : s, putih = on ? ' putih' : '', lebar = dalam - 26;
        const hl = ukur(p, label, 'f-pilihan', lebar).h, hh = huraian ? ukur(p, huraian, 'f-sumber', lebar).h : 0, tinggi = Math.max(22, hl + hh + 9);
        lukis.push(() => {
          p.gambar(regang(on ? 'butang' : 'cip', dalam, tinggi), x + T.tepi, y0);
          if (tinggi === 22) p.teks(label, `f-pilihan${putih}`, x + T.tepi + 7, y0, dalam - 14, 22); else p.teks(label, `f-pilihan blok${putih}`, x + T.tepi + 7, y0 + 4, lebar, hl);
          if (hh) p.teks(huraian, `f-sumber blok${putih}`, x + T.tepi + 7, y0 + 4 + hl, lebar, hh);
          if (on) p.gambar(imej('siap'), x + T.tepi + dalam - 17, y0 + Math.floor((tinggi - 11) / 2)); o.sentuh?.(`pilihan${i}`, x + T.tepi, y0, dalam, tinggi);
        }); c += tinggi + (i < b.senarai.length - 1 ? 3 : 0);
      });
    } else if (b.jenis === 'medan') {
      const n = b.baris ?? 1, h = n > 1 ? n * 10.5 + 9 : 24, hantar = n === 1;
      lukis.push(() => {
        p.gambar(regang('medan', hantar ? dalam - 28 : dalam, Math.ceil(h)), x + T.tepi, c0);
        const wm = dalam - (hantar ? 28 : 0); if (o.sentuh) o.sentuh('medan', x + T.tepi, c0, wm, Math.ceil(h)); else p.teks(b.teks, `${b.terisi ? 'f-isi' : 'f-kosong'}${n > 1 ? ' blok' : ''}`, x + T.tepi + 6, c0 + (n > 1 ? 4.5 : 0), dalam - (hantar ? 40 : 12), n > 1 ? n * 10.5 : 24);
        if (hantar) { p.gambar(regang(b.padam ? 'cip' : 'butang', 24, 24), x + T.tepi + dalam - 24, c0); p.gambar(imej('hantar'), x + T.tepi + dalam - 17, c0 + 7); if (!b.padam) o.sentuh?.('hantar', x + T.tepi + dalam - 24, c0, 24, 24); }
      }); c += Math.ceil(h);
    } else if (b.jenis === 'butang') { lukis.push(() => { butang(p, x + T.tepi, c0, dalam, H, b.teks, b.ikon ?? null, true, app, b.padam); if (!b.padam) o.sentuh?.('butang', x + T.tepi, c0, dalam, H); }); c += H; }
    else if (b.jenis === 'langkah') b.senarai.forEach((s, i) => {
      const h = Math.max(13, ukur(p, s, 'f-isi', dalam - 17).h), y0 = c; c += h + (i < b.senarai.length - 1 ? 4 : 0);
      lukis.push(() => { p.gambar(petak('cip', 12, 13), x + T.tepi, y0); p.teks(String(i + 1), 't-cip', x + T.tepi, y0, 12, 13); p.teks(s, 'f-isi blok', x + T.tepi + 17, y0 + (h > 13 ? 0 : 1), dalam - 17, h); });
    });
    else if (b.jenis === 'seksyen') { lukis.push(() => { p.titik(x + T.tepi, c0, dalam); p.teks(b.teks, 'f-seksyen', x + T.tepi, c0 + 4, dalam, 9); }); c += 12; }
  }
  const h = Math.ceil(c + T.atas - y); if (o.ukur) return h;
  p.gambar(petak('bingkai', w, h), x, y);
  if (o.ekor !== undefined) p.gambar(peta('ekor_bawah'), Math.max(x + 6, Math.min(o.ekor - 4, x + w - 16)), y + h - 1);
  if (o.sisi !== undefined) p.gambar(peta('ekor_sisi'), x - 8, y + o.sisi);
  // Dengan ikon skrin penuh, hanya bahagian × yang menutup. Setiap satu 22u, iaitu 44 pt.
  const kiri = k.penuh ? T.tepi + dalam - 14 : 0, th = T.atas + T.tt + 3; if (k.penuh) o.sentuh?.('penuh', x + kiri - 22, y - 3, 22, th);
  o.sentuh?.('kepala', x + kiri, y - 3, w - kiri, th); for (const f of lukis) f();
  return h;
}

export function butang(p: Papan, x: number, y: number, w: number, h: number, teks: string, ikon: Ikon | null, utama: boolean, app = true, padam = false): void {
  p.gambar(regang(utama && !padam ? 'butang' : 'cip', w, h), x, y);
  const gaya = `${app ? 'f-butang' : 'w-butang'}${padam ? ' padam' : utama ? '' : ' gelap'}`,
    lebar = teks ? ukur(p, teks, gaya).w : 0, semua = lebar + (ikon ? 14 : 0), x0 = x + Math.round((w - semua) / 2);
  if (ikon && !(padam && ikon === 'hantar')) { const i = imej(ikon); p.gambar(i, x0 + (11 - i.width) / 2, y + Math.floor((h - i.height) / 2)); }
  p.teks(teks, gaya, x0 + (ikon ? 14 : 0), y, lebar + 1, h);
}

export function senarai(p: Papan, baris: BarisSenarai[], jumlah: number, x: number, y: number, w: number, /** Tajuk sahaja. */ bar = false): number {
  const R = 24, h = 15 + 4 + (jumlah ? baris.length * R : R + 4) + (jumlah > baris.length ? 9 : 0) + 1;
  p.gambar(petak('panel_kepala', w, 15), x, y); if (!bar) p.gambar(petak('panel_badan', w, h - 15), x, y + 15);
  p.teks(`${T('Belum selesai')} (${jumlah})`, 'f-kepala', x + 6, y + 1, w - 12, 13); if (bar) return 15;
  if (!jumlah) [T('Tiada tugas tertunggak.'), T('Hantar prompt baru bila-bila masa.')].forEach((t, i) => p.teks(t, 'f-kosong', x + 6, y + 19 + i * 12, w - 12, 11));
  baris.forEach((b, i) => {
    const c = y + 19 + i * R;
    if (i) p.titik(x + 6, c - 2, w - 12);
    p.gambar(peta(b.ikon), x + 7, c + 4); p.teks(b.tajuk, 'f-isi', x + 23, c + 1, w - 30, 11); p.teks(b.keterangan, 'f-sumber', x + 23, c + 12, w - 30, 8);
  });
  if (jumlah > baris.length) p.teks(T('dan {n} lagi', { n: jumlah - baris.length }), 'f-sumber', x + 23, y + 19 + baris.length * R, w - 30, 7);
  return h;
}

/** Cip berikon di kanan atas app. Pulangkan x kirinya. */
export function cip(p: Papan, kanan: number, y: number, ikon: Ikon, t: string): number {
  const l = ukur(p, t, 'f-sumber').w, w = l + 23; p.gambar(petak('cip', w, 17), kanan - w, y); p.gambar(imej(ikon), kanan - w + 4, y + 3); p.teks(t, 'f-sumber', kanan - w + 18, y, l, 17); return kanan - w;
}

/** Suis BM | EN. Tombol biru duduk pada bahasa yang sedang dipakai. `induk`: butangnya, supaya tulisan ikut turun semasa ditekan. */
export function suisBahasa(p: Papan, x: number, y: number, w: number, h: number, induk?: HTMLElement): void {
  const l = w / 2 + 1, o = induk ? { tekan: induk } : {}; p.gambar(regang('lorong', w, h), x, y, o);
  for (const [b, t, bx] of [['ms', 'BM', x], ['en', 'EN', x + w - l]] as const) { const on = b === bahasa(); if (on) p.gambar(regang('tombol', l, h), bx, y, o); p.teks(t, on ? 't-cip pilih' : 't-cip', bx, y, l, h, induk); }
}

/** Skrin kunci buang semua warna. Semuanya pekat supaya badan tak tenggelam dalam gambar latar, dan hanya garisan paling gelap jadi samar. */
export function satuWarna(c: OffscreenCanvas): OffscreenCanvas {
  const o = new OffscreenCanvas(c.width, c.height), g = o.getContext('2d')!; g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, o.width, o.height), q = d.data;
  for (let i = 0; i < q.length; i += 4) { if (q[i + 3]! < 255) { q[i + 3] = 0; continue; } const L = (0.2126 * q[i]! + 0.7152 * q[i + 1]! + 0.0722 * q[i + 2]!) / 255; q.set([255, 255, 255, Math.round(255 * (L < 0.14 ? 0.2 : 0.7 + 0.3 * L))], i); }
  g.putImageData(d, 0, 0); return o;
}
