import { peta, petak, type Papan } from './base.ts';
import { zUI } from '../../data/drawing.js';
import type { PaparBubble } from '../types.ts';
import type { Susunan } from '../layout.ts';
import { T } from '../language.ts';

const LEBAR_TEKS = 236;
let ukur: HTMLDivElement | undefined;
/** Ukur teks dalam DIP, pulangkan saiz bubble dalam u. */
export function saizBubble(b: PaparBubble, sf: number): { w: number; h: number; mini: boolean; tIsi: number; tSumber: number } {
  if (b.mini) return { w: 21, h: 19, mini: true, tIsi: 0, tSumber: 0 };
  if (!ukur) { ukur = document.createElement('div'); ukur.className = 'ukur'; document.body.append(ukur); }
  ukur.replaceChildren(...([['t-tajuk', b.tajuk], ['t-isi blok', b.isi], ['t-sumber', b.sumber]] as const).map(([k, t]) => {
    const e = document.createElement('span'); e.className = k; e.textContent = t; e.style.maxWidth = `${LEBAR_TEKS}px`; return e;
  }));
  const [t, i, s] = [...ukur.children].map((e) => e.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect], u = zUI(sf) / sf;
  const uu = (n: number) => Math.ceil(n / u - 0.01), tIsi = uu(i.height), tSumber = b.sumber ? uu(s.height) : 0;
  // 1u lebih supaya pembundaran subpiksel tak memecahkan baris.
  return { w: 32 + Math.max(uu(i.width), uu(s.width), uu(t.width) + 15) + 1, h: 24 + tIsi + tSumber, mini: false, tIsi, tSumber };
}

function hamburger(p: Papan, x: number, y: number, jumlah: number, klik: () => void): void {
  const e = p.butang(jumlah ? T('Senarai tugas, {n} belum selesai', { n: jumlah }) : T('Senarai tugas'), x, y - 4, 18, 17, klik, { tanpaFokus: true });
  p.gambar(peta('butang'), x, y); p.gambar(peta('hamburger'), x + 3, y + 4, { tekan: e });
  if (jumlah) { p.gambar(peta('lencana'), x + 7, y - 4); p.teks(jumlah > 99 ? '99+' : String(jumlah), 't-lencana', x + 7, y - 4, 11, 11, e); }
}

export function lukisBubble(p: Papan, s: Susunan, b: PaparBubble | null, ukuran: ReturnType<typeof saizBubble> | null, jumlah: number, klik: { bubble(): void; hamburger(): void }): void {
  const asal = p.asal, di = (k: { x: number; y: number }) => { p.asal = { x: asal.x + k.x, y: asal.y + k.y }; };
  if (b && ukuran && s.bingkai && s.ekor) {
    const { w, h, tIsi, tSumber } = ukuran;
    di(s.bingkai); p.gambar(petak('bingkai', w, h), 0, 0);
    p.butang(b.mini ? T('Buka: {tajuk}', { tajuk: b.tajuk }) : `${b.tajuk}. ${b.isi}`, 0, 0, w, h, klik.bubble, { tanpaFokus: true });
    if (b.mini) p.gambar(peta(b.jenis), 5, 4);
    else {
      p.gambar(peta(b.jenis), 26, 5);
      p.teks(b.tajuk, 't-tajuk', 41, 5, w - 46, 11); p.teks(b.isi, 't-isi blok', 26, 18, w - 32, tIsi); p.teks(b.sumber, 't-sumber', 26, 19 + tIsi, w - 32, tSumber);
      hamburger(p, 5, 6, jumlah, klik.hamburger);
    }
    di(s.ekor); p.gambar(peta(s.ekor.arah === 'bawah' ? 'ekor_bawah' : 'ekor_sisi'), 0, 0, { cermin: s.ekor.arah === 'kanan' });
  }
  if (s.butang) { di(s.butang); hamburger(p, 0, 0, jumlah, klik.hamburger); }
  p.asal = asal;
}
