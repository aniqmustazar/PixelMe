import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Otak, TANPA_PID, TEMPOH_PENUH } from '../src/brain/brain.ts';
import { SUIS, type Jenis, type Notifikasi, type Peristiwa, type Suis } from '../src/types.ts';

const semuaOn = () => Object.fromEntries(SUIS.map((s) => [s, true])) as Notifikasi;
function mula(n = semuaOn()) {
  const o = new Otak(() => n); let t = 1000;
  const h = (jenis: Jenis, x: Partial<Peristiwa> = {}) => { t += 1000; o.terima({ v: 1, app: 'claude-code', permukaan: 'terminal', sesi: 'a', jenis, masa: t, ...x }, t); return t; };
  return { o, h, n, kini: () => t };
}

test('satu sesi: fikir, kerja, siap', () => {
  const { o, h, kini } = mula();
  h('buka'); assert.equal(o.keadaan(), 'RELAKS'); assert.equal(o.senarai(kini()).jumlah, 0);
  h('prompt', { tajuk: 'Baiki borang', projek: 'web' }); assert.equal(o.keadaan(), 'FIKIR');
  h('alat', { kunci: 'Bash:1' }); assert.equal(o.keadaan(), 'KERJA');
  h('alat_siap', { kunci: 'Bash:1' }); assert.equal(o.keadaan(), 'KERJA', 'tak balik ke FIKIR antara alat');
  assert.deepEqual(o.senarai(kini()).baris, [{ ikon: 'kerja', tajuk: 'Baiki borang', keterangan: 'Claude Code · sedang buat · 2 s' }]);
  h('siap', { teks: 'Dah **siap**. Lagi.' }); assert.equal(o.keadaan(), 'RELAKS');
  const b = o.bubble(kini())!;
  assert.deepEqual([b.jenis, b.isi, b.sumber, b.mini], ['siap', 'Dah siap.', 'Claude Code · web · 3 s', false]);
  assert.equal(o.senarai(kini()).jumlah, 0);
});

test('tiga sesi serentak: susunan animasi, bubble dan senarai', () => {
  const { o, h, kini } = mula();
  h('prompt', { sesi: 'f', tajuk: 'fikir' }); assert.equal(o.keadaan(), 'FIKIR');
  h('prompt', { sesi: 'k', app: 'codex', tajuk: 'kerja' }); h('alat', { sesi: 'k', app: 'codex', kunci: 'x' }); assert.equal(o.keadaan(), 'KERJA');
  h('prompt', { sesi: 'p', tajuk: 'allow' }); h('perlu_allow', { sesi: 'p', kunci: 'Bash:1', teks: 'npm install' }); assert.equal(o.keadaan(), 'PERLU');
  h('prompt', { sesi: 'z', tajuk: 'baru' });
  assert.deepEqual(o.senarai(kini()).baris.map((b) => b.tajuk), ['allow', 'baru', 'kerja', 'fikir']);
  h('siap', { sesi: 'f' }); assert.equal(o.bubble(kini())!.jenis, 'kebenaran', 'Allow didahulukan');
  h('alat_siap', { sesi: 'p', kunci: 'Bash:1' });
  assert.equal(o.bubble(kini())!.jenis, 'siap'); assert.equal(o.keadaan(), 'KERJA', 'sesi lain masih aktif');
});

test('alat selari: Allow hanya ditutup oleh kunci yang sama', () => {
  const { o, h } = mula();
  h('prompt'); h('alat', { kunci: 'Read:1' }); h('alat', { kunci: 'Bash:2' }); h('perlu_allow', { kunci: 'Bash:2' });
  h('alat_siap', { kunci: 'Read:1' }); assert.equal(o.keadaan(), 'PERLU');
  h('alat_siap', { kunci: 'Bash:2' }); assert.equal(o.keadaan(), 'KERJA');
  for (const j of ['prompt', 'siap', 'batal'] as const) { h('perlu_allow', { kunci: 'q' + j }); assert.equal(o.keadaan(), 'PERLU'); h(j); assert.notEqual(o.keadaan(), 'PERLU'); }
  h('perlu_allow', { kunci: 'q' }); h('tutup'); assert.equal(o.keadaan(), 'RELAKS');
});

test('hook async sampai lewat tak menghidupkan semula sesi', () => {
  const { o, h, kini } = mula();
  h('prompt'); const lama = h('alat', { kunci: 'a' }); h('siap');
  o.terima({ v: 1, app: 'claude-code', permukaan: 'terminal', sesi: 'a', jenis: 'alat_siap', kunci: 'a', masa: lama + 1 }, kini());
  assert.equal(o.keadaan(), 'RELAKS'); assert.equal(o.bubble(kini())!.jenis, 'siap');
  h('alat', { agen: true, kunci: 'b' }); assert.equal(o.keadaan(), 'RELAKS', 'subagen latar tak dikira kerja utama');
  h('perlu_allow', { agen: true, kunci: 'b' }); assert.equal(o.keadaan(), 'PERLU');
  h('alat_siap', { agen: true, kunci: 'b' }); assert.equal(o.keadaan(), 'RELAKS');
});

test('Notification ialah sandaran, tiada bubble dua kali', () => {
  const { o, h, kini } = mula();
  h('prompt'); h('perlu_allow', { kunci: 'Bash:1', teks: 'ls' }); const id = o.bubble(kini())!.id;
  h('perlu_allow', { kunci: 'Notification' }); assert.equal(o.bubble(kini())!.id, id);
  h('alat_siap', { kunci: 'Bash:1' }); assert.equal(o.bubble(kini()), null);
  h('perlu_allow', { kunci: 'Notification' }); assert.equal(o.keadaan(), 'PERLU');
  h('alat_siap', { kunci: 'Bash:9' }); assert.equal(o.keadaan(), 'KERJA');
});

test('interrupt tiada bubble, ralat ada bubble', () => {
  const { o, h, kini } = mula();
  h('prompt'); h('batal'); assert.equal(o.keadaan(), 'RELAKS'); assert.equal(o.bubble(kini()), null);
  h('prompt'); h('ralat', { teks: 'rate_limit' }); assert.equal(o.bubble(kini())!.isi, 'Had penggunaan dah sampai. Cuba lagi nanti.');
  h('prompt'); assert.equal(o.bubble(kini()), null, 'prompt baru buang bubble lama');
});

test('bubble siap: 20 saat, mini, klik buka, klik tutup, seterusnya', () => {
  const { o, h, kini } = mula();
  h('prompt', { sesi: 'a' }); h('prompt', { sesi: 'b' }); h('siap', { sesi: 'a', teks: 'A' }); h('siap', { sesi: 'b', teks: 'B' });
  const t = kini(), b = o.bubble(t)!; assert.equal(b.isi, 'B', 'terbaru dahulu');
  o.klikBubble(b.id); assert.equal(o.bubble(t)!.isi, 'A');
  assert.equal(o.bubble(t + TEMPOH_PENUH - 1)!.mini, false); assert.equal(o.bubble(t + TEMPOH_PENUH)!.mini, true);
  const a = o.bubble(t + TEMPOH_PENUH)!; o.klikBubble(a.id);
  assert.equal(o.bubble(t + TEMPOH_PENUH)!.mini, false); assert.equal(o.bubble(t + 2 * TEMPOH_PENUH)!.mini, true);
  o.klikBubble(a.id); o.klikBubble(a.id); assert.equal(o.bubble(t + 2 * TEMPOH_PENUH), null);
});

test('bubble Allow kekal, klik hanya mengecilkan', () => {
  const { o, h, kini } = mula();
  h('prompt'); h('perlu_jawapan', { kunci: 'AskUserQuestion', teks: 'Cerah atau gelap?' });
  const b = o.bubble(kini())!; assert.equal(b.isi, 'Claude Code tanya: Cerah atau gelap?');
  assert.equal(o.bubble(kini() + 9e6)!.mini, false);
  o.klikBubble(b.id); assert.equal(o.bubble(kini())!.mini, true); o.klikBubble(b.id); assert.equal(o.bubble(kini())!.mini, false);
  h('dijawab', { kunci: 'AskUserQuestion' }); assert.equal(o.bubble(kini()), null);
});

test('setiap suis notifikasi ON dan OFF, animasi dan senarai tetap jalan', () => {
  const kes: [Suis, Peristiwa['app'], Jenis][] = [['siap', 'claude-code', 'siap'], ['ralat', 'claude-code', 'ralat'], ['kebenaran', 'claude-code', 'perlu_allow'], ['jawapan', 'claude-code', 'perlu_jawapan'],
    ['claude-code', 'claude-code', 'siap'], ['codex', 'codex', 'siap'], ['claude-chat', 'claude-chat', 'siap'], ['chatgpt', 'chatgpt', 'perlu_allow'], ['semua', 'codex', 'perlu_allow']];
  for (const [suis, app, jenis] of kes) for (const on of [true, false]) {
    const { o, h, n, kini } = mula(); n[suis] = on;
    h('prompt', { app }); assert.equal(o.keadaan(), 'FIKIR'); h(jenis, { app, kunci: 'k' });
    assert.equal(o.bubble(kini()) !== null, on, `${suis} ${on}`);
    if (jenis.startsWith('perlu')) { assert.equal(o.keadaan(), 'PERLU'); assert.equal(o.senarai(kini()).jumlah, 1); }
  }
});

test('sesi mati dan sesi tanpa PID', () => {
  const { o, h, kini } = mula();
  h('prompt', { sesi: 'a', pid: 11 }); h('prompt', { sesi: 'b', pid: 22 }); h('prompt', { sesi: 'c' });
  o.sapu(kini(), (p) => p === 22); assert.equal(o.senarai(kini()).jumlah, 2);
  o.sapu(kini() + TANPA_PID + 1, () => true); assert.equal(o.senarai(kini()).jumlah, 1);
});

test('senarai: tugas, kerja latar, had 6 baris', () => {
  const { o, h, kini } = mula();
  h('prompt'); for (let i = 0; i < 7; i++) h('tugas_cipta', { kunci: `t${i}`, tajuk: `Tugas ${i}` });
  h('tugas_siap', { kunci: 't6' }); h('siap', { latar: ['npm run dev'] });
  const s = o.senarai(kini()); assert.equal(s.jumlah, 7); assert.equal(s.baris.length, 6);
  assert.deepEqual(s.baris[0], { ikon: 'kerja', tajuk: 'npm run dev', keterangan: 'Claude Code · kerja latar' });
  h('siap', { latar: [] }); assert.equal(o.senarai(kini()).jumlah, 6); h('tutup'); assert.equal(o.senarai(kini()).jumlah, 0);
});

test('sesi tutup sejurus selepas siap: bubble habiskan 20 saat, kemudian hilang', () => {
  const { o, h, kini } = mula();
  h('prompt', { pid: 5 }); h('tugas_cipta', { kunci: 't' }); h('siap', { teks: 'A', latar: ['x'] }); h('tutup');
  assert.equal(o.senarai(kini()).jumlah, 0); assert.equal(o.bubble(kini())!.isi, 'A'); o.sapu(kini(), () => false);
  assert.equal(o.bubble(kini() + TEMPOH_PENUH - 1)!.mini, false); assert.equal(o.bubble(kini() + TEMPOH_PENUH), null);
  h('prompt'); assert.equal(o.keadaan(), 'FIKIR'); h('tutup'); assert.equal(o.keadaan(), 'RELAKS');
});
test('permukaan yang diteka (Codex daemon) kekal ikut masa prompt dihantar', () => {
  const { o, h, kini } = mula(), c = { app: 'codex', teka: true, kunci: 'Bash:1' } as const;
  h('prompt', { ...c, permukaan: 'desktop' }); h('perlu_allow', { ...c, permukaan: 'terminal', teks: 'npm i' });
  assert.match(o.bubble(kini())!.sumber, /luluskan di app ChatGPT/);
  h('prompt', { ...c, permukaan: 'vscode' }); h('perlu_allow', { ...c, permukaan: 'terminal', teks: 'npm i' });
  assert.match(o.bubble(kini())!.sumber, /luluskan di VS Code/);
  // Sesi yang dibuka dalam app ChatGPT, kemudian prompt diteka "terminal": baris Sesi Aktif mesti masih menuju ke app itu.
  h('buka', { ...c, sesi: 'app', permukaan: 'desktop' }); h('prompt', { ...c, sesi: 'app', permukaan: 'terminal' });
  assert.equal(o.terbuka().find((s) => s.sesi === 'codex:app')!.permukaan, 'desktop');
  h('prompt', { app: 'codex', sesi: 'app', permukaan: 'terminal' }); assert.equal(o.terbuka().find((s) => s.sesi === 'codex:app')!.permukaan, 'terminal');
});

test('Sesi Aktif: hanya sesi yang user buka dan masih ada di laptop', () => {
  const { o, h, kini } = mula(), ada = () => o.terbuka().map((s) => s.sesi.split(':')[1]), tab = new Set(['x', 'y']); let app = true;
  h('buka', { sesi: 'kosong', pid: 1, tab: true }); assert.deepEqual(ada(), [], 'sesi kosong yang dihidupkan oleh VS Code'); assert.deepEqual(o.terbuka(true).length, 1); assert.ok(o.adaSesi());
  h('buka', { sesi: 'lama', pid: 2, sambung: true }); assert.deepEqual(ada(), ['lama'], 'sesi lama yang dibuka semula'); h('prompt', { sesi: 'kosong', pid: 1, tab: true }); assert.deepEqual(ada(), ['kosong', 'lama'], 'muncul selepas prompt pertama');
  o.masihBuka = (s) => (s.permukaan === 'desktop' ? app : !s.tab || tab.has(s.kod)); assert.deepEqual(ada(), ['lama'], 'tab dah bertukar kepada sesi lain'); assert.equal(o.keadaan(), 'FIKIR', 'AI yang masih bekerja tetap dikira');
  h('prompt', { sesi: 'x', pid: 1, tab: true }); h('prompt', { sesi: 'x', pid: 3 }); tab.delete('x'); assert.ok(ada().includes('x'), 'sesi yang sama disambung di terminal: rekod tab tak terpakai');
  h('prompt', { sesi: 'd', permukaan: 'desktop' }); assert.ok(ada().includes('d')); app = false; assert.ok(!ada().includes('d'), 'tetingkap app ditutup'); app = true; assert.ok(ada().includes('d'), 'tetingkap dibuka semula');
  h('perlu_allow', { sesi: 'kosong', pid: 1, tab: true, kunci: 'k' }); assert.equal(o.bubble(kini())!.jenis, 'kebenaran', 'sesi yang tersorok masih boleh minta kebenaran');
});
test('Codex di luar terminal: disorok selepas 30 minit senyap, dan kembali bila digunakan', () => {
  const { o, h, kini } = mula(), c = { app: 'codex', permukaan: 'desktop', pid: 9 } as const, lepas = () => o.sapu(kini() + TANPA_PID + 1, () => true);
  h('prompt', c); lepas(); assert.equal(o.terbuka().length, 1, 'masih bekerja'); h('siap', c); o.sapu(kini() + 1000, () => true); assert.equal(o.terbuka().length, 1); lepas(); assert.equal(o.terbuka().length, 0);
  h('prompt', c); assert.equal(o.terbuka().length, 1); h('siap', { ...c, sesi: 't', permukaan: 'terminal' }); lepas(); assert.ok(o.terbuka().some((s) => s.sesi === 'codex:t'), 'terminal ikut prosesnya sahaja');
});

test('bunyi dan notifikasi Windows: setiap notis sekali sahaja, ikut suis', () => {
  const { o, h, n } = mula(), jenis = () => o.baru().map((b) => `${b.sesi} ${b.jenis}`);
  h('prompt'); assert.deepEqual(jenis(), []); h('perlu_allow', { kunci: 'k' }); assert.deepEqual(jenis(), ['claude-code:a kebenaran']); h('perlu_allow', { kunci: 'k' }); assert.deepEqual(jenis(), []);
  h('siap'); assert.deepEqual(jenis(), ['claude-code:a siap']); assert.deepEqual(jenis(), []);
  n.kebenaran = false; h('prompt'); h('perlu_allow', { kunci: 'k' }); assert.deepEqual(jenis(), []); n.kebenaran = true; assert.deepEqual(jenis(), [], 'suis dihidupkan kemudian: tiada bunyi lewat');
});
