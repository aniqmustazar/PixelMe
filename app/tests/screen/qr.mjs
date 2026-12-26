// Pembaca QR kecil (aras M, tanpa pembetulan ralat) supaya ujian membaca QR yang benar-benar dilukis pada panel.
const BLOK = { 5: [[2, 43]], 6: [[4, 27]], 7: [[4, 31]], 8: [[2, 38], [2, 39]] }, SEJAJAR = { 5: [30], 6: [34], 7: [22, 38], 8: [24, 42] };
export function bacaQr(q) {
  const n = q.length, v = (n - 17) / 4, b = (y, x) => (q[y][x] ? 1 : 0), titik = [6, ...SEJAJAR[v]], fungsi = Array.from({ length: n }, () => Array(n).fill(false));
  const kotak = (y0, x0, h, w) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (y >= 0 && x >= 0 && y < n && x < n) fungsi[y][x] = true; };
  kotak(0, 0, 9, 9); kotak(0, n - 8, 9, 8); kotak(n - 8, 0, 8, 9); kotak(6, 0, 1, n); kotak(0, 6, n, 1); if (v >= 7) { kotak(0, n - 11, 6, 3); kotak(n - 11, 0, 3, 6); }
  for (const y of titik) for (const x of titik) if (!((y === 6 && x === 6) || (y === 6 && x === n - 7) || (y === n - 7 && x === 6))) kotak(y - 2, x - 2, 5, 5);
  let f = 0; for (const [y, x] of [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4]]) f = f << 1 | b(y, x); f ^= 0b10101; if (f >> 3 !== 0) throw new Error('bukan aras M'); const t = f & 7;
  const topeng = [(y, x) => (y + x) % 2, (y) => y % 2, (_y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (y, x) => (y * x) % 2 + (y * x) % 3, (y, x) => ((y * x) % 2 + (y * x) % 3) % 2, (y, x) => ((y + x) % 2 + (y * x) % 3) % 2][t];
  const bit = []; let naik = true; for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let i = 0; i < n; i++) { const y = naik ? n - 1 - i : i; for (const c of [x, x - 1]) if (!fungsi[y][c]) bit.push(b(y, c) ^ (topeng(y, c) === 0 ? 1 : 0)); } naik = !naik; }
  const kata = []; for (let i = 0; i + 8 <= bit.length; i += 8) kata.push(parseInt(bit.slice(i, i + 8).join(''), 2));
  const saiz = BLOK[v].flatMap(([k, d]) => Array(k).fill(d)), isi = saiz.map(() => []); let i = 0; for (let k = 0; k < Math.max(...saiz); k++) saiz.forEach((d, j) => { if (k < d) isi[j].push(kata[i++]); });
  const s = isi.flat().map((x) => x.toString(2).padStart(8, '0')).join(''); if (s.slice(0, 4) !== '0100') throw new Error('bukan mod bait'); const p = parseInt(s.slice(4, 12), 2);
  return Buffer.from(Array.from({ length: p }, (_, k) => parseInt(s.slice(12 + k * 8, 20 + k * 8), 2))).toString('utf8');
}
