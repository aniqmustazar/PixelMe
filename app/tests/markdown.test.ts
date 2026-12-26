import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jawapanPenuh } from '../src/brain/text.ts';
import { baris, hurai, type Blok, type Isi } from '../src/pwa/markdown.ts';

const rata = (x: Isi): string => x.map((q) => (typeof q === 'string' ? q : rata(q.isi))).join('');
const semua = (b: Blok[]): string => b.map((x) => (x.j === 'garis' ? '' : x.j === 'kod' ? x.teks : x.j === 'petikan' ? semua(x.isi) : x.j === 'jadual' ? [x.kepala, ...x.baris].map((r) => r.map(rata).join(' ')).join('\n') : rata(x.isi))).join('\n');

test('jadual: lajur nombor ke kanan, sel kurang atau lebih tak hilang, dan paip yang dilarikan', () => {
  const [a, t, z] = hurai('Dibaiki:\n| Bahagian | Dulu | Kini |\n|---|---|---|\n| 2.0 Fasa A: Masalah | 5 | 4 |\n| `a\\|b` | 6 |\n| c | 1 | 2 | lebih |\n\nTamat.');
  assert.ok(a?.j === 'teks' && t?.j === 'jadual' && z?.j === 'teks'); assert.deepEqual(t.baris.map((r) => r.map(rata)), [['2.0 Fasa A: Masalah', '5', '4'], ['a|b', '6', ''], ['c', '1', '2 | lebih']]); assert.deepEqual(t.kanan, [false, true, false]);
  const [u] = hurai('a | b\n:-- | --:\nx | y'); assert.ok(u?.j === 'jadual'); assert.deepEqual(u.kanan, [false, true]);
  assert.equal(hurai('a | b biasa\nbukan jadual')[0]?.j, 'teks');
});
test('blok: tajuk, senarai bersarang, kotak semak, petikan, garis dan kod', () => {
  assert.deepEqual(hurai('## Tajuk\n- satu\n  - dua\n    sambungan\n3. tiga\n- [x] siap\n---\n> petik\n\n  ```mermaid\n  graph TD\n    A-->B\n  ```').map((x) => (x.j === 'item' ? [x.j, x.aras, x.tanda, rata(x.isi)] : x.j === 'kod' ? [x.j, x.bahasa, x.teks] : [x.j])),
    [['tajuk'], ['item', 1, '•', 'satu'], ['item', 2, '•', 'dua\nsambungan'], ['item', 1, '3.', 'tiga'], ['item', 1, '☑', 'siap'], ['garis'], ['petikan'], ['kod', 'mermaid', 'graph TD\n  A-->B']]);
  assert.deepEqual(hurai('```js\nbelum ditutup | x\n# bukan tajuk'), [{ j: 'kod', bahasa: 'js', teks: 'belum ditutup | x\n# bukan tajuk' }]);
});
test('dalam baris: nama fail dengan _ kekal, pautan jadi nama, dan HTML hanya tulisan', () => {
  assert.deepEqual(baris('Laporan_Contoh_Akhir 2 * 3 * 4 **tebal _dua_** `**kod**`'), ['Laporan_Contoh_Akhir 2 * 3 * 4 ', { g: 'tebal', isi: ['tebal ', { g: 'condong', isi: ['dua'] }] }, ' ', { g: 'kod', isi: ['**kod**'] }]);
  assert.equal(rata(baris('[Laporan_Contoh_Akhir.docx](Kumpulan/Kerja%204/x (1).docx), [laman](https://contoh.com/a?b=c) ![carta](a.png)')), 'Laporan_Contoh_Akhir.docx, laman (contoh.com) Gambar: carta');
  assert.deepEqual(baris('[a](x/b.png "t") [w](https://x.com/b.png)'), [{ g: 'pautan', isi: ['a'], fail: 'x/b.png' }, ' ', { g: 'pautan', isi: ['w'] }, ' (x.com)']);
  assert.deepEqual(baris('<img src=x onerror=alert(1)>'), ['<img src=x onerror=alert(1)>']);
});
test('tiada perkataan yang hilang, dan teks pelik tak menggantung', () => {
  const s = '# Satu\nDua *tiga* __empat__ ~~lima~~\n1) enam\n\ttujuh\n| lapan | sembilan |\n| sepuluh |\n|--|\n> > sebelas\n*duabelas\n[tigabelas](\n\\*empatbelas\\*'; for (const w of s.match(/[a-zA-Z]{3,}/g)!) assert.ok(semua(hurai(s)).includes(w), w);
  const t = performance.now(); for (const x of ['>', '**', '[', '`', '_a', '*_', '| ', '![](', '- ', '~~a']) assert.ok(hurai(x.repeat(Math.ceil(4000 / x.length)))); assert.ok(performance.now() - t < 1500, `${performance.now() - t} ms`);
});
test('jawapan dihantar dengan format, tetapi tanda tak boleh menyorokkan rahsia', () => {
  assert.equal(jawapanPenuh('## Siap\n\n\n\n- **Butang** `a`'), '## Siap\n\n- **Butang** `a`');
  for (const s of ['**password:** hunter2x', '**password**: hunter2x', '`password`: `hunter2x`', '- **token** = `hunter2x`', '__x__ password: **hunter2x**', '| a |\n|---|\n| **password:** hunter2x |']) assert.ok(!jawapanPenuh(s).includes('hunter2x'), s);
  const p = jawapanPenuh(`\`\`\`\n${'a'.repeat(4000)}`); assert.deepEqual(hurai(p).map((x) => x.j), ['kod', 'teks']); assert.ok(p.endsWith('Selebihnya di laptop.'));
});
