// Telefon di laptop, dengan rumah tiruan yang merakam setiap mesej. Tiada rangkaian dan tiada sesi AI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createECDH, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, renameSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SUIS, type Notifikasi, type Peristiwa } from '../src/types.ts';
import { Otak } from '../src/brain/brain.ts';
import { Telefon } from '../src/main/phone.ts';
import { tulisAtom } from '../src/main/settings.ts';
import { Tunggu, type Keluaran, type Permintaan } from '../src/main/pending-requests.ts';
import type { KeLaptop, KeTelefon, MesejBalasan, MesejHasil, MesejKeadaan, MesejRahsia, MesejWidget } from '../src/phone/messages.ts';
import { b64, buka, kunci, rahsiaBaru, token, tutup } from '../src/phone/crypto.ts';
import { Notis } from '../src/pwa/notifications.ts';
import { LALAI, setBahasa } from '../src/language.ts';

const jeda = (ms = 0) => new Promise((r) => setTimeout(r, ms));
function sedia() {
  const dir = mkdtempSync(join(tmpdir(), 'pixelme-')), notif = Object.fromEntries(SUIS.map((s) => [s, true])) as Notifikasi, otak = new Otak(() => notif), rahsiaLaptop = rahsiaBaru();
  const trafik: Record<string, unknown>[] = [], log: string[] = [], push: { url: string; ttl: string }[] = [], minta: string[] = [], x = { diam: 999, kod: 201, bahasa: LALAI };
  writeFileSync(join(dir, 'rumah.json'), JSON.stringify({ alamat: 'https://pixelme-uji.contoh.workers.dev', rahsia: rahsiaLaptop }));
  const terima = (p: Peristiwa) => { otak.terima(p, Date.now()); tunggu.bergerak(p); t.kemaskini(Date.now()); };
  const tunggu = new Tunggu({ telefon: () => t.disambung, laptop: () => true, diDepan: () => false, hidup: () => true, diam: () => x.diam, berubah: () => t.kemaskini(Date.now()) });
  const buat = () => { const t = new Telefon({ dir, otak, tunggu, mod: () => 'solo', notifikasi: () => notif, terima, lukis: async (k, d) => ({ png: `gambar ${k}`, putus: 'putus', kotak: d.kad ? [{ x: 1, y: 2, w: 3, h: 4, id: d.kad.id, buat: 'tak' }] : [] }), rajah: async (kod) => { if (kod === 'rosak') throw new Error('rosak'); return { png: 'cG5n', w: 10, h: 20 }; }, gambar: async (jalan, folder) => { minta.push(`${folder}|${jalan}`); if (jalan.includes('tiada')) throw new Error('tiada'); return { png: '/9j/', w: 30, h: 40 }; }, berubah: () => undefined, log: (s) => log.push(s), bahasa: { baca: () => x.bahasa, tukar: (b) => { if (b.pada > x.bahasa.pada) { x.bahasa = b; setBahasa(b.kod); t.kemaskini(Date.now()); } } },
    sulit: { tutup: (s) => Buffer.from(s).toString('hex'), buka: (s) => Buffer.from(s, 'hex').toString() }, ambil: (async (u: string, o: { headers: Record<string, string> }) => { if (!x.kod) throw new Error('tiada internet'); push.push({ url: u, ttl: o.headers['TTL']! }); return new Response(null, { status: x.kod }); }) as unknown as typeof fetch });
    (t as unknown as { jambatan: object }).jambatan = { mula() {}, henti() {}, segera() {}, hantar: (m: Record<string, unknown>) => trafik.push(m) }; return t; };
  const t: Telefon = buat(); t.mula();
  const dariRumah = (m: object) => (t as unknown as { dariRumah(m: object): void }).dariRumah(m);
  const telefon = (r: string) => ({ hantar: (m: Omit<Extract<KeLaptop, { t: 'jawab' }>, 'v' | 'masa'> | { t: 'hai'; langganan: unknown } | { t: 'baca'; id: string } | { t: 'bahasa'; bahasa: unknown } | { t: 'rajah'; id: string; kod: string } | { t: 'gambar'; id: string; sesi: string; jalan: string }) => dariRumah({ t: 'sulit', d: tutup({ v: 1, masa: Date.now(), ...m }, kunci(r, 'ke-laptop')) }), terima: () => trafik.filter((m) => m['t'] === 'sulit').map((m) => buka(m['d'], kunci(r, 'ke-telefon')) as KeTelefon | null).filter((m) => !!m) });
  const hash = () => (trafik.filter((m) => m['t'] === 'token').at(-1)?.['hash'] ?? []) as string[], cincang = (r: string) => createHash('sha256').update(token(r)).digest('hex');
  const pasang = () => { t.sediaQr(); const p = t.paparan; assert.equal(p.cara, 'qr'); const lama = p.cara === 'qr' ? p.pautan.split('#')[1]! : ''; dariRumah({ t: 'telefon', n: 1 }); telefon(lama).hantar({ t: 'hai', langganan: null }); const baru = (telefon(lama).terima().at(-1) as MesejRahsia).rahsia; telefon(baru).hantar({ t: 'hai', langganan: null }); return { lama, baru, tel: telefon(baru) }; };
  const alat = (o: Partial<Permintaan> = {}): Permintaan => ({ app: 'codex', permukaan: 'terminal', sesi: 's1', projek: 'portfolio', peristiwa: 'PermissionRequest', alat: 'Bash', kunci: 'Bash:1', input: { command: 'npm install' }, teks: '', masa: Date.now(), pid: 0, folder: 'C:\\kerjaku', ...o });
  const tahan = (o: Partial<Permintaan> = {}) => { const k: Keluaran[] = []; t.catat(alat(o)); tunggu.tambah(alat(o), (x) => k.push(x)); return k; };
  const e = (jenis: Peristiwa['jenis'], o: Partial<Peristiwa> = {}) => terima({ v: 1, app: 'codex', permukaan: 'terminal', sesi: 's1', projek: 'portfolio', jenis, masa: Date.now(), ...o });
  return { dir, t, x, trafik, log, push, minta, notif, otak, tunggu, telefon, hash, cincang, pasang, tahan, e, dariRumah, buat, keadaan: (tel: { terima(): KeTelefon[] }) => tel.terima().filter((m): m is MesejKeadaan => m.t === 'keadaan').at(-1)! };
}
const jawab = (id: string, o: object = {}) => ({ t: 'jawab' as const, id, buat: 'tak' as const, teks: '', pilih: [], ...o });

test('sambung: QR sekali guna, rahsia disimpan bersulit, fail rumah.json dipadam', () => {
  const s = sedia(); assert.equal(existsSync(join(s.dir, 'rumah.json')), false); assert.equal(s.t.disambung, false);
  const { lama, baru } = s.pasang(); assert.ok(s.t.disambung && lama !== baru); assert.deepEqual(s.hash(), [s.cincang(baru)], 'token QR dah mati');
  const n = s.trafik.length; s.telefon(lama).hantar({ t: 'hai', langganan: null }); assert.equal(s.trafik.length, n, 'QR lama tiada kesan');
  assert.equal(s.t.paparan.cara, 'disambung'); assert.ok(!readFileSync(join(s.dir, 'telefon.json'), 'utf8').includes(baru));
  const t2 = s.buat(); t2.mula(); assert.ok(t2.disambung, 'kekal selepas dimulakan semula');
  s.t.putuskan(); assert.deepEqual([s.t.disambung, s.hash()], [false, []]); assert.ok(!s.log.join().includes(baru) && !s.log.join().includes('portfolio'));
});
test('QR tamat selepas 10 minit', () => { const s = sedia(); s.t.sediaQr(); assert.equal(s.hash().length, 2); s.t.kemaskini(Date.now() + 601_000); assert.deepEqual([s.t.paparan.cara, s.hash()], ['tiada', []]); });

test('suis bahasa: pilihan terbaru menang, dan kad yang sedang menunggu ikut bertukar', async () => {
  const s = sedia(), { tel } = s.pasang(); s.e('perlu_allow', { kunci: 'Bash:1', teks: 'npm install' }); s.tahan();
  const papar = () => { const k = s.keadaan(tel); return [k.bahasa!.kod, k.kad[0]!.tajuk, k.kad[0]!.isi, k.kad[0]!.arahan, k.senarai.baris[0]!.keterangan]; }, ms = ['ms', 'Perlukan kebenaran', 'Codex nak jalankan arahan:', 'npm install', 'Codex · tunggu kebenaran'], en = ['en', 'Permission needed', 'Codex wants to run a command:', 'npm install', 'Codex · waiting for permission'];
  try {
    const id = s.keadaan(tel).kad[0]!.id, n = s.push.length; assert.deepEqual(papar(), ms); let k = tel.terima().length;
    tel.hantar({ t: 'bahasa', bahasa: { kod: 'en', pada: 100 } }); assert.deepEqual(papar(), en); assert.deepEqual([s.keadaan(tel).kad[0]!.id, s.push.length, tel.terima().length - k], [id, n, 1], 'kad yang sama, tiada notifikasi kedua, satu keadaan sahaja');
    for (const b of [{ kod: 'ms', pada: 99 }, { kod: 'fr', pada: 200 }, { kod: 'ms', pada: '200' }, null]) tel.hantar({ t: 'bahasa', bahasa: b }); assert.deepEqual(papar(), en, 'lama atau rosak diabaikan');
    k = tel.terima().length; tel.hantar({ t: 'bahasa', bahasa: { kod: 'ms', pada: 50 } }); assert.equal(tel.terima().length - k, 1, 'telefon yang ketinggalan diberitahu bahasa semasa');
    tel.hantar({ t: 'bahasa', bahasa: { kod: 'ms', pada: 101 } }); assert.deepEqual(papar(), ms);
  } finally { setBahasa('ms'); }
});

test('kad dan jawapan: id sekali guna, tiada teks boleh dibaca di rumah', async () => {
  const s = sedia(), { tel, baru } = s.pasang(); s.e('prompt', { tajuk: 'Pasang pakej' }); await jeda(5); s.e('perlu_allow', { kunci: 'Bash:1', teks: 'npm install' });
  assert.equal(s.keadaan(tel).kad[0]!.boleh, 'laptop', 'tanpa hook jawapan'); const k = s.tahan(); const kad = s.keadaan(tel).kad[0]!;
  assert.deepEqual([kad.jenis, kad.boleh, kad.isi, kad.arahan, kad.penuh, kad.projek, kad.tempat, s.keadaan(tel).kad.length], ['kebenaran', 'jawab', 'Codex nak jalankan arahan:', 'npm install', true, 'portfolio', 'terminal', 1]);
  const hasil = () => tel.terima().filter((m): m is MesejHasil => m.t === 'hasil').at(-1)!;
  tel.hantar(jawab('A'.repeat(22))); assert.equal(hasil().sebab, 'dah_dijawab'); assert.equal(k.length, 0, 'id rekaan tiada kesan');
  const rakam = s.trafik.length; tel.hantar(jawab(kad.id)); assert.deepEqual([hasil().sebab, k.length, JSON.parse(k[0]!.badan).hookSpecificOutput.decision.behavior], ['dihantar', 1, 'deny']); assert.ok(s.trafik.length > rakam);
  const k2 = s.tahan(); tel.hantar(jawab(kad.id)); assert.deepEqual([hasil().sebab, k2.length], ['dah_dijawab', 0], 'mesej lama tak menjawab permintaan serupa yang baru');
  assert.ok(!/npm|portfolio|Pasang|Codex/.test(JSON.stringify(s.trafik)));
  // Satu bait diubah.
  const sah = tutup({ v: 1, masa: 0, ...jawab(s.keadaan(tel).kad[0]!.id) }, kunci(baru, 'ke-laptop')); for (const d of [sah.slice(0, 60) + (sah[60] === 'A' ? 'B' : 'A') + sah.slice(61), tutup({ v: 1, masa: 0, ...jawab(s.keadaan(tel).kad[0]!.id) }, kunci(rahsiaBaru(), 'ke-laptop'))]) s.dariRumah({ t: 'sulit', d }); assert.equal(k2.length, 0);
  s.t.putuskan(); assert.equal(k2[0]!.kod, 204, 'putuskan melepaskan semua');
});
test('widget dan jawapan widget', async () => {
  const s = sedia(), { baru } = s.pasang(), k = s.tahan(); s.dariRumah({ t: 'widget', no: 7, k: 'sederhana' }); await jeda(5);
  const b = s.trafik.at(-1)!, w = buka(b['d'], kunci(baru, 'ke-telefon')) as MesejWidget; assert.deepEqual([b['no'], w.t, w.png, w.kotak.length, w.kerja], [7, 'widget', 'gambar sederhana', 1, false]);
  s.dariRumah({ t: 'jawab', no: 8, d: tutup({ v: 1, masa: Date.now(), ...jawab(w.kotak[0]!.id) }, kunci(baru, 'ke-laptop')) }); assert.equal(k.length, 1);
  const r = s.trafik.find((m) => m['no'] === 8)!; assert.equal((buka(r['d'], kunci(baru, 'ke-telefon')) as MesejHasil).sebab, 'dihantar');
  s.dariRumah({ t: 'jawab', no: 9, d: 'rosak' }); assert.equal(s.trafik.at(-1)!['d'], null);
});
test('notifikasi: sekali, ikut suis, dan langganan mati dibuang', async () => {
  const s = sedia(), { baru } = s.pasang(), g = createECDH('prime256v1'); g.generateKeys();
  const langganan = { endpoint: 'https://web.push.apple.com/abc', p256dh: g.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') };
  s.telefon(baru).hantar({ t: 'hai', langganan: { ...langganan, endpoint: 'https://jahat.com/x' } }); assert.equal(await s.t.ujian(), false, 'bukan Apple');
  s.telefon(baru).hantar({ t: 'hai', langganan }); s.tahan(); for (let i = 0; i < 3; i++) s.t.kemaskini(Date.now()); await jeda(20); assert.deepEqual([s.push.length, s.push[0]!.ttl, s.push[0]!.url], [1, '43200', langganan.endpoint]);
  s.notif.siap = false; s.e('siap', { teks: 'Dah siap.' }); await jeda(20); assert.equal(s.push.length, 1, 'suis Siap OFF');
  s.notif.siap = true; s.x.diam = 0; s.e('prompt', { sesi: 's2' }); s.e('siap', { sesi: 's2', teks: 'Dah siap.' }); assert.equal(s.push.length, 2, 'serta-merta, walaupun user ada di laptop');
  for (let i = 1; i < 4; i++) s.t.kemaskini(Date.now() + i * 20_000); await jeda(20); assert.equal(s.push.length, 2, 'sekali sahaja');
  s.e('siap', { sesi: 's2', teks: 'Kerja latar siap.', masa: Date.now() + 6000 }); assert.equal(s.push.length, 3, 'siap lagi tanpa prompt atau alat');
  s.x.kod = 410; assert.equal(await s.t.ujian(), false); s.x.kod = 201; assert.equal(await s.t.ujian(), false, 'langganan dah dibuang');
});

test('notifikasi: internet putus, dihantar bila ada semula selagi kad itu masih ada', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const s = sedia(), { baru } = s.pasang(), g = createECDH('prime256v1'), reda = async () => { for (let i = 0; i < 20; i++) { await new Promise((r) => setImmediate(r)); t.mock.timers.tick(20_000); } }; g.generateKeys();
  s.telefon(baru).hantar({ t: 'hai', langganan: { endpoint: 'https://web.push.apple.com/abc', p256dh: g.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') } });
  s.x.kod = 0; s.e('prompt'); s.e('siap', { teks: 'Dah siap.' }); await reda(); assert.equal(s.push.length, 0); assert.ok(s.log.includes('telefon: notifikasi putus'));
  s.x.kod = 201; s.t.kemaskini(Date.now()); await reda(); s.t.kemaskini(Date.now()); await reda(); assert.equal(s.push.length, 1);
  s.x.kod = 403; s.e('prompt', { sesi: 's2' }); s.e('siap', { sesi: 's2', teks: 'x' }); await reda(); s.t.kemaskini(Date.now()); await reda(); assert.equal(s.push.length, 2, 'ditolak Apple: jangan ketuk berulang kali');
});
test('jawapan AI: dibaca penuh di telefon, kekal selepas hook dilepaskan, hilang bila sesi bergerak', async () => {
  const s = sedia(), { tel } = s.pasang(), teks = 'Dah siap. Guna kata laluan=rahsia123 itu.\n\n- satu\n- dua'; s.e('prompt'); await jeda(3);
  s.tahan({ peristiwa: 'Stop', alat: '', kunci: '', input: {}, teks }); s.e('siap', { teks }); const kad = () => s.keadaan(tel).kad[0]!;
  assert.deepEqual([kad().jenis, kad().boleh, kad().isi], ['siap', 'jawab', 'Dah siap.']); assert.match(kad().jawapan, /^Dah siap\. [^]*•••[^]*\n- satu\n- dua$/); assert.ok(!kad().jawapan.includes('rahsia123'));
  s.tunggu.lepaskan(); s.t.kemaskini(Date.now()); assert.deepEqual([kad().boleh, kad().jawapan.endsWith('- dua')], ['tiada', true]);
  await jeda(3); s.e('prompt'); assert.deepEqual([kad().jenis, kad().jawapan], ['fikir', '']); await jeda(3); s.e('siap', { teks: 'Lain.' }); assert.deepEqual([kad().isi, kad().jawapan], ['Lain.', ''], 'jawapan lama tak muncul semula');
  await jeda(3); s.e('prompt'); s.tahan({ peristiwa: 'Stop', alat: '', kunci: '', input: {}, teks: 'a'.repeat(4000) }); s.e('siap', { teks: 'a' }); assert.ok(kad().jawapan.endsWith('Selebihnya di laptop.'), 'teks yang dipotong diberitahu');
});
test('sesi terbuka: 10 jawapan terakhir boleh dibaca semula, dan hilang bila sesi ditutup atau telefon diputuskan', async () => {
  const s = sedia(), { tel } = s.pasang(), baca = (id: string) => { tel.hantar({ t: 'baca', id }); return (tel.terima().at(-1) as MesejBalasan).senarai.map((x) => x.teks); };
  s.e('buka', { app: 'claude-chat', sesi: 'web' }); s.e('prompt', { tajuk: 'Baiki borang' });
  for (let i = 1; i <= 12; i++) { await jeda(2); s.e('prompt'); s.tahan({ peristiwa: 'Stop', alat: '', kunci: '', input: {}, teks: `Jawapan ${i}, kata laluan=rahsia123` }); s.e('siap', { teks: 'x' }); }
  await jeda(2); s.e('prompt'); const sesi = s.keadaan(tel).sesi!; assert.deepEqual(sesi.map((x) => [x.app, x.projek, x.tajuk, x.k, x.akhir > 0]), [['codex', 'portfolio', 'Baiki borang', 'fikir', true]], 'sesi web tiada dalam senarai');
  const ada = baca(sesi[0]!.id); assert.deepEqual([ada.length, ada[0]!.slice(0, 9), ada[9]!.slice(0, 10)], [10, 'Jawapan 3', 'Jawapan 12']); assert.ok(!ada.join().includes('rahsia123')); assert.equal(s.keadaan(tel).kad[0]!.sesi, sesi[0]!.id, 'kad tahu sesinya');
  s.otak.masihBuka = () => false; s.t.kemaskini(Date.now() + 61_000); assert.deepEqual(s.keadaan(tel).sesi, [], 'tab ditutup: hilang di telefon juga'); s.otak.masihBuka = () => true; s.t.kemaskini(Date.now()); assert.equal(baca(sesi[0]!.id).length, 10, 'jawapannya tak dibuang selagi sesi itu hidup');
  assert.deepEqual(baca('x'.repeat(22)), []); s.notif['jawabTelefon'] = false; const n = s.trafik.length; s.t.kemaskini(Date.now()); assert.equal(s.trafik.length, n, 'tiada mesej baru kalau tiada yang berubah');
  s.e('tutup'); assert.deepEqual(s.keadaan(tel).sesi, []); s.t.kemaskini(Date.now() + 61_000); assert.deepEqual(baca(sesi[0]!.id), []);
  s.e('prompt', { sesi: 's2' }); s.tahan({ sesi: 's2', peristiwa: 'Stop', alat: '', kunci: '', input: {}, teks: 'Lagi' }); const id = s.keadaan(tel).sesi![0]!.id; assert.deepEqual(baca(id), ['Lagi']); s.t.putuskan(); s.tahan({ sesi: 's2', peristiwa: 'Stop', alat: '', kunci: '', input: {}, teks: 'Rahsia' });
  assert.equal((s.t as unknown as { balasan: Map<string, unknown> }).balasan.size, 0, 'diputuskan: jawapan dibuang dan tak disimpan lagi');
});
test('rajah: dilukis di laptop dan dihantar dengan id yang diminta, dan yang rosak dijawab kosong', async () => {
  const s = sedia(), { tel } = s.pasang(), id = 'r'.repeat(22), minta = async (kod: string, i = id) => { const n = tel.terima().length; tel.hantar({ t: 'rajah', id: i, kod }); await jeda(5); return tel.terima().slice(n).filter((m) => m.t === 'rajah').map(({ masa: _, ...m }) => m); };
  assert.deepEqual(await minta('graph TD\n  A-->B'), [{ v: 1, t: 'rajah', id, png: 'cG5n', w: 10, h: 20 }]); assert.deepEqual(await minta('rosak'), [{ v: 1, t: 'rajah', id, png: '', w: 0, h: 0 }]);
  assert.deepEqual([await minta(''), await minta('graph TD', 'pendek')], [[], []], 'tanpa kod atau id yang sah: tiada jawapan'); assert.ok(s.log.includes('telefon: rajah gagal') && !s.log.join().includes('graph'));
});
test('gambar: hanya yang disebut dalam jawapan sesi itu, dan folder laptop tak ikut keluar', async () => {
  const s = sedia(), { tel } = s.pasang(), id = 'g'.repeat(22); s.e('prompt'); s.tahan({ peristiwa: 'Stop', teks: 'Lihat [carta](bukti/a.png) dan ![x](bukti/tiada.png)' }); s.e('siap');
  s.e('prompt', { sesi: 's2' }); s.tahan({ peristiwa: 'Stop', sesi: 's2', teks: 'Rahsia: [b](lain/b.png)', folder: 'C:\\lain' }); s.e('siap', { sesi: 's2' });
  const k = s.keadaan(tel).sesi!, cari = (akhir: string) => { for (const x of k) { tel.hantar({ t: 'baca', id: x.id }); const b = tel.terima().filter((m): m is MesejBalasan => m.t === 'balasan').at(-1)!; if (b.senarai.some((q) => q.teks.includes(akhir))) return x.id; } return ''; }, satu = cari('a.png'), dua = cari('b.png');
  const minta = async (sesi: string, jalan: string) => { const n = tel.terima().length; tel.hantar({ t: 'gambar', id, sesi, jalan }); await jeda(5); return tel.terima().slice(n).filter((m) => m.t === 'rajah').map(({ masa: _, ...m }) => m); }, gagal = [{ v: 1, t: 'rajah', id, png: '', w: 0, h: 0 }];
  assert.ok(satu && dua && satu !== dua); assert.deepEqual(await minta(satu, 'bukti/a.png'), [{ v: 1, t: 'rajah', id, png: '/9j/', w: 30, h: 40 }]); assert.deepEqual(await minta(satu, 'bukti/tiada.png'), gagal);
  for (const [sesi, jalan] of [[satu, 'lain/b.png'], [satu, 'C:/Users/x/peribadi.png'], [dua, 'bukti/a.png'], [id, 'bukti/a.png']] as const) assert.deepEqual(await minta(sesi, jalan), gagal, jalan);
  assert.deepEqual(s.minta, ['C:\\kerjaku|bukti/a.png', 'C:\\kerjaku|bukti/tiada.png'], 'yang tak disebut tak pernah sampai ke cakera'); assert.ok(s.log.includes('telefon: gambar gagal') && !/png|bukti|kerjaku/.test(s.log.join())); assert.ok(!JSON.stringify(tel.terima()).includes('kerjaku'));
});
test('notifikasi: langganan yang gagal tak memanggil laptop, supaya kedua-duanya tak saling memanggil tanpa henti', async () => {
  let gagal = true, n = 0; const l = { endpoint: 'https://web.push.apple.com/x', options: {}, getKey: () => new ArrayBuffer(1), unsubscribe: async () => true };
  const daftar = { pushManager: { getSubscription: async () => null, subscribe: async () => { if (gagal) throw new Error('tiada rangkaian'); return l; } } }, g = globalThis as Record<string, unknown>, lama = Object.getOwnPropertyDescriptor(globalThis, 'navigator')!;
  g['Notification'] = { permission: 'granted' }; g['window'] = globalThis; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { serviceWorker: { controller: null, register: async () => daftar, ready: Promise.resolve(daftar) } } });
  try {
    const x = new Notis(() => { n++; }, () => undefined), k = b64(new Uint8Array(65)); await x.mula(true); await x.semak(k, 0); await x.semak(k, 0); assert.equal(n, 0);
    gagal = false; await x.semak(k, 0); await x.semak(k, 0); assert.equal(n, 1); assert.equal(x.langganan?.endpoint, l.endpoint);
  } finally { Object.defineProperty(globalThis, 'navigator', lama); delete g['Notification']; delete g['window']; }
});
test('simpanan: fail terkunci sekejap dicuba semula, dan rahsia tak hilang kalau gagal terus', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelme-')), f = join(dir, 'a.json'), ralat = (code: string) => Object.assign(new Error(code), { code }); let n = 0;
  tulisAtom(f, { x: 1 }, (a, b) => { if (++n < 4) throw ralat('EPERM'); renameSync(a, b); }); assert.deepEqual([n, JSON.parse(readFileSync(f, 'utf8'))], [4, { x: 1 }]);
  n = 0; assert.throws(() => tulisAtom(f, {}, () => { n++; throw ralat('ENOENT'); })); assert.equal(n, 1, 'ralat lain terus dilapor'); assert.throws(() => tulisAtom(f, {}, () => { throw ralat('EBUSY'); }));
  const s = sedia(); mkdirSync(join(s.dir, 'x')); writeFileSync(join(s.dir, 'x/rumah.json'), JSON.stringify({ alamat: 'https://a.workers.dev', rahsia: rahsiaBaru() })); mkdirSync(join(s.dir, 'x/telefon.json'));
  const t = new Telefon({ dir: join(s.dir, 'x'), log: (m: string) => s.log.push(m), sulit: { tutup: (y: string) => y, buka: (y: string) => y }, berubah() {} } as unknown as ConstructorParameters<typeof Telefon>[0]); (t as unknown as { aturSambungan(): void }).aturSambungan = () => undefined; t.mula();
  assert.ok(existsSync(join(s.dir, 'x/rumah.json')), 'rumah.json kekal bila simpanan gagal'); assert.match(s.log.join(), /simpanan gagal E/);
});
test('suis "Jawab dari telefon" OFF: permintaan yang ditahan untuk butang laptop tak boleh dijawab dari telefon', () => {
  const s = sedia(), { tel } = s.pasang(); s.e('prompt'); s.e('perlu_allow', { kunci: 'Bash:1', teks: 'npm install' }); const k = s.tahan(); assert.equal(s.keadaan(tel).kad[0]!.boleh, 'jawab');
  s.notif.jawabTelefon = false; s.t.kemaskini(Date.now()); const kad = s.keadaan(tel).kad[0]!; assert.equal(kad.boleh, 'laptop'); tel.hantar(jawab(kad.id));
  assert.equal(tel.terima().filter((m): m is MesejHasil => m.t === 'hasil').at(-1)!.sebab, 'laptop'); assert.deepEqual([k, s.tunggu.ada], [[], true]);
});
