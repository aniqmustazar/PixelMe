import UI from '../../data/ui.json';
import { zUI } from '../../data/drawing.js';
import { peta, petak, type Papan } from './base.ts';
import { butangIzin } from './draw-bubble.ts';
import { butang, imej, regang, suisBahasa, ukur, type Ikon } from '../phone/draw.ts';
import { bahasa, T, type Teks } from '../language.ts';
import type { BarisSesi, Saiz, Suis } from '../types.ts';
import type { AksiPanel, DataPanel, PanelTelefon } from '../messages.ts';

type Aksi = (a: AksiPanel) => void;
const SUIS_TETAPAN: (Teks | [Suis | 'munculSendiri', Teks])[] = [
  ['semua', 'Notifikasi'],
  'Beritahu saya bila', ['siap', 'Tugas siap'], ['kebenaran', 'Perlukan kebenaran'], ['jawapan', 'Perlukan jawapan'], ['ralat', 'Ada ralat'],
  'Daripada', ['claude-code', 'Claude Code'], ['codex', 'Codex'], ['claude-chat', 'Claude chat'], ['chatgpt', 'ChatGPT'],
  'Laptop', ['bunyi', 'Bunyi'], ['walauTutup', 'Beritahu walaupun ditutup'],
  'Telefon', ['telefon', 'Hantar ke telefon'], ['jawabTelefon', 'Jawab dari telefon'],
  'Lain-lain', ['munculSendiri', 'Muncul sendiri bila buka app AI'],
];

const HAD_SESI = 8, LEBAR_SESI = 182;
/** Tinggi arahan dalam baris sesi, dalam u. */
const tinggiArahan = (b: BarisSesi, sf: number): number => (b.izin ? ukur({ Z: zUI(sf), sf }, b.izin.arahan, 't-isi semua', LEBAR_SESI - 38).h : 0);
export function saizPanel(d: DataPanel, sf: number): { w: number; h: number } {
  if (d.jenis === 'sesi') return { w: LEBAR_SESI, h: d.sesi.length ? 19 + d.sesi.slice(0, HAD_SESI).reduce((n, b) => n + 21 + (b.izin ? tinggiArahan(b, sf) + 30 : 0), 0) + (d.sesi.length > HAD_SESI ? 9 : 0) + 3 : 43 };
  if (d.jenis === 'menu') return { w: 126, h: 133 };
  if (d.jenis === 'telefon') return d.telefon.cara === 'qr' ? { w: 126, h: 88 + d.telefon.qr.length * 2 } : { w: 136, h: d.telefon.cara === 'tiada' ? 43 : 65 };
  if (d.jenis === 'tetapan') return { w: 136, h: 19 + SUIS_TETAPAN.reduce((n, r) => n + (typeof r === 'string' ? 11 : 13), 0) + 4 };
  const { baris, jumlah } = d.senarai;
  return { w: 136, h: jumlah ? 19 + baris.length * 21 + (jumlah > baris.length ? 9 : 0) + 3 : 43 };
}

export function lukisPanel(p: Papan, d: DataPanel, aksi: Aksi): void {
  const { w, h } = saizPanel(d, p.sf);
  if (d.jenis === 'menu') return menu(p, d.mod === 'solo', d.saiz, aksi);
  p.gambar(petak('panel_kepala', w, 15), 0, 0); p.gambar(petak('panel_badan', w, h - 15), 0, 15);
  if (d.jenis === 'telefon') return telefon(p, w, d.telefon, aksi);
  if (d.jenis === 'sesi') return sesi(p, w, d.sesi, aksi);
  let y = 19;
  if (d.jenis === 'senarai') {
    const { baris, jumlah } = d.senarai;
    p.teks(`${T('Belum selesai')} (${jumlah})`, 't-kepala', 6, 1, w - 12, 13);
    if (!jumlah) { p.teks(T('Tiada tugas tertunggak.'), 't-isi', 6, 19, w - 12, 9); p.teks(T('Hantar prompt baru bila-bila masa.'), 't-sumber', 6, 28, w - 12, 7); }
    for (const [i, b] of baris.entries()) {
      if (i) p.titik(6, y - 2, w - 12);
      p.gambar(peta(b.ikon), 6, y + 3); p.teks(b.tajuk, 't-isi', 21, y, w - 27, 9); p.teks(b.keterangan, 't-sumber', 21, y + 9, w - 27, 7);
      y += 21;
    }
    if (jumlah > baris.length) p.teks(T('dan {n} lagi', { n: jumlah - baris.length }), 't-sumber', 21, y, w - 27, 7);
    return;
  }
  p.teks(T('Tetapan notifikasi'), 't-kepala', 6, 1, w - 12, 13);
  for (const r of SUIS_TETAPAN) {
    if (typeof r === 'string') { p.titik(6, y + 1, w - 12); p.teks(T(r), 't-seksyen', 7, y + 3, w - 14, 7); y += 11; continue; }
    const [suis, x] = r, nama = T(x), on = suis === 'munculSendiri' ? d.tetapan.munculSendiri : d.tetapan.notifikasi[suis];
    const e = p.butang(nama, 4, y, w - 8, 13, () => aksi({ jenis: 'suis', suis }), { suis: on });
    sorot(p, e, 4, y, w - 8, 13);
    p.teks(nama, 't-isi', 7, y, 104, 13, e); p.gambar(peta(on ? 'suis_on' : 'suis_off'), 112, y + 2);
    y += 13;
  }
}

/** Dilukis selepas garis fokus didaftar, jadi hanya isi bahagian dalam bila ada fokus. */
function sorot(p: Papan, e: HTMLElement, x: number, y: number, w: number, h: number): void {
  p.gambar(() => (e.matches(':hover') && !e.matches(':focus-visible') ? petak('sorot', w, h) : null), x, y);
}

function sesi(p: Papan, w: number, semua: BarisSesi[], aksi: Aksi): void {
  let y = 19; p.teks(`${T('Sesi Aktif')} (${semua.length})`, 't-kepala', 6, 1, w - 12, 13);
  if (!semua.length) { p.teks(T('Tiada sesi AI yang terbuka.'), 't-isi', 6, 19, w - 12, 9); p.teks(T('Hantar prompt baru bila-bila masa.'), 't-sumber', 6, 28, w - 12, 7); }
  for (const [i, b] of semua.slice(0, HAD_SESI).entries()) {
    if (i) p.titik(6, y - 2, w - 12);
    const e = p.butang(T('Pergi ke {tajuk}', { tajuk: b.tajuk }), 4, y, w - 8, 18, () => aksi({ jenis: 'buka', sesi: b.sesi }), { id: `buka:${b.sesi}` }); sorot(p, e, 4, y, w - 8, 18);
    p.gambar(peta(b.ikon), 6, y + 3); p.teks(b.tajuk, 't-isi', 21, y, w - 42, 9); p.teks(b.keterangan, 't-sumber', 21, y + 9, w - 42, 7); p.gambar(imej('buka'), w - 17, y + 3, { tekan: e }); y += 21;
    if (b.izin) {
      const { id, arahan } = b.izin, h = tinggiArahan(b, p.sf);
      p.gambar(regang('medan', w - 27, h + 6), 21, y - 1); p.teks(arahan, 't-isi blok semua', 26, y + 2, w - 38, h);
      butangIzin(p, 21, y + h + 8, [(w - 30) / 2, (w - 30) / 2], id, arahan, (x) => aksi({ jenis: 'izin', ...x })); y += h + 30;
    }
  }
  if (semua.length > HAD_SESI) p.teks(T('dan {n} lagi', { n: semua.length - HAD_SESI }), 't-sumber', 21, y, w - 27, 7);
}

function telefon(p: Papan, w: number, d: PanelTelefon, aksi: Aksi): void {
  p.teks(d.cara === 'disambung' ? T('Telefon') : T('Sambung telefon'), 't-kepala', 6, 1, w - 12, 13);
  if (d.cara === 'tiada') { p.teks(T('Rumah belum dipasang.'), 't-isi', 6, 19, w - 12, 9); p.teks(T('Minta Claude Code pasang dahulu.'), 't-sumber', 6, 28, w - 12, 7); return; }
  if (d.cara === 'disambung') {
    p.gambar(imej('telefon'), 7, 22); p.teks(T('iPhone disambung'), 't-isi', 23, 19, 106, 9); p.teks(d.kata, 't-sumber', 23, 28, 106, 7);
    for (const [x, lebar, teks, jenis] of [[7, 63, T('Hantar ujian'), 'ujian'], [73, 56, T('Putuskan'), 'putuskan']] as const) { butang(p, x, 41, lebar, 18, teks, null, jenis === 'ujian', false); p.butang(teks, x, 41, lebar, 18, () => aksi({ jenis })); }
    return;
  }
  const n = d.qr.length, q = n * 2, x0 = (w - q) / 2, l = 29 + q;
  d.qr.forEach((r, y) => [...r].forEach((c, x) => { if (c === '1') p.segi(UI.palet.I, x0 + x * 2, 23 + y * 2, 2, 2); }));
  [T('1. Imbas dengan kamera iPhone.'), T('2. Kongsi, Add to Home Screen.'), T('3. Buka PixelMe di telefon.')].forEach((t, i) => p.teks(t, 't-isi', 7, l + i * 10, w - 12, 9));
  p.titik(6, l + 33, w - 12); p.gambar(imej('laptop'), 7, l + 38); p.teks(T('Menunggu telefon'), 't-sumber', 22, l + 38, 96, 11);
}

function menu(p: Papan, solo: boolean, saiz: Saiz, aksi: Aksi): void {
  p.gambar(petak('bingkai', 126, 133), 0, 0);
  const baris = (y: number, ikon: Ikon, teks: string, a: AksiPanel) => {
    const e = p.butang(teks, 4, y, 118, 17, () => aksi(a));
    sorot(p, e, 4, y, 118, 17); p.gambar(imej(ikon), 7, y + 3, { tekan: e }); p.teks(teks, 't-isi', 23, y, 96, 17, e);
  };
  baris(5, solo ? 'hati' : 'solo', solo ? T('Tukar ke mod couple') : T('Tukar ke mod solo'), { jenis: 'mod' });
  baris(22, 'senarai', T('Senarai tugas'), { jenis: 'senarai' });
  baris(39, 'loceng', T('Tetapan notifikasi'), { jenis: 'tetapan' });
  baris(56, 'telefon', T('Sambung telefon'), { jenis: 'telefon' });
  p.gambar(peta('saiz'), 7, 76); p.teks(T('Saiz avatar'), 't-isi', 23, 73, 56, 17);
  for (const [s, x, nama] of [['K', 80, T('Kecil')], ['S', 93, T('Sederhana')], ['B', 106, T('Besar')]] as const) {
    p.gambar(petak(s === saiz ? 'cip_pilih' : 'cip', 12, 13), x, 75);
    const e = p.butang(T('Saiz {nama}', { nama }), x, 75, 12, 13, () => aksi({ jenis: 'saiz', saiz: s }));
    e.setAttribute('aria-pressed', String(s === saiz)); p.teks(nama[0]!, s === saiz ? 't-cip pilih' : 't-cip', x, 75, 12, 13, e);
  }
  const e = p.butang(T('Bahasa Inggeris'), 4, 90, 118, 17, () => aksi({ jenis: 'bahasa' }), { suis: bahasa() === 'en', id: 'bahasa' });
  sorot(p, e, 4, 90, 118, 17); p.gambar(imej('bahasa'), 7, 93); p.teks(T('Bahasa'), 't-isi', 23, 90, 56, 17, e); suisBahasa(p, 86, 92, 32, 13, e);
  p.titik(6, 108, 114);
  baris(111, 'tutup', T('Tutup PixelMe'), { jenis: 'tutup' });
}
