// Baca dan tulis PNG 8-bit tanpa interlace (RGBA). Untuk skrip sahaja.
import { readFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

export function bacaPng(fail) {
  const b = readFileSync(fail), idat = [];
  let w, h, jenis, plte, trns;
  for (let i = 8; i < b.length;) {
    const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n);
    if (t === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4); jenis = d[9];
      if (d[8] !== 8 || d[12] !== 0 || ![2, 3, 6].includes(jenis)) throw new Error(`${fail}: jenis PNG tak disokong (bit ${d[8]}, warna ${jenis}, interlace ${d[12]})`);
    } else if (t === 'PLTE') plte = d; else if (t === 'tRNS') trns = d; else if (t === 'IDAT') idat.push(d);
    i += n + 12;
  }
  const c = { 2: 3, 3: 1, 6: 4 }[jenis], baris = w * c, r = inflateSync(Buffer.concat(idat)), o = Buffer.alloc(baris * h);
  for (let y = 0; y < h; y++) {
    const f = r[y * (baris + 1)];
    for (let x = 0; x < baris; x++) {
      const p = y * baris + x, a = x >= c ? o[p - c] : 0, u = y ? o[p - baris] : 0, ul = x >= c && y ? o[p - baris - c] : 0;
      const pa = Math.abs(u - ul), pb = Math.abs(a - ul), pc = Math.abs(a + u - 2 * ul);
      o[p] = r[y * (baris + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : ul][f];
    }
  }
  if (jenis === 6) return { w, h, data: o };
  const data = Buffer.alloc(w * h * 4, 255);
  for (let i = 0; i < w * h; i++) {
    if (jenis === 2) o.copy(data, i * 4, i * 3, i * 3 + 3);
    else { plte.copy(data, i * 4, o[i] * 3, o[i] * 3 + 3); data[i * 4 + 3] = trns?.[o[i]] ?? 255; }
  }
  return { w, h, data };
}
export function tulisPng(w, h, rgba) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  const mentah = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(mentah, y * (w * 4 + 1) + 1);
  const ketul = (t, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, d.length + 8)), d.length + 8); return b; };
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ketul('IHDR', ihdr), ketul('IDAT', deflateSync(mentah, { level: 9 })), ketul('IEND', Buffer.alloc(0))]);
}
