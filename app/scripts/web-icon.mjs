// Ikon app web, sama dengan `artIkon` dalam gambar rujukan 16: 45 x 45 piksel art, tanpa sudut bulat.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bacaPng, tulisPng } from './png.mjs';
const app = join(import.meta.dirname, '..'), json = (f) => JSON.parse(readFileSync(join(app, 'data', f), 'utf8'));
export function ikonApp(n) {
  const N = 45, U = json('ui.json'), M = json('sprite.json'), S = M.skalaEksport, a = M.animasi.solo.berdiri, h = M.helaian[a.helaian], g = bacaPng(join(app, 'assets', h.fail)), z = Math.floor(n / N), o = Buffer.alloc(n * n * 4), dx = Math.floor((n - N * z) / 2), dy = n - N * z;
  const latar = [1, 3, 5].map((i) => parseInt(U.palet.B.slice(i, i + 2), 16)).concat(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const ax = Math.floor((x - dx) / z) - 22 + a.sauhX, ay = Math.floor((y - dy) / z) - 1; let w = latar;
    if (ax >= 0 && ay >= 0 && ax < h.lebarSel) { const q = ((a.baris * M.tinggiSel + ay) * S * g.w + ax * S) * 4; if (g.data[q + 3]) w = g.data.subarray(q, q + 4); }
    o.set(w, (y * n + x) * 4);
  }
  return tulisPng(n, n, o);
}
