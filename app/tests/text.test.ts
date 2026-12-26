import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masa, ringkasan, sebabRalat, tempat, tindakan, tutupRahsia } from '../src/brain/text.ts';

test('ringkasan', () => {
  assert.equal(ringkasan('## Siap\n\nIsi'), 'Siap');
  assert.equal(ringkasan('```js\nx()\n```\nFail `app.js` v1.2 dah **dibaiki**. Lagi satu.'), 'Fail app.js v1.2 dah dibaiki.');
  assert.equal(ringkasan('- Lihat [laman](https://a.b/c) di https://x.y sekarang'), 'Lihat laman di sekarang');
  assert.equal(ringkasan('```\nkod tak tutup'), 'Kerja dah selesai.');
  assert.equal(ringkasan(''), 'Kerja dah selesai.');
  assert.equal([...ringkasan('a'.repeat(200))].length, 90);
});
test('tindakan', () => {
  assert.equal(tindakan('Bash:1', 'npm install'), 'jalankan arahan: npm install');
  assert.equal(tindakan('Edit:1', 'C:\\a\\b\\index.html'), 'ubah fail: index.html');
  assert.equal(tindakan('WebFetch:1', 'https://contoh.com/a?b'), 'buka laman: contoh.com');
  assert.equal(tindakan('mcp__drive__search_files:1', ''), 'guna alat: search_files');
  assert.equal(tindakan('apply_patch:1', '*** Begin Patch\n*** Update File: src/a.ts\n@@'), 'ubah fail: a.ts');
  assert.ok([...tindakan('Bash:1', 'x'.repeat(99))].length <= 60);
});
test('rahsia ditutup, teks biasa kekal', () => {
  for (const [a, b] of [['curl -H "Authorization: Bearer abc123"', 'abc123'], ['export API_KEY=hunter2', 'hunter2'], ['mysql --password hunter2', 'hunter2'], ['git clone https://u:p4ss@x.com/r', 'p4ss'],
    ['sk-ant-api03-abcdefgh', 'abcdefgh'], ['ghp_abcdefghijklmnop', 'abcdefghijklmnop'], ['PASSWORD: "dua kata"', 'dua kata'], ['x eyJhbGciOiJIUzI1NiJ9.eyJz.abc', 'eyJhb']] as const) {
    assert.ok(!tutupRahsia(a).includes(b), a); assert.ok(tutupRahsia(a).includes('•••'), a);
  }
  for (const s of ['npm install', 'git commit -m "tukar token lama"', 'baiki halaman password reset', 'cat src/brain/text.ts']) assert.equal(tutupRahsia(s), s);
});
test('masa, tempat, sebab', () => {
  assert.deepEqual([masa(40_000), masa(240_000), masa(4_320_000)], ['40 s', '4 min', '1 j 12 min']);
  assert.equal(tempat('codex', 'desktop'), 'app ChatGPT'); assert.equal(tempat('claude-code', 'desktop'), 'app Claude');
  assert.equal(sebabRalat('authentication_failed'), 'Perlu log masuk semula.'); assert.equal(sebabRalat('server_error'), 'Pelayan sibuk. Cuba lagi sekejap.'); assert.equal(sebabRalat('unknown'), 'Kerja terhenti sebab ralat.');
});
