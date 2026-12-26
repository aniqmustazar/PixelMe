import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SUIS, type Notifikasi, type Peristiwa } from '../src/types.ts';
import { Otak } from '../src/brain/brain.ts';
import { masa } from '../src/brain/text.ts';
import { bahasaLain, EN, LALAI, semakBahasa, setBahasa, T, type Teks } from '../src/language.ts';

test('kamus: ruang isian sama, dan tiada teks yang tak dipakai', () => {
  const src = join(import.meta.dirname, '../src'), kod = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && f !== 'language.ts').map((f) => readFileSync(join(src, f), 'utf8')).join('\n'), ruang = (s: string) => [...s.matchAll(/\{\w+\}/g)].map(String).sort().join();
  for (const [ms, en] of Object.entries(EN)) { assert.equal(ruang(ms), ruang(en), ms); assert.ok(kod.includes(`'${ms}'`), `tak dipakai: ${ms}`); }
});
test('pilihan bahasa: hanya bentuk yang sah, dan pilihan baru sentiasa lebih baru', () => {
  for (const j of [null, 'en', {}, { kod: 'fr', pada: 1 }, { kod: 'en' }, { kod: 'en', pada: -1 }, { kod: 'en', pada: 1.5 }, { kod: 'en', pada: 1e15 }]) assert.equal(semakBahasa(j), null, JSON.stringify(j));
  const depan = Date.now() + 3_600_000, a = bahasaLain({ kod: 'ms', pada: depan }); assert.deepEqual(a, { kod: 'en', pada: depan + 1 }); assert.deepEqual(semakBahasa(a), a); assert.equal(bahasaLain(LALAI).kod, 'en');
});
test('tukar bahasa: bubble yang dah ada ikut bertukar, isi daripada AI dan user kekal', () => {
  const o = new Otak(() => Object.fromEntries(SUIS.map((s) => [s, true])) as Notifikasi), e = (jenis: Peristiwa['jenis'], x: Partial<Peristiwa> = {}) => o.terima({ v: 1, app: 'claude-code', permukaan: 'terminal', sesi: 's', projek: 'web', jenis, masa: 1, ...x }, 1);
  try {
    e('tugas_cipta', { kunci: '1' }); e('prompt', { tajuk: 'Baiki {app} dahulu' }); e('siap', { masa: 9, teks: '' }); const a = o.bubble(9)!; assert.deepEqual([a.tajuk, a.isi], ['Siap!', 'Kerja dah selesai.']);
    setBahasa('en'); const b = o.bubble(9)!; assert.deepEqual([b.id, b.tajuk, b.isi, o.rekod(9)[0]!.isi], [a.id, 'Done!', 'The work is finished.', 'The work is finished.']); assert.deepEqual(o.senarai(9).baris[0], { ikon: 'kerja', tajuk: 'Task', keterangan: 'Claude Code · not done' });
    assert.equal(T('{app} tanya: {soalan}', { app: 'Codex', soalan: 'Guna {app} atau $& ?' }), 'Codex asks: Guna {app} atau $& ?'); assert.equal(masa(4_320_000), '1 h 12 min');
    e('prompt', { masa: 10, tajuk: 'Baiki {app} dahulu' }); assert.equal(o.senarai(10).baris.find((x) => x.ikon === 'fikir')!.tajuk, 'Baiki {app} dahulu');
    const semua: Teks[] = ['Benarkan', 'Tak', 'Sesi Aktif']; assert.deepEqual(semua.map((x) => T(x)), ['Allow', 'Deny', 'Session Active']);
  } finally { setBahasa('ms'); }
});
