import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify } from 'node:crypto';
import nacl from 'tweetnacl';
import { b64, buka, dariB64, dariUtf8, kunci, rahsiaBaru, rahsiaSah, token, tutup, utf8 } from '../src/phone/crypto.ts';
import { bersih, semakKeLaptop, semakKeTelefon } from '../src/phone/messages.ts';
import { langgananSah, sulitkan, tolak, vapid, vapidBaru } from '../src/main/web-push.ts';

test('utf8 dan base64url sama dengan Node', () => {
  for (const s of ['', 'a', 'é·…', '😀 siap\n', 'x'.repeat(20_000) + '漢']) { assert.deepEqual(Buffer.from(utf8(s)), Buffer.from(s)); assert.equal(dariUtf8(utf8(s)), s); }
  assert.equal(dariUtf8(utf8('a\ud800b')), 'a\ufffdb');
  for (let n = 0; n < 70; n++) { const b = nacl.randomBytes(n); assert.equal(b64(b), Buffer.from(b).toString('base64url')); assert.deepEqual(dariB64(b64(b)), b); }
  assert.equal(dariB64('a+b/'), null); assert.equal(dariB64('abcde'), null);
});
test('kunci diterbitkan ikut kegunaan, dan ikut formula dalam arahan', () => {
  const r = rahsiaBaru(); assert.ok(rahsiaSah(r)); assert.ok(!rahsiaSah(r + 'a')); assert.ok(!rahsiaSah(null));
  const jangka = createHash('sha512').update(Buffer.concat([Buffer.from('pixelme:ke-telefon:'), Buffer.from(r, 'base64url')])).digest().subarray(0, 32);
  assert.deepEqual(Buffer.from(kunci(r, 'ke-telefon')), jangka); assert.notDeepEqual(kunci(r, 'ke-laptop'), kunci(r, 'ke-telefon')); assert.equal(token(r).length, 43);
});
test('teks sulit: buka semula, kunci lain, dan setiap bait yang diubah ditolak', () => {
  const k = kunci(rahsiaBaru(), 'ke-telefon'), isi = { a: 'npm install · 😀' }, s = tutup(isi, k); assert.deepEqual(buka(s, k), isi); assert.notEqual(tutup(isi, k), s);
  assert.equal(buka(s, kunci(rahsiaBaru(), 'ke-telefon')), null);
  const b = dariB64(s)!; for (let i = 0; i < b.length; i++) { const c = b.slice(); c[i]! ^= 1; assert.equal(buka(b64(c), k), null, `bait ${i}`); }
  for (const x of [null, 5, '', 'abc', s.slice(0, 40), s + '!']) assert.equal(buka(x, k), null);
});
test('mesej dari telefon: bentuk, had dan aksara kawalan', () => {
  const m = { v: 1, t: 'jawab', masa: 1, id: 'a'.repeat(22), buat: 'teks', teks: ' Tukar\u0007 warna\r\nhijau\u202e ' };
  assert.deepEqual(semakKeLaptop(m), { v: 1, t: 'jawab', masa: 1, id: 'a'.repeat(22), buat: 'teks', teks: 'Tukar  warna\nhijau', pilih: [] });
  assert.equal((semakKeLaptop({ ...m, teks: 'x'.repeat(9999) }) as { teks: string }).teks.length, 2000);
  for (const x of [{ ...m, id: 'pendek' }, { ...m, buat: 'sentiasa' }, { ...m, teks: ' ' }, { ...m, v: 2 }, { ...m, masa: 'x' }, { v: 1, t: 'arah', masa: 1 }, null, [], 'x']) assert.equal(semakKeLaptop(x), null, JSON.stringify(x));
  assert.deepEqual((semakKeLaptop({ ...m, buat: 'pilih', pilih: [[0, 'x', -1, 2], 'sendiri', 7] }) as { pilih: unknown }).pilih, [[0, 2], 'sendiri', '']);
  assert.equal(bersih(5), ''); assert.equal(semakKeTelefon({ v: 1, t: 'lain', masa: 1 }), null);
});

const RFC = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
const L = { endpoint: 'https://web.push.apple.com/abc', ...RFC };
test('RFC 8291 bahagian 5: hasil sama bait demi bait', () => {
  assert.equal(sulitkan(Buffer.from('When I grow up, I want to be a watermelon'), L, { sulit: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', garam: 'DGv6ra1nlYgDCS1FRnbzlw' }).toString('base64url'),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('VAPID: tandatangan sah dan tuntutan betul', () => {
  for (let i = 0; i < 20; i++) {
    const k = vapidBaru(), h = vapid(L.endpoint, k, 'https://rumah.contoh', 1_000_000), [, a, b, c, pub] = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(h)!, x = Buffer.from(pub!, 'base64url'); assert.equal(pub, k.awam);
    const kunciAwam = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: x.subarray(1, 33).toString('base64url'), y: x.subarray(33).toString('base64url') } });
    assert.ok(verify('sha256', Buffer.from(`${a}.${b}`), { key: kunciAwam, dsaEncoding: 'ieee-p1363' }, Buffer.from(c!, 'base64url')));
    assert.deepEqual(JSON.parse(Buffer.from(b!, 'base64url').toString()), { aud: 'https://web.push.apple.com', exp: 1000 + 43200, sub: 'https://rumah.contoh' });
  }
});
test('hanya alamat push Apple diterima', () => {
  assert.ok(langgananSah(L));
  for (const e of ['http://web.push.apple.com/a', 'https://push.apple.com.jahat.com/a', 'https://jahat.com/.push.apple.com', 'https://x@web.push.apple.com/a', 'https://web.push.apple.com:8443/a', 'https://127.0.0.1/', 'x']) assert.ok(!langgananSah({ ...L, endpoint: e }), e);
  assert.ok(!langgananSah({ ...L, auth: 'AA' }));
});
test('tolak: header, cuba semula, dan langganan mati', async () => {
  const n = { tajuk: 'PixelMe', isi: 'Sambungan berjaya.', pautan: 'https://r/', lencana: 0, ttl: 5 }, dapat: RequestInit[] = [], jeda: number[] = [];
  const jalan = (...kod: number[]) => { dapat.length = jeda.length = 0; return tolak(L, n, { vapid: vapidBaru(), sub: 'https://r', jeda: async (ms) => { jeda.push(ms); }, ambil: (async (_u: string, o: RequestInit) => { dapat.push(o); const k = kod.shift()!; if (!k) throw new Error('putus'); return new Response(null, { status: k }); }) as unknown as typeof fetch }); };
  assert.equal(await jalan(201), 'ok'); const h = dapat[0]!.headers as Record<string, string>; assert.deepEqual([h['TTL'], h['Urgency'], h['Topic'], h['Content-Encoding']], ['5', 'high', undefined, 'aes128gcm']); assert.ok(!Buffer.from(dapat[0]!.body as Uint8Array).includes('Sambungan'));
  assert.equal(await jalan(429, 0, 503, 201), 'ok'); assert.deepEqual(jeda, [1000, 4000, 16000]);
  assert.equal(await jalan(500, 500, 500, 500), 'gagal'); assert.equal(await jalan(0, 0, 0, 0), 'putus'); assert.equal(await jalan(410), 'mati'); assert.equal(await jalan(404), 'mati'); assert.equal(await jalan(400), 'gagal'); assert.equal(dapat.length, 1);
  assert.equal(await tolak({ ...L, endpoint: 'https://jahat.com/' }, n, { vapid: vapidBaru(), sub: 'x', ambil: (() => assert.fail('tak patut dihantar')) as never }), 'mati');
});
