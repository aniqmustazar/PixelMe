import M from '../../data/sprite.json';
import { lukis, selAvatar, siapkanKanvas } from '../../data/drawing.js';
import type { Animasi, DataSprite, Mod, NamaAnimasi } from '../types.ts';
import type { Bingkai } from '../messages.ts';
import { hantar, terima } from './base.ts';

const data = M as unknown as DataSprite, kanvas = document.querySelector('canvas')!;
const sel = new Map<string, OffscreenCanvas>();
let g: CanvasRenderingContext2D | undefined, Z = 1, akhir: Bingkai | undefined;

/** Potong satu helaian kepada frame, dan pulangkan topeng piksel penuh setiap frame untuk klik tembus. */
async function muatHelaian(id: string): Promise<Record<string, Uint8Array>> {
  const topeng: Record<string, Uint8Array> = {};
  const gambar = await createImageBitmap(await (await fetch(encodeURIComponent(data.helaian[id]!.fail))).blob());
  for (const mod of ['solo', 'couple'] as Mod[]) for (const [nama, a] of Object.entries(data.animasi[mod]) as [NamaAnimasi, Animasi][]) {
    if (a.helaian !== id) continue;
    for (let f = 0; f < a.frame; f++) {
      const c = selAvatar({ [id]: gambar }, data, mod, nama, f), k = `${mod}/${nama}/${f}`, q = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      sel.set(k, c); topeng[k] = Uint8Array.from({ length: q.length / 4 }, (_, i) => Number(q[i * 4 + 3] === 255));
    }
  }
  gambar.close(); return topeng;
}
function cat(): void {
  const c = akhir && sel.get(`${akhir.mod}/${akhir.nama}/${akhir.frame}`);
  if (!g || !c) return;
  g.clearRect(0, 0, kanvas.width, kanvas.height); lukis(g, c, 0, 0, Z);
}
terima('avatar:saiz', (d) => { Z = d.Z; g = siapkanKanvas(kanvas, data.tetingkap.lebar * Z / d.sf, data.tetingkap.tinggi * Z / d.sf, d.sf); cat(); });
terima('avatar:bingkai', (d) => { akhir = d; cat(); });

let tekan = false;
kanvas.addEventListener('pointerdown', (e) => { if (e.button) return; tekan = true; kanvas.setPointerCapture(e.pointerId); hantar('avatar:tekan', { x: e.screenX, y: e.screenY }); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) kanvas.addEventListener(n, () => { if (tekan) { tekan = false; hantar('avatar:lepas'); } });
kanvas.addEventListener('contextmenu', (e) => { e.preventDefault(); hantar('avatar:kanan'); });

// Helaian menunggu dahulu, supaya avatar boleh muncul sebelum animasi lain siap.
for (const id of ['soloTunggu', 'soloKerja', 'couple']) { hantar('avatar:sedia', await muatHelaian(id)); cat(); }
