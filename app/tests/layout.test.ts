import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jepitAvatar, KUMPULAN, letak, susunBubble, zAvatar, type Geometri } from '../src/layout.ts';
import { zUI } from '../data/drawing.js';

const G = (sf: number, x: number, y: number, mod: 'solo' | 'couple' = 'solo', saiz: 'K' | 'S' | 'B' = 'S'): Geometri =>
  ({ sf, Za: zAvatar(saiz, sf), avatar: { x, y }, kawasan: { x: 0, y: 0, w: 1536, h: 912 }, kumpulan: KUMPULAN[mod] });

test('sama dengan ukuran gambar rujukan pada 125%', () => {
  const g = G(1.25, 400, 500), l = letak(g, 132, 46, 38);
  assert.deepEqual(l, { x: -2 * 3, y: -49 * 3, sisi: 'atas' });
  assert.deepEqual(letak(G(1.25, 400, 0), 132, 46, 38), { x: 64 * 3, y: 4 * 3, sisi: 'kanan' });
});
test('bubble, mini, butang dan panel sentiasa penuh dalam skrin di setiap penjuru dan skala', () => {
  for (const sf of [1, 1.25, 1.5, 1.75, 2, 2.5]) for (const saiz of ['K', 'S', 'B'] as const) for (const mod of ['solo', 'couple'] as const)
    for (const x of [-1e4, 300, 700, 1e4]) for (const y of [-1e4, 400, 1e4]) {
      const g = G(sf, 0, 0, mod, saiz), Z = zUI(sf); Object.assign(g.avatar, jepitAvatar({ x, y }, [KUMPULAN[mod][0], 6, KUMPULAN[mod][1], 85], g.kawasan, g.Za, sf));
      for (const [w, h, mini] of [[118 + 33, 60, false], [21, 19, true]] as const) {
        const s = susunBubble(g, { w, h, mini }, true)!, t = s.tetingkap, b = s.bingkai!, e = s.ekor!, ket = `${sf} ${saiz} ${mod} ${x},${y} ${mini}`;
        assert.ok(t.x + b.x / sf >= -1 && t.y + b.y / sf >= -1 && t.x + (b.x + b.w) / sf <= 1537 && t.y + (b.y + b.h) / sf <= 913, ket);
        assert.ok(t.w % 4 === 0 && t.h % 4 === 0, ket); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= t.w * sf + 1 && b.y + b.h <= t.h * sf + 1, ket);
        assert.ok(e.x >= 0 && e.y >= 0, ket); assert.ok(t.x + s.butang!.x / sf >= -1, ket);
        if (e.arah === 'bawah') assert.ok(e.x - b.x >= 5 * Z && b.x + b.w - e.x - 10 * Z >= 4 * Z, ket);
      }
    }
});
