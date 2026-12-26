import UI from '../../data/ui.json';
import { lukis, petaKeKanvas, sembilanPetak, siapkanKanvas, zUI } from '../../data/drawing.js';
import type { KeRenderer, KeUtama } from '../messages.ts';

declare global {
  interface Window { pixelme: { hantar(saluran: string, data?: unknown): void; terima(saluran: string, fn: (d: never) => void): void } }
}
export const hantar = <S extends keyof KeUtama>(s: S, d?: KeUtama[S]): void => window.pixelme.hantar(s, d);
export const terima = <S extends keyof KeRenderer>(s: S, fn: (d: KeRenderer[S]) => void): void => window.pixelme.terima(s, fn as (d: never) => void);

export type NamaPeta = keyof typeof UI.peta;
const cache = new Map<string, OffscreenCanvas>();
function simpan(kunci: string, buat: () => OffscreenCanvas): OffscreenCanvas {
  let c = cache.get(kunci);
  if (!c) { if (cache.size > 200) cache.clear(); cache.set(kunci, c = buat()); }
  return c;
}
export const peta = (n: NamaPeta): OffscreenCanvas => simpan(n, () => petaKeKanvas(UI.peta[n], UI.palet));
const SUDUT: Partial<Record<NamaPeta, number>> = { bingkai: 6, panel_kepala: 6, panel_badan: 6, cip: 4, cip_pilih: 4, sorot: 3 };
export const petak = (n: NamaPeta, w: number, h: number): OffscreenCanvas => simpan(`${n}/${w}/${h}`, () => sembilanPetak(peta(n), SUDUT[n]!, w, h));

export const sediaFon = (): Promise<unknown> => Promise.all([500, 600, 700].map((b) => document.fonts.load(`${b} 13px Poppins`)));

/** Satu kanvas untuk semua piksel, dengan teks dan kawasan klik sebagai DOM di atasnya. Koordinat dalam u, relatif kepada `asal` (piksel skrin). */
export class Papan {
  asal = { x: 0, y: 0 }; sf = 1; Z = 1;
  private kanvas: HTMLCanvasElement; private lapisan: HTMLDivElement; private g!: CanvasRenderingContext2D; private tugas: (() => void)[] = []; private klik = new Map<string, () => void>(); private biasa: boolean;
  /** `biasa`: guna `click`. iOS hanya benarkan notifikasi dan papan klip dalam peristiwa itu. */
  constructor(akar: HTMLElement, biasa = false) {
    this.biasa = biasa; this.kanvas = document.createElement('canvas'); this.lapisan = document.createElement('div');
    akar.append(this.kanvas, this.lapisan);
    // Papan boleh dilukis semula antara tekan dan lepas, jadi klik dipadankan ikut label dan bukan ikut elemen.
    let tekan = '';
    const id = (e: PointerEvent) => (e.target as Element).closest('button')?.dataset.id ?? '';
    if (biasa) this.lapisan.addEventListener('click', (e) => this.klik.get(id(e as PointerEvent))?.());
    else {
      this.lapisan.addEventListener('pointerdown', (e) => { tekan = e.button ? '' : id(e); });
      this.lapisan.addEventListener('pointerup', (e) => { const i = id(e); if (i && i === tekan) this.klik.get(i)?.(); tekan = ''; });
    }
    for (const e of ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout']) this.lapisan.addEventListener(e, () => requestAnimationFrame(() => this.cat()));
  }
  /** Mula kandungan baru. Fokus papan kekunci dikekalkan pada kawalan yang sama. */
  mula(lebar: number, tinggi: number, sf: number): () => void {
    this.sf = sf; this.Z = zUI(sf); this.asal = { x: 0, y: 0 }; this.tugas = []; this.klik.clear();
    const fokus = [...this.lapisan.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    this.lapisan.replaceChildren();
    this.lapisan.style.setProperty('--u', `${this.Z / sf}px`);
    this.g = siapkanKanvas(this.kanvas, lebar, tinggi, sf);
    return () => { if (fokus >= 0) this.lapisan.querySelectorAll('button')[fokus]?.focus(); this.cat(); };
  }
  private lukisDi(x: number, y: number, fn: () => void): void {
    const a = { ...this.asal };
    this.tugas.push(() => { this.g.setTransform(1, 0, 0, 1, a.x + x * this.Z, a.y + y * this.Z); fn(); });
  }
  gambar(img: OffscreenCanvas | (() => OffscreenCanvas | null), x: number, y: number, o: { cermin?: boolean; tekan?: HTMLElement; Z?: number } = {}): void {
    this.lukisDi(x, y, () => {
      const i = typeof img === 'function' ? img() : img;
      if (!i) return;
      const Z = o.Z ?? this.Z;
      if (o.cermin) { this.g.translate(i.width * Z, 0); this.g.scale(-1, 1); }
      lukis(this.g, i, 0, o.tekan?.matches(':active') ? 1 : 0, Z);
    });
  }
  segi(warna: string, x: number, y: number, w: number, h: number): void {
    this.lukisDi(x, y, () => { this.g.fillStyle = warna; this.g.fillRect(0, 0, w * this.Z, h * this.Z); });
  }
  /** Bentuk licin, bukan piksel. `fn` melukis dalam u. */
  licin(x: number, y: number, fn: (g: CanvasRenderingContext2D) => void): void { this.lukisDi(x, y, () => { this.g.save(); this.g.scale(this.Z, this.Z); fn(this.g); this.g.restore(); }); }
  titik(x: number, y: number, w: number): void { for (let i = 0; i < w; i += 2) this.segi(UI.palet.J, x + i, y, 1, 1); }
  /** Teks setinggi `h` u, ditengahkan secara menegak. `w` 0 bermaksud ikut isi. */
  teks(isi: string, gaya: string, x: number, y: number, w: number, h: number, induk?: HTMLElement): void {
    const e = document.createElement('span'), k = this.Z / this.sf, b = induk ? { x: Number(induk.dataset.x), y: Number(induk.dataset.y) } : { x: 0, y: 0 };
    e.className = gaya; e.textContent = isi;
    Object.assign(e.style, { left: `${(induk ? 0 : this.asal.x / this.sf) + (x - b.x) * k}px`, top: `${(induk ? 0 : this.asal.y / this.sf) + (y - b.y) * k + 0.4}px`, height: `${h * k}px` }); // 0.4: bundar garis dasar ke piksel terdekat, sama dengan rujukan
    if (w) e.style.width = `${w * k}px`;
    (induk ?? this.lapisan).append(e);
    if (!e.classList.contains('blok')) { const lh = parseFloat(getComputedStyle(e).lineHeight); e.style.top = `${parseFloat(e.style.top) + (h * k - lh) / 2}px`; e.style.height = `${lh}px`; }
  }
  /** Kawasan klik yang boleh dicapai dengan papan kekunci. Garis fokus dilukis 1u. */
  butang(label: string, x: number, y: number, w: number, h: number, klik: () => void, o: { suis?: boolean; tanpaFokus?: boolean; id?: string } = {}): HTMLButtonElement {
    const e = document.createElement('button'), k = this.Z / this.sf;
    e.setAttribute('aria-label', label); e.dataset.x = String(x); e.dataset.y = String(y);
    if (o.suis !== undefined) { e.setAttribute('role', 'switch'); e.setAttribute('aria-checked', String(o.suis)); }
    Object.assign(e.style, { left: `${this.asal.x / this.sf + x * k}px`, top: `${this.asal.y / this.sf + y * k}px`, width: `${w * k}px`, height: `${h * k}px` });
    const id = e.dataset.id = o.id ?? label.replace(/\d+/g, ''); this.klik.set(id, klik);
    if (!this.biasa) e.addEventListener('click', (k) => { if (!k.detail) klik(); }); // papan kekunci dan pembaca skrin
    this.lapisan.append(e);
    if (!o.tanpaFokus) this.lukisDi(x, y, () => {
      if (!e.matches(':focus-visible')) return;
      const Z = this.Z; this.g.fillStyle = UI.palet.B;
      for (const [a, b, c, d] of [[0, 0, w, 1], [0, h - 1, w, 1], [0, 0, 1, h], [w - 1, 0, 1, h]] as const) this.g.fillRect(a * Z, b * Z, c * Z, d * Z);
    });
    return e;
  }
  kosong(): void { if (!this.tugas.length) return; this.tugas = []; this.klik.clear(); this.lapisan.replaceChildren(); this.cat(); }
  cat(): void {
    this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.kanvas.width, this.kanvas.height);
    for (const t of this.tugas) t();
  }
}
