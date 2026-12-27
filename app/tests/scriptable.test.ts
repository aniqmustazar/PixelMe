import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { kunci, rahsiaBaru, tutup } from '../src/phone/crypto.ts';
import type { MesejWidget } from '../src/phone/messages.ts';
// @ts-expect-error skrip JS tanpa jenis
import { butangWidget, gelangWidget, jalankan } from './screen/scriptable.mjs';

test('butang segar: gelang bertukar setiap tekan, satu permintaan sahaja, dan kekal semasa laptop terputus', async () => {
  const kod = rahsiaBaru(), cache = mkdtempSync(join(tmpdir(), 'pixelme-')), png = Buffer.from('gambar').toString('base64'); let ada = true;
  const m = (): MesejWidget => ({ v: 1, t: 'widget', masa: Date.now(), png, putus: png, kerja: false, kotak: [{ x: 4, y: 4, w: 78, h: 38, id: '', buat: 'segar' }] });
  const rumah = createServer((_, r) => r.end(JSON.stringify(ada ? { ada, d: tutup(m(), kunci(kod, 'ke-telefon')) } : { ada }))); await new Promise<void>((s) => rumah.listen(0, '127.0.0.1', s));
  try {
    const skrip = (await build({ entryPoints: [join(import.meta.dirname, '../src/scriptable/pixelme.ts')], bundle: true, format: 'esm', write: false })).outputFiles[0]!.text;
    const o = { alamat: `http://127.0.0.1:${(rumah.address() as AddressInfo).port}`, cache, keychain: { pixelme: JSON.stringify({ rumah: 'https://rumah.uji', kod }) } };
    const W = (family: string, aksi?: string) => jalankan(skrip, { ...o, family, aksi }), nilai = (w: { widget: unknown }) => gelangWidget(w.widget).nilai;
    let w = await W('medium'); const [b] = butangWidget(w.widget); assert.deepEqual([b.x, b.y, b.w, b.h, b.id], [4, 4, 78, 38, 'segar:sederhana']); assert.equal(nilai(w), 0); assert.equal(gelangWidget(w.widget).isi[0].aksi.id, b.id, 'aksi di dalam gelang, bukan di luarnya');
    w = await W('medium', b.id); assert.equal(nilai(w), 100); assert.deepEqual([w.aksi.minta.length, w.aksi.widget, w.minta.length], [0, null, 1]);
    assert.equal(nilai(await W('medium')), 100, 'segar sendiri tak menggerakkan gelang'); assert.equal(nilai(await W('large')), 0, 'widget lain ada giliran sendiri');
    w = await W('medium', b.id); assert.equal(nilai(w), 0);
    ada = false; w = await W('medium', b.id); assert.equal(nilai(w), 100); assert.equal(butangWidget(w.widget)[0].id, b.id);
    w = await W('medium', 'allow:'); assert.equal(w.aksi.minta.length, 0);
    const a = await jalankan(skrip, { ...o, family: null }); assert.equal(a.boleh({ url: a.laman }), true); assert.equal(a.boleh({ url: 'https://rumah.uji.jahat.com/' }), false, 'laman lain tak menggantikan PixelMe'); assert.equal(a.safari, 'https://rumah.uji.jahat.com/');
  } finally { rumah.close(); rmSync(cache, { recursive: true, force: true }); }
});
