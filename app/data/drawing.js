export const zUI = (sf) => Math.max(1, Math.round(2.1 * sf));   // Z: piksel skrin bagi 1 piksel art
export const dip4 = (n) => Math.ceil(n / 4) * 4;                // saiz kanvas dan tetingkap: gandaan 4 DIP

export function siapkanKanvas(kanvas, lebarDip, tinggiDip, sf) {
  const w = dip4(lebarDip), h = dip4(tinggiDip);
  kanvas.width = Math.round(w * sf); kanvas.height = Math.round(h * sf);
  kanvas.style.width = w + 'px'; kanvas.style.height = h + 'px';
  const g = kanvas.getContext('2d'); g.imageSmoothingEnabled = false; return g;
}
export function petaKeKanvas(baris, palet) {                    // 1 aksara = 1 piksel, '.' = lutsinar
  const c = new OffscreenCanvas(baris[0].length, baris.length), g = c.getContext('2d');
  baris.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== '.') { g.fillStyle = palet[ch]; g.fillRect(x, y, 1, 1); }
  }));
  return c;
}
export function sembilanPetak(src, s, w, h) {                   // sudut kekal, tepi dan tengah diregang
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const X = [[0, s, 0, s], [s, src.width - 2 * s, s, w - 2 * s], [src.width - s, s, w - s, s]];
  const Y = [[0, s, 0, s], [s, src.height - 2 * s, s, h - 2 * s], [src.height - s, s, h - s, s]];
  for (const [sx, sw, dx, dw] of X) for (const [sy, sh, dy, dh] of Y) g.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
  return c;
}
export const lukis = (g, img, x, y, Z) => g.drawImage(img, x * Z, y * Z, img.width * Z, img.height * Z);   // x, y dalam piksel art

export function selAvatar(helaian, M, mod, nama, frame) {       // pulangkan 1 frame, 168 x 88 piksel art
  const a = M.animasi[mod][nama], h = M.helaian[a.helaian], S = M.skalaEksport, H = M.tinggiSel;
  const c = new OffscreenCanvas(M.tetingkap.lebar, H), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.drawImage(helaian[a.helaian], frame * h.lebarSel * S, a.baris * H * S, h.lebarSel * S, H * S,
    M.tetingkap.sauhX - a.sauhX, 0, h.lebarSel, H);
  const d = g.getImageData(0, 0, c.width, c.height), q = d.data;
  const b = [1, 3, 5].map((i) => parseInt(M.warnaBayangLantai.slice(i, i + 2), 16));
  for (let i = 0; i < q.length; i += 4)                         // bayang lantai cerah -> hitam lutsinar
    if (q[i + 3] && q[i] === b[0] && q[i + 1] === b[1] && q[i + 2] === b[2]) q.set([8, 8, 15, 56], i);
  g.putImageData(d, 0, 0); return c;
}
