import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mulaPelayan } from '../src/main/server.ts';
import { bacaTetapan, simpanTetapan } from '../src/main/settings.ts';
import type { Peristiwa } from '../src/types.ts';

const dapat: Peristiwa[] = [], EXT = 'chrome-extension://abc', { port, pelayan } = await mulaPelayan({ token: 'rahsia', asalExtension: EXT, pada: (p) => dapat.push(p), port: 47818 });
after(() => pelayan.close());
const baik = { v: 1, app: 'codex', permukaan: 'terminal', sesi: 's', jenis: 'prompt', masa: Date.now() };
function hantar(o: { method?: string; path?: string; h?: Record<string, string>; isi?: string } = {}): Promise<{ kod: number; badan: string }> {
  return new Promise((ok, gagal) => {
    const q = request({ host: '127.0.0.1', port, method: o.method ?? 'POST', path: o.path ?? '/peristiwa', headers: { 'content-type': 'application/json', ...(o.h ?? { 'x-pixelme-token': 'rahsia' }) } }, (r) => { let b = ''; r.on('data', (d) => b += d); r.on('end', () => ok({ kod: r.statusCode!, badan: b })); });
    q.on('error', gagal); q.end(o.isi ?? JSON.stringify(baik));
  });
}
test('hanya token atau extension kita diterima, dan badan jawapan sentiasa kosong', async () => {
  const kes: [string, Parameters<typeof hantar>[0], number][] = [
    ['token betul', {}, 204], ['tiada token', { h: {} }, 403], ['token salah', { h: { 'x-pixelme-token': 'x' } }, 403], ['extension kita', { h: { origin: EXT } }, 204],
    ['extension lain', { h: { origin: 'chrome-extension://zzz' } }, 403], ['laman web dengan token', { h: { origin: 'https://jahat.com', 'x-pixelme-token': 'rahsia' } }, 403],
    ['GET', { method: 'GET' }, 403], ['OPTIONS', { method: 'OPTIONS', h: { origin: 'https://claude.ai' } }, 403], ['Host palsu (DNS rebinding)', { h: { host: `jahat.com:${port}`, 'x-pixelme-token': 'rahsia' } }, 403],
    ['bukan JSON', { isi: 'x' }, 400], ['jenis kandungan salah', { h: { 'content-type': 'text/plain', 'x-pixelme-token': 'rahsia' } }, 415], ['bentuk salah', { isi: '{"v":1}' }, 400], ['terlalu besar', { isi: 'x'.repeat(70_000) }, 413], ['laluan lain', { path: '/sesi' }, 404], ['hai', { path: '/hai' }, 204]];
  for (const [nama, o, kod] of kes) { const r = await hantar(o); assert.equal(r.kod, kod, nama); assert.equal(r.badan, '', nama); }
  assert.equal(dapat.length, 2);
});
test('medan dipotong dan medan asing dibuang', async () => {
  await hantar({ isi: JSON.stringify({ ...baik, teks: 'x'.repeat(999), tajuk: 'y'.repeat(999), pid: 'x', rahsia: 1, masa: 9e15 }) });
  const p = dapat.at(-1)!; assert.equal(p.teks!.length, 160); assert.equal(p.tajuk!.length, 60); assert.equal(p.pid, undefined); assert.ok(!('rahsia' in p)); assert.ok(p.masa <= Date.now());
});
test('hanya mendengar di 127.0.0.1, dan cuba port seterusnya kalau sibuk', async () => {
  assert.equal((pelayan.address() as { address: string }).address, '127.0.0.1');
  const s = createServer().listen(47819, '127.0.0.1'); await new Promise((r) => s.on('listening', r));
  const b = await mulaPelayan({ token: 't', asalExtension: EXT, pada: () => undefined, port: 47819 }); assert.equal(b.port, 47820); b.pelayan.close(); s.close();
});
test('tetapan: lalai, simpan, dan fail rosak', () => {
  const d = mkdtempSync(join(tmpdir(), 'pixelme-'));
  try {
    const t = bacaTetapan(d); assert.deepEqual([t.saiz, t.kedudukan, t.munculSendiri, Object.values(t.notifikasi).every(Boolean)], ['S', null, true, true]);
    t.bahasa = { kod: 'en', pada: 5 }; t.saiz = 'B'; t.kedudukan = { x: 5, y: -6 }; t.notifikasi.siap = false; t.munculSendiri = false; simpanTetapan(d, t); assert.deepEqual(bacaTetapan(d), t);
    writeFileSync(join(d, 'tetapan.json'), '{rosak'); assert.equal(bacaTetapan(d).saiz, 'S');
    writeFileSync(join(d, 'tetapan.json'), '{"saiz":"Z","kedudukan":{"x":"a"},"notifikasi":null}'); assert.deepEqual([bacaTetapan(d).saiz, bacaTetapan(d).kedudukan], ['S', null]);
  } finally { rmSync(d, { recursive: true }); }
});
