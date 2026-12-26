import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barisSesi, bentuk, butiran, dahDijawab, HAD_TUNGGU, jenisKad, ringkas, semakPermintaan, Tunggu, untukBubble, type Keluaran, type Permintaan } from '../src/main/pending-requests.ts';
import { Otak } from '../src/brain/brain.ts';
import { SUIS, type Jenis, type Notifikasi, type Peristiwa } from '../src/types.ts';

const asas = { v: 1, app: 'claude-code', permukaan: 'terminal', sesi: 's', projek: 'web', peristiwa: 'PermissionRequest', alat: 'Bash', kunci: 'Bash:1', input: { command: 'npm install', description: 'x' }, masa: 1000 };
const buat = (x: object = {}): Permintaan => semakPermintaan({ ...asas, ...x }, 1000)!;
const jawab = (p: Permintaan, m: object) => { const k = bentuk(p, { buat: 'teks', teks: '', pilih: [], ...m } as never); return k && { kod: k.kod, badan: k.badan.startsWith('{') ? JSON.parse(k.badan) as unknown : k.badan }; };
const putus = (decision: object) => ({ kod: 200, badan: { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } } });
const SOALAN = { questions: [{ question: 'Tema mana?', header: 'Tema', multiSelect: false, options: [{ label: 'Cerah', description: 'a' }, { label: 'Gelap', description: 'b' }] }], lain: { a: 1 } };

test('output setiap hook', () => {
  for (const app of ['claude-code', 'codex']) {
    const p = buat({ app });
    assert.deepEqual(jawab(p, { buat: 'allow' }), putus({ behavior: 'allow' }));
    assert.deepEqual(jawab(p, { buat: 'tak' }), putus({ behavior: 'deny', message: 'User tak benarkan (dari PixelMe).' }));
    assert.deepEqual(jawab(p, { teks: 'guna pnpm' }), putus({ behavior: 'deny', message: 'User tulis dari telefon: guna pnpm' }));
    assert.equal(jawab(p, { buat: 'pilih', pilih: [[0]] }), null);
  }
  const plan = buat({ alat: 'ExitPlanMode', kunci: 'ExitPlanMode', input: { plan: '# Buat', planFilePath: 'C:\\p.md' } });
  assert.deepEqual(jawab(plan, { buat: 'allow' }), putus({ behavior: 'allow', updatedInput: { plan: '# Buat', planFilePath: 'C:\\p.md' } }));
  const stop = { peristiwa: 'Stop', alat: '', input: {} };
  assert.deepEqual(jawab(buat(stop), { teks: 'Tukar warna' }), { kod: 202, badan: 'User tulis dari telefon: Tukar warna' });
  assert.deepEqual(jawab(buat({ ...stop, app: 'codex' }), { teks: 'Tukar warna' }), { kod: 200, badan: { decision: 'block', reason: 'Tukar warna' } });
  assert.equal(jawab(buat(stop), { buat: 'allow' }), null);
});
test('soalan: pilihan, teks sendiri, banyak pilihan dan banyak soalan', () => {
  const p = buat({ alat: 'AskUserQuestion', kunci: 'AskUserQuestion', input: SOALAN }), ok = (answers: object, input: object = SOALAN) => putus({ behavior: 'allow', updatedInput: { ...input, answers } });
  assert.deepEqual(jawab(p, { buat: 'pilih', pilih: [[1]] }), ok({ 'Tema mana?': 'Gelap' }));
  assert.deepEqual(jawab(p, { teks: 'Ikut telefon' }), ok({ 'Tema mana?': 'Ikut telefon' }));
  assert.deepEqual(jawab(p, { buat: 'pilih', pilih: [[0, 1]] }), ok({ 'Tema mana?': 'Cerah' }), 'satu pilihan sahaja');
  for (const pilih of [[], [[]], [[9]], [[0], [0]], ['']]) assert.equal(jawab(p, { buat: 'pilih', pilih }), null, JSON.stringify(pilih));
  assert.equal(jawab(p, { buat: 'allow' }), null);
  const dua = { questions: [{ ...SOALAN.questions[0]!, multiSelect: true }, { question: 'Nama?', options: [] }] };
  assert.deepEqual(jawab(buat({ alat: 'AskUserQuestion', input: dua }), { buat: 'pilih', pilih: [[0, 1], 'Ali'] }), ok({ 'Tema mana?': 'Cerah, Gelap', 'Nama?': 'Ali' }, dua));
  const codex = jawab(buat({ app: 'codex', peristiwa: 'PreToolUse', alat: 'request_user_input', input: SOALAN }), { buat: 'pilih', pilih: [[1]] })!.badan as { hookSpecificOutput: Record<string, string> };
  assert.equal(codex.hookSpecificOutput['permissionDecision'], 'deny'); assert.match(codex.hookSpecificOutput['permissionDecisionReason']!, /Tema mana\? Gelap/);
  assert.equal(jenisKad(buat({ app: 'codex', peristiwa: 'PreToolUse' })), null, 'PreToolUse lain tak disokong');
});
test('butiran: user nampak semuanya, dan Allow ditolak kalau ada yang tersembunyi', () => {
  assert.deepEqual(butiran(buat()), { isi: 'Claude Code nak jalankan arahan:', arahan: 'npm install', penuh: true });
  assert.equal(butiran(buat({ alat: 'Edit', input: { file_path: 'a.css', old_string: 'x\ny', new_string: 'z', replace_all: true } })).arahan, 'a.css\n- x\n- y\n+ z\nreplace_all: true');
  assert.equal(butiran(buat({ alat: 'Bash', input: { command: 'ls', dangerouslyDisableSandbox: true } })).arahan, 'ls\ndangerouslyDisableSandbox: true');
  assert.deepEqual(butiran(buat({ alat: 'mcp__a__padam', input: { id: 7, description: 'd' } })), { isi: 'Claude Code nak guna alat padam:', arahan: 'id: 7\ndescription: d', penuh: true });
  for (const command of ['x'.repeat(20_001), 'curl -H "password=$(jahat)"', 'export TOKEN=abc123']) { const p = buat({ input: { command } }); assert.equal(butiran(p).penuh, false); assert.equal(jawab(p, { buat: 'allow' }), null); assert.ok(jawab(p, { buat: 'tak' })); }
  assert.match(butiran(buat({ input: { command: 'ls \u202e\u200b' } })).arahan, /<U\+202E><U\+200B>/);
});
test('bentuk permintaan yang salah ditolak', () => {
  for (const x of [{ v: 2 }, { app: 'claude-chat' }, { peristiwa: 'PostToolUse' }, { sesi: '' }, { input: [] }, { input: null }]) assert.equal(semakPermintaan({ ...asas, ...x }, 1), null, JSON.stringify(x));
});

function mula(o: { diam?: number; boleh?: boolean; hidup?: boolean; laptop?: boolean; depan?: boolean } = {}) {
  const s = { diam: 999, boleh: true, hidup: true, laptop: false, depan: false, ...o }, keluar: Record<string, Keluaran> = {};
  const t = new Tunggu({ telefon: () => s.boleh, laptop: (p) => s.laptop && !!ringkas(p), diDepan: () => s.depan, hidup: () => s.hidup, diam: () => s.diam, berubah: () => undefined });
  return { t, s, keluar, tambah: (n: string, x: object = {}) => t.tambah(buat(x), (k) => { assert.ok(!keluar[n], 'dijawab dua kali'); keluar[n] = k; }) };
}
const e = (jenis: Jenis, x: Partial<Peristiwa> = {}): Peristiwa => ({ v: 1, app: 'claude-code', permukaan: 'terminal', sesi: 's', jenis, masa: 2000, ...x });
const J = (m: object) => ({ buat: 'tak', teks: '', pilih: [], ...m }) as never;

test('id sekali guna: dua kali, lama dan rekaan tiada kesan', () => {
  const { t, keluar, tambah } = mula(), id = tambah('a')!;
  assert.equal(t.jawab('x'.repeat(22), J({})).sebab, 'dah_dijawab'); assert.equal(t.jawab(id, J({ buat: 'pilih' })).sebab, 'salah'); assert.equal(keluar['a'], undefined);
  assert.equal(t.jawab(id, J({})).sebab, 'dihantar'); assert.equal(t.jawab(id, J({ buat: 'allow' })).sebab, 'dah_dijawab'); assert.match(keluar['a']!.badan, /deny/);
});
test('tiada satu pun jalan lepas yang jadi jawapan', () => {
  const kes: [string, (m: ReturnType<typeof mula>) => void, object?][] = [
    ['alat siap', ({ t }) => t.bergerak(e('alat_siap', { kunci: 'Bash:1' }))], ['prompt', ({ t }) => t.bergerak(e('prompt'))], ['siap', ({ t }) => t.bergerak(e('siap'))], ['batal', ({ t }) => t.bergerak(e('batal'))], ['tutup', ({ t }) => t.bergerak(e('tutup'))],
    ['tamat masa', ({ t }) => t.semak(1000 + HAD_TUNGGU)], ['proses mati', ({ t, s }) => { s.hidup = false; t.semak(1500); }, { pid: 5 }], ['user ada', ({ t, s }) => { s.diam = 0; t.semak(3000); }, { app: 'codex' }], ['telefon dan laptop tak boleh lagi', ({ t, s }) => { s.boleh = false; t.semak(1500); }], ['diputuskan', ({ t }) => t.lepaskan()],
    ['Stop: tutup', ({ t }) => t.bergerak(e('tutup')), { peristiwa: 'Stop' }]];
  for (const [nama, buatApa, x] of kes) { const m = mula(), id = m.tambah('a', x)!; buatApa(m); assert.deepEqual(m.keluar['a'], { kod: 204, badan: '' }, nama); assert.equal(m.t.jawab(id, J({ buat: 'allow' })).sebab, 'dah_dijawab', nama); }
  const mati = mula({ boleh: false }); assert.equal(mati.tambah('a'), null); assert.equal(mati.keluar['a']!.kod, 204);
});
test('yang tak berkaitan tak melepaskan', () => {
  const { t, s, keluar, tambah } = mula(); tambah('a'); tambah('stop', { peristiwa: 'Stop', sesi: 'z' });
  for (const x of [e('alat_siap', { kunci: 'Bash:2' }), e('prompt', { sesi: 'lain' }), e('prompt', { app: 'codex' }), e('siap', { masa: 500 }), e('alat', { kunci: 'Bash:1' }), e('siap', { sesi: 'z' }), e('alat_siap', { sesi: 'z' })]) t.bergerak(x);
  tambah('vsc', { permukaan: 'vscode' }); tambah('app', { permukaan: 'desktop' }); tambah('tanya', { alat: 'AskUserQuestion', input: SOALAN }); tambah('plan', { alat: 'ExitPlanMode', input: { plan: 'x' } });
  s.diam = 1; t.semak(2500); assert.deepEqual(keluar, {}, 'input mungkin sebelum permintaan');
  s.diam = 0; t.semak(3000); assert.deepEqual(Object.keys(keluar), ['app', 'tanya', 'plan'], 'hanya Stop Claude dan kebenaran Claude di terminal dan VS Code kekal bila user ada, sebab dialognya serentak');
  t.bergerak(e('dijawab', { kunci: 'Bash:1' })); assert.equal(keluar['a']!.kod, 204, 'dijawab di laptop');
  tambah('stop2', { peristiwa: 'Stop', sesi: 'z' }); assert.deepEqual(keluar['stop'], { kod: 204, badan: '' }, 'Stop baru menggantikan yang lama'); assert.equal(t.semua().length, 1);
  t.bergerak(e('prompt', { sesi: 'z' })); assert.equal(t.ada, false);
  tambah('cx', { app: 'codex', peristiwa: 'Stop', sesi: 'c' }); t.semak(3000); assert.equal(keluar['cx']!.kod, 204, 'Codex menunggu hook, jadi mesti dilepaskan');
});
test('helper putus: dibuang tanpa jawapan', () => { const { t, keluar, tambah } = mula(), id = tambah('a')!; t.buang(id); assert.deepEqual([keluar, t.ada, t.jawab(id, J({ buat: 'allow' })).sebab], [{}, false, 'dah_dijawab']); });
test('butang di laptop: ditahan sampai user menekan atau membuka sesi itu', () => {
  const cx = { app: 'codex' }, kes: [string, Parameters<typeof mula>[0], object, boolean][] = [
    ['tanpa telefon, user di app lain', { boleh: false, laptop: true, diam: 0 }, cx, true], ['tanpa telefon, sesi itu di depan', { boleh: false, laptop: true, depan: true }, cx, false],
    ['ada telefon, user di app lain', { laptop: true, diam: 0 }, cx, true], ['ada telefon, sesi di depan tetapi user tiada', { laptop: true, depan: true }, cx, true], ['ada telefon, sesi di depan dan user ada', { laptop: true, depan: true, diam: 0 }, cx, false],
    ['arahan terlalu panjang', { boleh: false, laptop: true }, { ...cx, input: { command: 'x'.repeat(201) } }, false], ['soalan', { boleh: false, laptop: true }, { ...cx, alat: 'request_user_input', input: SOALAN }, false], ['Siap', { boleh: false, laptop: true }, { peristiwa: 'Stop' }, false],
    ['Claude: dialognya serentak', { boleh: false, laptop: true, depan: true, diam: 0 }, { permukaan: 'vscode' }, true]];
  for (const [nama, o, x, kekal] of kes) { const m = mula(o); m.tambah('a', x); m.t.semak(5000); assert.equal(m.t.ada, kekal, nama); if (!kekal) assert.deepEqual(m.keluar['a'], { kod: 204, badan: '' }, nama); }
});
test('butang di laptop: hanya bila seluruh arahan nampak', () => {
  assert.deepEqual(ringkas(buat()), { isi: 'Claude Code nak jalankan arahan:', arahan: 'npm install' });
  for (const x of [{ input: { command: 'x'.repeat(201) } }, { input: { command: 'a\nb\nc\nd\ne\nf' } }, { input: { command: 'export TOKEN=abc123' } }, { input: {} }, { alat: 'ExitPlanMode', input: { plan: 'x' } }, { alat: 'AskUserQuestion', input: SOALAN }, { peristiwa: 'Stop' }]) assert.equal(ringkas(buat(x)), null, JSON.stringify(x).slice(0, 60));
});
test('bubble dan Sesi Aktif: butang hanya untuk permintaan sesi itu sendiri', () => {
  const o = new Otak(() => Object.fromEntries(SUIS.map((s) => [s, true])) as Notifikasi), h = (jenis: Jenis, x: Partial<Peristiwa> = {}) => o.terima(e(jenis, x), 9000), { t, tambah } = mula();
  h('prompt', { tajuk: 'Borang', projek: 'web', pid: 7 }); h('prompt', { app: 'codex', sesi: 'c', tajuk: 'Pakej', masa: 1500 }); h('prompt', { app: 'chatgpt', sesi: 'w', permukaan: 'web', tajuk: 'Nota', masa: 1200 }); h('siap', { app: 'chatgpt', sesi: 'w', permukaan: 'web' });
  h('perlu_allow', { app: 'codex', sesi: 'c', kunci: 'Bash:1', teks: 'npm install' }); tambah('lain', { app: 'codex', sesi: 'x' }); tambah('kunci lain', { app: 'codex', sesi: 'c', kunci: 'Bash:2', input: { command: 'x'.repeat(300) } });
  assert.equal(untukBubble(t.semua(), o.bubble(9000)!.id), undefined); const id = tambah('a', { app: 'codex', sesi: 'c' })!; assert.equal(untukBubble(t.semua(), o.bubble(9000)!.id)![0], id);
  assert.deepEqual(barisSesi(o.terbuka(), t.semua()), [
    { sesi: 'codex:c', ikon: 'kebenaran', tajuk: 'Pakej', keterangan: 'Codex · terminal · tunggu kebenaran', izin: { id, arahan: 'npm install' } }, { sesi: 'claude-code:s', ikon: 'fikir', tajuk: 'Borang', keterangan: 'Claude Code · terminal · sedang fikir' }, { sesi: 'chatgpt:w', ikon: 'siap', tajuk: 'Nota', keterangan: 'ChatGPT · browser · rehat' }].sort((a, b) => Number(b.ikon === 'kebenaran') - Number(a.ikon === 'kebenaran') || o.terbuka().findIndex((s) => s.sesi === a.sesi) - o.terbuka().findIndex((s) => s.sesi === b.sesi)));
  assert.equal(o.terbuka().find((s) => s.sesi === 'claude-code:s')!.pid, 7);
  const { p } = t.jawab(id, J({})); o.terima({ ...dahDijawab(p!), masa: 9500 }, 9500); assert.equal(barisSesi(o.terbuka(), t.semua()).some((b) => b.izin), false);
});
