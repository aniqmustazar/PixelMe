import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Pemain } from '../src/brain/player.ts';
import type { DataSprite, Mod, NamaAnimasi } from '../src/types.ts';
const M = JSON.parse(readFileSync(new URL('../data/sprite.json', import.meta.url), 'utf8')) as DataSprite;

function jalan(p: Pemain, dari: number, sampai: number) {
  const log: { t: number; nama: NamaAnimasi; frame: number; mod: Mod }[] = [];
  for (let t = dari, had = 0; t < sampai && had < 1e5; had++) { const n = p.detik(t); log.push({ t, ...p.frame }); assert.ok(n > t); t = n; }
  return log;
}
const nama = (l: ReturnType<typeof jalan>) => l.map((x) => x.nama).filter((n, i, a) => n !== a[i - 1]);

test('RELAKS: semua aksi keluar dalam 90 saat, tiada aksi berturut sama', () => {
  for (let s = 1; s <= 200; s++) {
    let x = s; const p = new Pemain(M, 0, () => (x = (x * 16807) % 2147483647) / 2147483647);
    const l = jalan(p, 0, 600_000), awal = new Set(l.filter((a) => a.t < 90_000).map((a) => a.nama));
    assert.ok(['jam', 'minum', 'kerepek'].every((n) => awal.has(n as NamaAnimasi)), `benih ${s}`);
    const aksi = nama(l).filter((n) => n !== 'berdiri'); assert.ok(aksi.every((n, i) => n !== aksi[i - 1]));
  }
});
test('FIKIR ke KERJA ke siap ikut susunan dan masa data', () => {
  for (const mod of ['solo', 'couple'] as const) {
    const p = new Pemain(M, 0, () => 0.5); if (mod === 'couple') p.tukarMod(0);
    p.setKeadaan('FIKIR', false); let l = jalan(p, 10, 5000); assert.deepEqual(nama(l), ['fikir']); assert.equal(l[0]!.t, 10);
    assert.deepEqual(l.slice(0, 2).map((x) => x.frame), [0, 1]); assert.equal(l[1]!.t - l[0]!.t, M.animasi[mod].fikir.mula![0]![1]);
    p.setKeadaan('KERJA', false); l = jalan(p, 5000, 32_000);
    assert.equal(l[0]!.frame, M.animasi[mod].fikir.tamat![0]![0]); assert.deepEqual(nama(l).slice(0, 4), ['fikir', 'tulis', 'taip', 'tulis']);
    const kini = p.frame.nama; p.setKeadaan('RELAKS', true); l = jalan(p, 32_000, 36_000);
    assert.equal(l[0]!.frame, M.animasi[mod][kini].tamat![0]![0]); assert.deepEqual(nama(l), [kini, 'berdiri']);
  }
});
test('paparan minimum 1.2 saat, interrupt terus berdiri', () => {
  const p = new Pemain(M, 0, () => 0.5); p.setKeadaan('FIKIR', false); p.detik(100); p.setKeadaan('RELAKS', false);
  p.detik(1299); assert.equal(p.frame.nama, 'fikir'); p.detik(1300); assert.equal(p.frame.nama, 'berdiri');
});
test('PERLU: jam lebih kurang setiap 12 saat', () => {
  const p = new Pemain(M, 0, () => 0.5); p.setKeadaan('PERLU', false); const l = jalan(p, 0, 60_000);
  assert.ok(l.every((x) => x.nama === 'berdiri' || x.nama === 'jam')); const m = l.filter((x, i) => x.nama === 'jam' && l[i - 1]?.nama !== 'jam').map((x) => x.t);
  assert.ok(m.length >= 3 && m.slice(1).every((t, i) => t - m[i]! >= 12_000 && t - m[i]! < 13_500), String(m));
});
test('lambai sambung keadaan semasa, tukar mod batalkan lambai', () => {
  const p = new Pemain(M, 0, () => 0.5); p.setKeadaan('KERJA', false); p.detik(0); p.lambai(2000); assert.equal(p.frame.nama, 'lambai');
  assert.deepEqual(nama(jalan(p, 2000, 5000)), ['lambai', 'tulis']);
  p.lambai(5000); p.lambai(5100); p.tukarMod(5200); assert.deepEqual([p.frame.nama, p.frame.mod, p.melambai], ['tulis', 'couple', false]);
});
