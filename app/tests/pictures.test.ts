// Fail gambar dalam jawapan AI: hanya gambar, dan hanya dari cakera laptop ini.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bacaGambar } from '../src/main/pictures.ts';
import { gambarLokal, semakKeLaptop } from '../src/phone/messages.ts';

const akar = realpathSync.native(mkdtempSync(join(tmpdir(), 'pixelme-gambar-'))), dalam = join(akar, 'app', 'src'); mkdirSync(dalam, { recursive: true }); mkdirSync(join(akar, 'bukti'));
const tulis = (n: string, isi: string) => { writeFileSync(join(akar, n), isi); return `base64,${Buffer.from(isi).toString('base64')}`; };
const A = tulis('bukti/a.png', 'satu'), B = tulis('bukti/dua kata.jpg', 'dua'), S = tulis('bukti/s.SVG', '<svg/>'); tulis('rahsia.txt', 'rahsia'); mkdirSync(join(akar, 'folder.png'));

test('gambar dicari dari folder sesi dan induknya, dan dari laluan penuh', async () => {
  const p = akar.replaceAll('\\', '/');
  for (const [jalan, folder] of [['bukti/a.png', akar], ['bukti/a.png', dalam], ['..\\bukti\\a.png', join(akar, 'app')], [join(akar, 'bukti/a.png'), ''], [`file:///${p}/bukti/a.png`, ''], [`/${p[0]!.toLowerCase()}${p.slice(2)}/bukti/a.png`, '']] as const) assert.equal(await bacaGambar(jalan, folder), `data:image/png;${A}`, jalan);
  assert.equal(await bacaGambar('bukti/dua%20kata.jpg', akar), `data:image/jpeg;${B}`); assert.equal(await bacaGambar('bukti/s.SVG', akar), `data:image/svg+xml;${S}`);
});
test('yang bukan gambar pada cakera laptop ditolak', async () => {
  truncateSync(join(akar, 'bukti/a.png'), 4); writeFileSync(join(akar, 'besar.png'), ''); truncateSync(join(akar, 'besar.png'), 20_000_001);
  for (const [jalan, folder] of [['tiada.png', akar], ['bukti/a.png', ''], ['bukti/a.png', 'relatif'], ['folder.png', akar], ['besar.png', akar], ['rahsia.txt', akar], ['rahsia.txt:x.png', akar], ['a.png', '\\\\127.0.0.1\\tiada'], ['\\\\127.0.0.1\\tiada\\a.png', akar], ['%5C%5C127.0.0.1%5Ctiada%5Ca.png', akar], ['//?/C:/a.png', akar]] as const) await assert.rejects(bacaGambar(jalan, folder), jalan);
});
test('laluan gambar: alamat web dan rangkaian bukan gambar laptop', () => {
  for (const u of ['a.png', 'x/y z.JPEG', 'C:\\a\\b.webp', '/c/a.svg', 'file:///C:/a.gif', '../a.bmp']) assert.ok(gambarLokal(u), u);
  for (const u of ['https://x.com/a.png', 'data:image/png', 'data:a.png', '\\\\pelayan\\a.png', '//pelayan/a.png', '\\/pelayan/a.png', 'file://pelayan/a.png', 'javascript:a.png', 'a.ts', 'png', '']) assert.ok(!gambarLokal(u), u);
  const id = 'g'.repeat(22), m = (o: object) => semakKeLaptop({ v: 1, masa: 1, t: 'gambar', id, sesi: id, jalan: 'a.png', ...o });
  assert.deepEqual(m({ lebih: 1 }), { v: 1, masa: 1, t: 'gambar', id, sesi: id, jalan: 'a.png' }); for (const o of [{ sesi: 'x' }, { sesi: undefined }, { jalan: 'a.txt' }, { jalan: 5 }, { jalan: '//x/a.png' }, { id: '' }]) assert.equal(m(o), null, JSON.stringify(o));
});
