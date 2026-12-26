// Bina ikon app ikut bahagian 7.7 daripada data piksel dan sprite asal: node scripts/icons.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bacaPng, tulisPng } from './png.mjs';
const app = join(import.meta.dirname, '..'), json = (f) => JSON.parse(readFileSync(join(app, 'data', f), 'utf8'));
const U = json('ui.json'), M = json('sprite.json'), N = 42, S = M.skalaEksport, peta = U.peta.butang, tepi = 4;
const rgba = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(255);
const petak = (v) => (v < tepi ? v : v >= N - tepi ? v - N + peta.length : tepi); // 9 petak: tengah diregang
const a = M.animasi.solo.berdiri, h = M.helaian[a.helaian], helaian = bacaPng(join(app, 'assets', h.fail)), frame = a.gelung[0][0];
const art = Buffer.alloc(N * N * 4);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const k = peta[petak(y)][petak(x)]; if (k === '.') continue;
  let w = rgba(U.palet[k]);
  if (k !== 'K') { // garis luar butang kekal di atas
    const p = ((((a.baris * M.tinggiSel + y + 1) * S) * helaian.w) + (frame * h.lebarSel + x - 21 + a.sauhX) * S) * 4;
    if (helaian.data[p + 3]) w = [...helaian.data.subarray(p, p + 4)];
  }
  art.set(w, (y * N + x) * 4);
}
const besar = Buffer.alloc(256 * 256 * 4);
for (let y = 0; y < N * 6; y++) for (let x = 0; x < N * 6; x++) art.copy(besar, ((y + 2) * 256 + x + 2) * 4, (Math.floor(y / 6) * N + Math.floor(x / 6)) * 4, (Math.floor(y / 6) * N + Math.floor(x / 6)) * 4 + 4);
/** Purata kawasan dengan alfa pradarab. */
function kecil(n) {
  const o = Buffer.alloc(n * n * 4), r = 256 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const j = [0, 0, 0, 0]; let berat = 0;
    for (let v = Math.floor(y * r); v < Math.ceil((y + 1) * r); v++) for (let u = Math.floor(x * r); u < Math.ceil((x + 1) * r); u++) {
      const b = (Math.min(v + 1, (y + 1) * r) - Math.max(v, y * r)) * (Math.min(u + 1, (x + 1) * r) - Math.max(u, x * r)), p = (v * 256 + u) * 4, al = besar[p + 3] / 255 * b;
      for (let c = 0; c < 3; c++) j[c] += besar[p + c] * al; j[3] += al; berat += b;
    }
    if (j[3]) o.set([j[0] / j[3], j[1] / j[3], j[2] / j[3], j[3] / berat * 255].map(Math.round), (y * n + x) * 4);
  }
  return o;
}
function dib(n, d) { // BMP 32-bit untuk saiz kecil, supaya semua bahagian Windows boleh baca
  const topeng = Math.ceil(n / 32) * 4 * n, b = Buffer.alloc(40 + n * n * 4 + topeng);
  b.writeUInt32LE(40, 0); b.writeInt32LE(n, 4); b.writeInt32LE(n * 2, 8); b.writeUInt16LE(1, 12); b.writeUInt16LE(32, 14); b.writeUInt32LE(n * n * 4 + topeng, 20);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = (y * n + x) * 4, q = 40 + ((n - 1 - y) * n + x) * 4; b.set([d[p + 2], d[p + 1], d[p], d[p + 3]], q); }
  return b;
}
const saiz = [256, 128, 64, 48, 32, 24, 16], imej = saiz.map((n) => (n === 256 ? tulisPng(256, 256, besar) : dib(n, kecil(n))));
const kepala = Buffer.alloc(6 + 16 * saiz.length); kepala.writeUInt16LE(1, 2); kepala.writeUInt16LE(saiz.length, 4);
let letak = kepala.length;
saiz.forEach((n, i) => { const o = 6 + i * 16; kepala[o] = kepala[o + 1] = n % 256; kepala.writeUInt16LE(1, o + 4); kepala.writeUInt16LE(32, o + 6); kepala.writeUInt32LE(imej[i].length, o + 8); kepala.writeUInt32LE(letak, o + 12); letak += imej[i].length; });
for (const d of ['build', '../out']) mkdirSync(join(app, d), { recursive: true });
writeFileSync(join(app, 'build/icon.ico'), Buffer.concat([kepala, ...imej]));
for (const n of [16, 32, 48, 128]) writeFileSync(join(app, '../extension', `icon${n}.png`), tulisPng(n, n, kecil(n)));

// Banding dengan contoh 10 dalam gambar rujukan, kalau ada (4 piksel skrin bagi 1 piksel art, mula di 36, 1560).
const rujukan = join(app, '../private/prompts/PixelMe_UI_rujukan.png');
if (existsSync(rujukan)) {
  const r = bacaPng(rujukan); let beza = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = (y * N + x) * 4, q = ((1560 + y * 4 + 2) * r.w + 36 + x * 4 + 2) * 4; if (art[p + 3] && [0, 1, 2].some((c) => Math.abs(art[p + c] - r.data[q + c]) > 2)) beza++; }
  console.log(`Piksel berbeza daripada rujukan: ${beza} daripada ${N * N}`);
}
console.log('Ikon siap.');
writeFileSync(join(app, '../out/ikon.png'), tulisPng(256, 256, besar));
