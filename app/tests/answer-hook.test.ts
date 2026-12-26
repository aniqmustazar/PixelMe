// Jalankan pixelme-helper.exe --jawab sebenar dengan JSON hook tiruan. Tiada sesi AI di sini, dan ujian ini tak pernah menghantar Allow.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { mulaPelayan } from '../src/main/server.ts';
import { Tunggu } from '../src/main/pending-requests.ts';
import { milikJawab, buang, pasang } from '../src/main/hook-files.ts';

const exe = resolve(import.meta.dirname, '../../helper/bin/pixelme-helper.exe'), dir = mkdtempSync(join(tmpdir(), 'pixelme-'));
let boleh = true; const tunggu = new Tunggu({ telefon: () => boleh, laptop: () => false, diDepan: () => true, hidup: () => true, diam: () => 999, berubah: () => undefined });
const { port, pelayan } = await mulaPelayan({ token: 't', asalExtension: 'chrome-extension://x', pada: () => undefined, port: 47816, tunggu: (p, jawab) => { const id = tunggu.tambah(p, jawab); return () => { if (id) tunggu.buang(id); }; } });
const tulisRuntime = (d: string, p = port) => writeFileSync(join(d, 'runtime.json'), JSON.stringify({ port: p, token: 't', pid: process.pid })); tulisRuntime(dir);
after(() => { pelayan.close(); rmSync(dir, { recursive: true }); });
type Hasil = { kod: number | null; stdout: string; stderr: string; ms: number };
function mula(o: object, sumber = 'claude', data = dir): { c: ChildProcess; tamat: Promise<Hasil> } {
  const t = performance.now(), c = spawn(exe, ['--jawab', sumber], { env: { ...process.env, PIXELME_DATA: data } }), k: Buffer[] = [], r: Buffer[] = [];
  c.stdout.on('data', (d: Buffer) => k.push(d)); c.stderr.on('data', (d: Buffer) => r.push(d)); c.stdin.end(typeof o === 'string' ? o : JSON.stringify({ session_id: 's', cwd: 'C:\\kerja\\web', ...o }));
  return { c, tamat: new Promise((ok) => c.on('close', (kod) => ok({ kod, stdout: Buffer.concat(k).toString('utf8'), stderr: Buffer.concat(r).toString('utf8'), ms: performance.now() - t }))) };
}
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function id(): Promise<string> { for (let i = 0; i < 100; i++) { const x = tunggu.semua()[0]; if (x) return x[0]; await jeda(20); } throw new Error('tiada permintaan'); }
const J = (m: object) => ({ buat: 'teks', teks: '', pilih: [], ...m }) as never;
const minta = { hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'npm install' } }, kosong = (r: Hasil) => [r.kod, r.stdout, r.stderr];

test('Tak dan teks sampai ke AI sebagai UTF-8', async () => {
  const a = mula(minta), i = await id(); assert.deepEqual([tunggu.semua()[0]![1].projek, tunggu.semua()[0]![1].kunci.startsWith('Bash:')], ['web', true]); const t0 = performance.now();
  assert.equal(tunggu.jawab(i, J({ teks: 'guna pnpm · 😀 é' })).sebab, 'dihantar'); const r = await a.tamat; console.log(`jawapan sampai dalam ${(performance.now() - t0).toFixed(0)} ms`);
  assert.deepEqual([r.kod, r.stderr, JSON.parse(r.stdout)], [0, '', { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'deny', message: 'User tulis dari telefon: guna pnpm · 😀 é' } } }]);
});
test('Stop Claude: stderr dan exit 2. Stop Codex: JSON', async () => {
  const stop = { hook_event_name: 'Stop', last_assistant_message: 'Siap dah.' };
  const a = mula(stop); tunggu.jawab(await id(), J({ teks: 'Tukar warna' })); assert.deepEqual(kosong(await a.tamat), [2, '', 'User tulis dari telefon: Tukar warna']);
  const b = mula(stop, 'codex'); tunggu.jawab(await id(), J({ teks: 'Tukar warna' })); assert.deepEqual(kosong(await b.tamat), [0, '{"decision":"block","reason":"Tukar warna"}', '']);
});
test('AskUserQuestion: input asal kekal, soalan unicode sepadan', async () => {
  const input = { questions: [{ question: 'Tema “mana” <b>?', header: 'T', multiSelect: false, options: [{ label: 'Cerah', description: '' }, { label: "Gelap's", description: '' }] }], n: 1.5, x: null };
  const a = mula({ hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: input }); tunggu.jawab(await id(), J({ buat: 'pilih', pilih: [[1]] }));
  assert.deepEqual(JSON.parse((await a.tamat).stdout).hookSpecificOutput.decision, { behavior: 'allow', updatedInput: { ...input, answers: { 'Tema “mana” <b>?': "Gelap's" } } });
});
test('semua keadaan lain: exit 0 tanpa output', async () => {
  const tiada = mkdtempSync(join(tmpdir(), 'pixelme-')), tertutup = mkdtempSync(join(tmpdir(), 'pixelme-')); tulisRuntime(tertutup, 47822);
  boleh = false; const [off, a, b, rosak, lain] = await Promise.all([mula(minta).tamat, mula(minta, 'claude', tiada).tamat, mula(minta, 'claude', tertutup).tamat, mula('bukan json' as never).tamat, mula({ ...minta, hook_event_name: 'PostToolUse' }).tamat]); boleh = true;
  for (const [n, r] of Object.entries({ off, a, b, rosak, lain })) assert.deepEqual(kosong(r), [0, '', ''], n); console.log(`suis OFF ${off.ms.toFixed(0)} ms, PixelMe tiada ${a.ms.toFixed(0)} ms, port tertutup ${b.ms.toFixed(0)} ms`);
  const lepas = mula(minta); await id(); tunggu.lepaskan(); assert.deepEqual(kosong(await lepas.tamat), [0, '', ''], 'dilepaskan');
  rmSync(tiada, { recursive: true }); rmSync(tertutup, { recursive: true });
});
test('helper dibunuh: permintaan dibuang. PixelMe mati: helper keluar tanpa output', async () => {
  const a = mula(minta), i = await id(); a.c.kill(); await a.tamat; for (let n = 0; n < 50 && tunggu.ada; n++) await jeda(20); assert.equal(tunggu.jawab(i, J({ buat: 'tak' })).sebab, 'dah_dijawab');
  const b = mula(minta); await id(); pelayan.closeAllConnections(); assert.deepEqual(kosong(await b.tamat), [0, '', '']);
});
test('/tunggu: token salah dan extension ditolak', async () => {
  const kod = async (h: Record<string, string>) => (await fetch(`http://127.0.0.1:${port}/tunggu`, { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', ...h } })).status;
  assert.deepEqual([await kod({}), await kod({ 'x-pixelme-token': 'salah' }), await kod({ 'x-pixelme-token': 't' })], [403, 403, 400]);
});
test('hook jawapan: dipasang bersama hook status, dan boleh dibuang berasingan', () => {
  const H = 'C:\\A\\pixelme-helper.exe', user = { hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo --jawab' }] }] } };
  for (const s of ['claude', 'codex'] as const) {
    const penuh = pasang(user, s, H, true); assert.deepEqual(buang(penuh, milikJawab), pasang(user, s, H)); assert.deepEqual(buang(penuh), user); assert.deepEqual(pasang(penuh, s, H, true), penuh);
  }
  const c = pasang({}, 'claude', H, true) as { hooks: Record<string, unknown[]> }, x = pasang({}, 'codex', H, true) as { hooks: Record<string, unknown[]> };
  assert.deepEqual(c.hooks['Stop']!.at(-1), { hooks: [{ type: 'command', command: H, args: ['--jawab', 'claude'], asyncRewake: true, timeout: 43200 }] });
  assert.deepEqual(c.hooks['PermissionRequest']!.at(-1), { hooks: [{ type: 'command', command: H, args: ['--jawab', 'claude'], timeout: 43200 }] });
  assert.deepEqual(x.hooks['PreToolUse']!.at(-1), { matcher: 'request_user_input', hooks: [{ type: 'command', command: `${H} --jawab codex`, timeout: 43200 }] });
});
