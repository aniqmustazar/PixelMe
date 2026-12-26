import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// @ts-expect-error skrip JS tanpa jenis
import { bacaPng } from '../scripts/png.mjs';
import { Pemain } from '../src/brain/player.ts';
import type { DataSprite, Mod, NamaAnimasi } from '../src/types.ts';
const M = JSON.parse(readFileSync(new URL('../data/sprite.json', import.meta.url), 'utf8')) as DataSprite;

test('kepala lelaki kekal di lajur 36 pada frame pertama setiap gaya berdiri, solo dan couple', () => {
  for (const mod of ['solo', 'couple'] as const) for (const nama of ['berdiri', 'jam', 'minum', 'kerepek', 'lambai'] as const) {
    const a = M.animasi[mod][nama], h = M.helaian[a.helaian]!, p = bacaPng(new URL(`../assets/${h.fail}`, import.meta.url)) as { w: number; data: Buffer };
    let kiri = 1e9, kanan = -1;
    for (let y = 4; y < 18; y++) for (let x = a.sauhX - 22; x < a.sauhX + 19; x++) {
      const i = ((a.baris * M.tinggiSel + y) * 4 * p.w + x * 4) * 4, [r, g, b, al] = p.data.subarray(i, i + 4) as unknown as [number, number, number, number];
      if (al && r < 80 && g < 45 && b < 50 && r >= b) { kiri = Math.min(kiri, x); kanan = Math.max(kanan, x); }
    }
    assert.equal((kiri + kanan) / 2 - a.sauhX + M.tetingkap.sauhX, 36, `${mod} ${nama}`);
  }
});
test('semua 16 animasi main, dan setiap frame ikut tempoh dalam data', () => {
  const dilihat = new Set<string>();
  for (const mod of ['solo', 'couple'] as Mod[]) {
    const p = new Pemain(M, 0, () => 0.5); if (mod === 'couple') p.tukarMod(0);
    let t = 0;
    for (const [k, ms] of [['RELAKS', 90_000], ['FIKIR', 5000], ['KERJA', 20_000], ['RELAKS', 3000]] as const) {
      p.setKeadaan(k, true); if (ms === 3000) p.lambai(t);
      for (const had = t + ms; t < had;) {
        const n = p.detik(t), f = p.frame, a = M.animasi[mod][f.nama as NamaAnimasi];
        dilihat.add(`${mod}/${f.nama}`);
        assert.ok([a.mula, a.gelung, a.tamat, a.sekali].flatMap((l) => l ?? []).some(([fr, m]) => fr === f.frame && m >= n - t), `${mod} ${f.nama} ${f.frame} ${n - t}`);
        t = n;
      }
    }
  }
  assert.equal(dilihat.size, 16, [...dilihat].join());
});
