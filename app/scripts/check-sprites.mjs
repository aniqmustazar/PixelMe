// Gagal kalau saiz helaian, blok 4x4, alfa atau bilangan frame tak sama dengan data/sprite.json.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bacaPng } from './png.mjs';

const app = join(import.meta.dirname, '..'), M = JSON.parse(readFileSync(join(app, 'data/sprite.json'), 'utf8'));
const S = M.skalaEksport, ralat = [];
for (const [id, h] of Object.entries(M.helaian)) {
  const { w, h: t, data } = bacaPng(join(app, 'assets', h.fail));
  if (w !== h.saizPx[0] || t !== h.saizPx[1] || w !== h.lajur * h.lebarSel * S || t !== h.baris * M.tinggiSel * S) {
    ralat.push(`${id}: saiz ${w}x${t}, sepatutnya ${h.saizPx.join('x')}`); continue;
  }
  const px = new Uint32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  let blok = 0, alfa = 0;
  for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) {
    const a = data[(y * w + x) * 4 + 3];
    if (a !== 0 && a !== 255) alfa++;
    if (px[y * w + x] !== px[(y - y % S) * w + x - x % S]) blok++;
  }
  if (alfa) ralat.push(`${id}: ${alfa} piksel separa lutsinar`);
  if (blok) ralat.push(`${id}: ${blok} piksel tak seragam dalam blok ${S}x${S}`);
  const isi = (baris, f) => {
    for (let y = baris * M.tinggiSel * S; y < (baris + 1) * M.tinggiSel * S; y += S)
      for (let x = f * h.lebarSel * S; x < (f + 1) * h.lebarSel * S; x += S) if (data[(y * w + x) * 4 + 3]) return true;
    return false;
  };
  for (const [mod, set] of Object.entries(M.animasi)) for (const [nama, a] of Object.entries(set)) {
    if (a.helaian !== id) continue;
    const ada = Array.from({ length: h.lajur }, (_, f) => isi(a.baris, f));
    if (ada.some((v, f) => v !== f < a.frame)) ralat.push(`${mod}.${nama}: frame berisi [${ada.map(Number)}], sepatutnya ${a.frame}`);
    for (const [f] of [a.mula, a.gelung, a.tamat, a.sekali].flatMap((s) => s ?? [])) if (f >= a.frame) ralat.push(`${mod}.${nama}: frame ${f} di luar julat`);
  }
  console.log(`${id}: ${w}x${t} disemak`);
}
if (ralat.length) { console.error('GAGAL:\n' + ralat.join('\n')); process.exit(1); }
console.log(`Lulus: ${Object.values(M.animasi).flatMap(Object.keys).length} animasi`);
