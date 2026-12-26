import type { DataSprite, Mod, NamaAnimasi } from '../src/types.ts';
export type Kanvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function zUI(sf: number): number;
export function dip4(n: number): number;
export function siapkanKanvas(kanvas: HTMLCanvasElement, lebarDip: number, tinggiDip: number, sf: number): CanvasRenderingContext2D;
export function petaKeKanvas(baris: string[], palet: Record<string, string>): OffscreenCanvas;
export function sembilanPetak(src: OffscreenCanvas, s: number, w: number, h: number): OffscreenCanvas;
export function lukis(g: Kanvas2D, img: OffscreenCanvas, x: number, y: number, Z: number): void;
export function selAvatar(helaian: Record<string, ImageBitmap>, M: DataSprite, mod: Mod, nama: NamaAnimasi, frame: number): OffscreenCanvas;
