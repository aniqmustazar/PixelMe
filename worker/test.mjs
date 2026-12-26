// Ujian rumah (bahagian 13.2) terhadap wrangler dev tempatan: node test.mjs
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { request } from 'node:http';
import { test, after } from 'node:test';
import { mulaTempatan } from './local.mjs';
const R = await mulaTempatan(8791); after(() => R.tutup());
const jeda = (ms) => new Promise((r) => setTimeout(r, ms)), rawak = () => randomBytes(32).toString('base64url'), hash = (t) => createHash('sha256').update(t).digest('hex');
/** Soket ujian: `m` ialah semua mesej, `kod` ialah kod tutup. */
async function soket(siapa, token) {
  const w = new WebSocket(`${R.alamat.replace('http', 'ws')}/api/ws`, ['pixelme', `${siapa}.${token}`]), s = { w, m: [], kod: 0, hantar: (o) => w.send(typeof o === 'string' ? o : JSON.stringify(o)), ada: async (f, ms = 2000) => { for (let i = 0; i < ms / 20; i++) { const x = s.m.find(f); if (x) return x; await jeda(20); } return null; } };
  w.onmessage = (e) => { s.m.push(e.data === 'pong' ? 'pong' : JSON.parse(e.data)); }; w.onclose = (e) => { s.kod = e.code; }; await new Promise((ok) => { w.onopen = ok; w.onerror = ok; }); await jeda(80); return s;
}
/** Sambungan yang mesti ditolak: kod tutup, dan tiada satu mesej pun diterima sebelum itu. Had 2 saat, sebab laptop yang sibuk lambat menghantar kod tutup. */
async function ditolak(siapa, token) { const t0 = Date.now(), s = await soket(siapa, token); while (!s.kod && Date.now() - t0 < 2000) await jeda(10); if (process.env.UKUR) console.log(`ditolak ${s.kod} ${Date.now() - t0} ms`); assert.deepEqual(s.m, []); return s.kod; }
const http = (laluan, o = {}) => fetch(R.alamat + laluan, o), auth = (t) => ({ Authorization: `Bearer ${t}` }), T = rawak(), T2 = rawak();

test('token salah, tiada token dan Origin lain ditolak', async () => {
  assert.equal(await ditolak('laptop', rawak()), 4401); assert.equal(await ditolak('telefon', T), 4401, 'belum didaftarkan'); assert.equal(await ditolak('telefon', R.rahsia), 4401); assert.equal(await ditolak('laptop', 'pendek'), 4401);
  assert.equal((await http('/api/widget?k=kecil')).status, 401); assert.equal((await http('/api/widget?k=kecil', { headers: auth(R.rahsia) })).status, 401); assert.equal((await http('/api/jawab', { method: 'POST', body: 'abc', headers: auth(T) })).status, 401);
  assert.equal((await http(`/api/widget?k=kecil&token=${T}`)).status, 401); assert.equal((await http('/api/ws')).status, 426); 
  assert.equal(await new Promise((ok) => request(`${R.alamat}/api/widget?k=kecil`, { headers: { ...auth(T), Origin: 'https://jahat.com' } }, (r) => { r.resume(); ok(r.statusCode); }).end()), 403);
});
test('app web: CSP, tak diindeks, dan fail wujud', async () => {
  const r = await http('/'), h = r.headers; assert.equal(r.status, 200); assert.match(h.get('content-security-policy') ?? '', /^default-src 'none'.*frame-ancestors 'none'/); assert.deepEqual([h.get('x-robots-tag'), h.get('referrer-policy')], ['noindex', 'no-referrer']);
  for (const f of ['app.js', 'sw.js', 'pixelme.txt', 'manifest.webmanifest', 'icon180.png']) assert.equal((await http(`/${f}`)).status, 200, f); assert.ok(!('start_url' in await (await http('/manifest.webmanifest')).json()));
});
test('laptop dan telefon: mesej lalu, ping, widget dan jawab', async () => {
  const l = await soket('laptop', R.rahsia); l.hantar({ t: 'token', hash: [hash(T)] }); assert.ok(await l.ada((m) => m.t === 'token_ok'));
  const p = await soket('telefon', T); assert.deepEqual((await p.ada((m) => m.t === 'laptop')).ada, true); assert.ok(await l.ada((m) => m.t === 'telefon' && m.n === 1));
  l.hantar({ t: 'sulit', d: 'abc_-' }); assert.ok(await p.ada((m) => m.t === 'sulit' && m.d === 'abc_-')); p.hantar({ t: 'sulit', d: 'balas' }); assert.ok(await l.ada((m) => m.t === 'sulit' && m.d === 'balas'));
  l.hantar('ping'); assert.ok(await l.ada((m) => m === 'pong'));
  l.w.addEventListener('message', (e) => { if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'widget') l.hantar({ t: 'balas', no: m.no, d: `W${m.k}` }); if (m.t === 'jawab') l.hantar({ t: 'balas', no: m.no, d: `J${m.d}` }); });
  assert.deepEqual(await (await http('/api/widget?k=besar', { headers: auth(T) })).json(), { ada: true, d: 'Wbesar' }); assert.equal((await http('/api/widget?k=lain', { headers: auth(T) })).status, 400);
  assert.deepEqual(await (await http('/api/jawab', { method: 'POST', body: 'xyz', headers: auth(T) })).json(), { ada: true, d: 'Jxyz' });
  // Telefon tak boleh menyamar sebagai laptop.
  const n = l.m.length; p.hantar({ t: 'token', hash: [hash(T2)] }); p.hantar({ t: 'balas', no: 1, d: 'x' }); p.hantar('{rosak'); p.hantar('null'); p.hantar({ t: 'sulit', d: 'a b' }); p.hantar({ t: 'sulit', d: 5 }); p.hantar({ t: 'sulit', d: 'x'.repeat(20_000) }); await jeda(200); assert.equal(l.m.length, n, 'tiada apa sampai ke laptop'); assert.equal(await ditolak('telefon', T2), 4401);
  assert.equal((await http('/api/jawab', { method: 'POST', body: 'x'.repeat(16_385), headers: auth(T) })).status, 413); assert.equal((await http('/api/jawab', { method: 'POST', body: '{"a":1}', headers: auth(T) })).status, 400); assert.equal((await http('/api/lain', { headers: auth(T) })).status, 404);
  p.hantar('x'.repeat(1_048_577)); await jeda(300); assert.equal(p.kod, 1009, 'mesej lebih 1 MB');

  // Sambungan laptop baru menggantikan yang lama, dan telefon tak diberitahu "terputus".
  const q = await soket('telefon', T), l2 = await soket('laptop', R.rahsia); await jeda(200); assert.equal(l.kod, 4000); assert.ok(!q.m.some((m) => m.ada === false), 'tiada kelipan terputus');
  // Laptop tiada: jawapan ditolak dan tak disimpan.
  const lama = Date.now(); l2.w.close(); const x = await q.ada((m) => m.ada === false); assert.ok(x && x.sejak >= lama - 50);
  const r = await http('/api/jawab', { method: 'POST', body: 'lewat', headers: auth(T) }); assert.equal(r.status, 503); assert.equal((await r.json()).ada, false); q.hantar({ t: 'sulit', d: 'lewat' });
  const w = await (await http('/api/widget?k=kecil', { headers: auth(T) })).json(); assert.deepEqual([w.ada, typeof w.sejak], [false, 'number']);
  const l3 = await soket('laptop', R.rahsia); await jeda(300); assert.ok(!l3.m.some((m) => m.t === 'jawab' || m.t === 'sulit'), 'jawapan lama tak dihantar kemudian'); assert.ok(await q.ada((m) => m.ada === true));
  // Laptop yang tak menjawab: had 5 saat.
  const t0 = Date.now(); assert.equal((await http('/api/jawab', { method: 'POST', body: 'diam', headers: auth(T) })).status, 503); assert.ok(Date.now() - t0 >= 4900 && Date.now() - t0 < 6500);
  // Putuskan: soket telefon ditutup dan token mati.
  l3.hantar({ t: 'token', hash: [] }); await jeda(300); assert.equal(q.kod, 4401); assert.equal((await http('/api/widget?k=kecil', { headers: auth(T) })).status, 401); assert.equal(await ditolak('telefon', T), 4401); l3.w.close();
});
