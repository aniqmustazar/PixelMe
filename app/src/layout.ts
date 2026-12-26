import type { Kotak, Mod, Saiz } from './types.ts';
import { dip4, zUI } from '../data/drawing.js';

export const ASAS: Record<Saiz, number> = { K: 1.4, S: 2.1, B: 2.9 };
export const zAvatar = (saiz: Saiz, sf: number): number => Math.max(1, Math.round(ASAS[saiz] * sf));
/** Tepi kumpulan avatar semasa berdiri, dalam piksel art. */
export const KUMPULAN: Record<Mod, [number, number]> = { solo: [19, 54], couple: [19, 94] };

export interface Geometri {
  sf: number; Za: number; avatar: { x: number; y: number };  // penjuru tetingkap avatar, DIP
  kawasan: Kotak;                                            // kawasan kerja skrin, DIP
  kumpulan: [number, number];
}
export interface Susunan {
  tetingkap: Kotak;                                          // DIP
  bingkai?: Kotak; ekor?: { x: number; y: number; arah: 'bawah' | 'kiri' | 'kanan' }; butang?: { x: number; y: number }; // piksel skrin dalam tetingkap
}
const jepit = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b));

/** Letak satu kotak w x h (u) di tempat bubble. Hasil: piksel skrin relatif kepada penjuru tetingkap avatar. */
export function letak(G: Geometri, w: number, h: number, kiriBiasa: number): { x: number; y: number; sisi: 'atas' | 'kiri' | 'kanan' } {
  const { Za, sf } = G, Z = zUI(sf);
  const X0 = Math.ceil((G.kawasan.x - G.avatar.x) * sf), Y0 = Math.ceil((G.kawasan.y - G.avatar.y) * sf);
  const X1 = Math.floor(X0 + G.kawasan.w * sf), Y1 = Math.floor(Y0 + G.kawasan.h * sf);
  const atas = 5 * Za - (8 + h) * Z;
  if (atas >= Y0) return { x: jepit(36 * Za - kiriBiasa * Z, X0, Math.max(X0, X1 - w * Z)), y: atas, sisi: 'atas' };
  const kanan = (G.kumpulan[1] + 2) * Za, kiri = (G.kumpulan[0] - 1) * Za, sisi = X1 - kanan >= kiri - X0 ? 'kanan' : 'kiri';
  return {
    x: jepit(sisi === 'kanan' ? kanan + 8 * Z : kiri - (8 + w) * Z, X0, Math.max(X0, X1 - w * Z)),
    y: jepit(4 * Za, Y0, Math.max(Y0, Y1 - h * Z)), sisi,
  };
}

export function susunBubble(G: Geometri, bubble: { w: number; h: number; mini: boolean } | null, butang: boolean): Susunan | null {
  const { Za, sf } = G, Z = zUI(sf), kotak: Kotak[] = [], s: Omit<Susunan, 'tetingkap'> = {};
  if (bubble) {
    const { w, h } = bubble, l = letak(G, w, h, bubble.mini ? 10 : 38);
    s.bingkai = { x: l.x, y: l.y, w: w * Z, h: h * Z };
    if (l.sisi === 'atas') s.ekor = { x: Math.max(l.x + 6 * Z, Math.min(36 * Za - 4 * Z, l.x + (w - 16) * Z)), y: 5 * Za - 9 * Z, arah: 'bawah' };
    else s.ekor = { x: l.sisi === 'kanan' ? l.x - 8 * Z : l.x + (w - 2) * Z, y: Math.min(Math.max(4 * Za + 14 * Z, l.y + 5 * Z), l.y + (h - (bubble.mini ? 14 : 15)) * Z), arah: l.sisi === 'kanan' ? 'kiri' : 'kanan' };
    kotak.push(s.bingkai, { x: s.ekor.x, y: s.ekor.y, w: 10 * Z, h: 9 * Z });
  }
  if (butang) {
    const X0 = (G.kawasan.x - G.avatar.x) * sf, Y0 = (G.kawasan.y - G.avatar.y) * sf, Y1 = Y0 + G.kawasan.h * sf;
    let x = G.kumpulan[0] * Za - 18 * Z;
    if (x < X0) x = (G.kumpulan[1] + 1) * Za;
    s.butang = { x, y: Math.round(jepit(30 * Za, Y0 + 4 * Z, Y1 - 13 * Z)) };
    kotak.push({ x, y: s.butang.y - 4 * Z, w: 18 * Z, h: 17 * Z });
  }
  if (!kotak.length) return null;
  const x0 = Math.min(...kotak.map((k) => k.x)), y0 = Math.min(...kotak.map((k) => k.y));
  const x1 = Math.max(...kotak.map((k) => k.x + k.w)), y1 = Math.max(...kotak.map((k) => k.y + k.h));
  const dx = Math.floor(x0 / sf), dy = Math.floor(y0 / sf), ox = Math.round(dx * sf), oy = Math.round(dy * sf);
  for (const k of [s.bingkai, s.ekor, s.butang]) if (k) { k.x -= ox; k.y -= oy; }
  return { ...s, tetingkap: { x: G.avatar.x + dx, y: G.avatar.y + dy, w: dip4((x1 - ox) / sf), h: dip4((y1 - oy) / sf) } };
}

/** Kekalkan avatar dalam skrin. `had` ialah tepi gambar sebenar [kiri, atas, kanan, bawah] dalam piksel art. */
export function jepitAvatar(p: { x: number; y: number }, had: [number, number, number, number], kawasan: Kotak, Za: number, sf: number): { x: number; y: number } {
  const u = Za / sf;
  return {
    x: Math.round(jepit(p.x, Math.ceil(kawasan.x - had[0] * u), Math.floor(kawasan.x + kawasan.w - had[2] * u))),
    y: Math.round(jepit(p.y, Math.ceil(kawasan.y - had[1] * u), Math.floor(kawasan.y + kawasan.h - had[3] * u))),
  };
}
