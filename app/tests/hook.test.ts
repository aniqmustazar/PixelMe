// Jalankan pixelme-helper.exe sebenar dengan JSON hook, dan semak apa yang sampai ke pelayan.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { mulaPelayan } from '../src/main/server.ts';
import type { Peristiwa } from '../src/types.ts';

const exe = resolve(import.meta.dirname, '../../helper/bin/pixelme-helper.exe'), dir = mkdtempSync(join(tmpdir(), 'pixelme-')), dapat: Peristiwa[] = [];
const { port, pelayan } = await mulaPelayan({ token: 't', asalExtension: 'x', pada: (p) => dapat.push(p), port: 47814 });
writeFileSync(join(dir, 'runtime.json'), JSON.stringify({ port, token: 't', pid: process.pid }));
after(() => { pelayan.close(); rmSync(dir, { recursive: true }); });
const biasa = { session_id: 'abc', cwd: 'C:\\kerja\\projek-web', transcript_path: 'C:\\rahsia.jsonl' };
function jalan(o: object | string, sumber = 'claude', data = dir): Promise<{ kod: number | null; keluar: string; ms: number }> {
  return new Promise((ok) => {
    const t = performance.now(), c = spawn(exe, ['--hook', sumber], { env: { ...process.env, PIXELME_DATA: data } }); let keluar = '';
    c.stdout.on('data', (d) => keluar += d); c.stderr.on('data', (d) => keluar += d); c.on('exit', (kod) => ok({ kod, keluar, ms: performance.now() - t })); c.stdin.on('error', () => undefined);
    c.stdin.end(typeof o === 'string' ? o : JSON.stringify({ ...biasa, ...o }));
  });
}
async function satu(o: object, sumber?: string): Promise<Peristiwa | undefined> { dapat.length = 0; const r = await jalan(o, sumber); assert.deepEqual([r.kod, r.keluar], [0, ''], JSON.stringify(o)); return dapat[0]; }

test('helper ada', () => assert.ok(existsSync(exe), 'jalankan npm run build:helper'));
test('pemetaan semua peristiwa Claude Code', async () => {
  const alat = { tool_name: 'Bash', tool_input: { command: 'npm install', description: 'x' }, tool_use_id: 'u' };
  const kes: [object, Partial<Peristiwa> | null][] = [
    [{ hook_event_name: 'SessionStart', source: 'startup' }, { jenis: 'buka', sambung: undefined, tab: undefined }], [{ hook_event_name: 'SessionStart', source: 'resume', session_title: 'T' }, { jenis: 'buka', tajuk: 'T', sambung: true }],
    [{ hook_event_name: 'SessionStart', source: 'compact' }, null],
    [{ hook_event_name: 'UserPromptSubmit', prompt: 'Baiki  borang\nlog masuk 😀 dan semua ujian yang gagal' }, { jenis: 'prompt', projek: 'projek-web', app: 'claude-code', sesi: 'abc' }],
    [{ hook_event_name: 'PreToolUse', ...alat }, { jenis: 'alat' }], [{ hook_event_name: 'PostToolUse', ...alat, tool_response: 'x' }, { jenis: 'alat_siap' }], [{ hook_event_name: 'PostToolUseFailure', ...alat, error: 'e' }, { jenis: 'alat_siap' }],
    [{ hook_event_name: 'PermissionRequest', ...alat }, { jenis: 'perlu_allow', teks: 'npm install' }], [{ hook_event_name: 'PermissionDenied', ...alat }, { jenis: 'dijawab' }],
    [{ hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [{ question: 'Cerah atau gelap?' }] } }, { jenis: 'perlu_jawapan', teks: 'Cerah atau gelap?', kunci: 'AskUserQuestion' }],
    [{ hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [], answers: {} } }, { jenis: 'alat_siap', kunci: 'AskUserQuestion' }],
    [{ hook_event_name: 'PreToolUse', tool_name: 'ExitPlanMode', tool_input: { plan: 'p' } }, { jenis: 'perlu_jawapan', kunci: 'ExitPlanMode' }],
    [{ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'm' }, { jenis: 'perlu_allow', kunci: 'Notification' }], [{ hook_event_name: 'Notification', notification_type: 'idle_prompt' }, null],
    [{ hook_event_name: 'Elicitation', mcp_server_name: 'm', message: 'Apa?' }, { jenis: 'perlu_jawapan', teks: 'Apa?', kunci: 'Elicitation:m' }], [{ hook_event_name: 'ElicitationResult', mcp_server_name: 'm' }, { jenis: 'dijawab', kunci: 'Elicitation:m' }],
    [{ hook_event_name: 'TaskCreated', task_id: '7', task_subject: 'Tulis ujian' }, { jenis: 'tugas_cipta', kunci: '7', tajuk: 'Tulis ujian' }], [{ hook_event_name: 'TaskCompleted', task_id: '7' }, { jenis: 'tugas_siap', kunci: '7' }],
    [{ hook_event_name: 'Stop', last_assistant_message: '```js\nx\n```\nSiap dah.', background_tasks: [{ description: 'dev', status: 'running' }, { description: 'lama', status: 'completed' }] }, { jenis: 'siap', teks: 'Siap dah.', latar: ['dev'] }],
    [{ hook_event_name: 'StopFailure', error: 'rate_limit' }, { jenis: 'ralat', teks: 'rate_limit' }], [{ hook_event_name: 'Interrupt', source: 'user' }, { jenis: 'batal' }], [{ hook_event_name: 'SessionEnd', reason: 'other' }, { jenis: 'tutup' }],
    [{ hook_event_name: 'SubagentStop' }, null], [{ hook_event_name: 'PreToolUse', ...alat, agent_id: 'a' }, { jenis: 'alat', agen: true }]];
  for (const [o, jangka] of kes) { const p = await satu(o); if (!jangka) { assert.equal(p, undefined, JSON.stringify(o)); continue; } for (const [k, v] of Object.entries(jangka)) assert.deepEqual(p?.[k as keyof Peristiwa], v, `${JSON.stringify(o)} ${k}`); }
  assert.equal((await satu({ hook_event_name: 'UserPromptSubmit', prompt: 'Baiki  borang\nlog masuk 😀 ya' }))!.tajuk, 'Baiki borang log masuk 😀 ya');
  const tajuk = async (prompt: string) => (await satu({ hook_event_name: 'UserPromptSubmit', prompt }))!.tajuk; assert.equal(await tajuk('<ide_opened_file>The user opened a.png\nin the IDE.</ide_opened_file>\n<browser_instruction># Chrome\n<b>x</b></browser_instruction>test'), 'test');
  assert.equal(await tajuk('<ide_selection>x</ide_selection>'), undefined, 'konteks sahaja: nama projek dipakai'); assert.equal(await tajuk('<div>a</div> kenapa rosak'), '<div>a</div> kenapa rosak', 'kod yang user taip kekal');
});
test('kunci sama untuk input yang sama walaupun susunan medan berbeza', async () => {
  const a = await satu({ hook_event_name: 'PermissionRequest', tool_name: 'Edit', tool_input: { file_path: 'a', x: { b: 1, a: [1, 'é'] } } }), b = await satu({ hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { x: { a: [1, 'é'], b: 1 }, file_path: 'a' } }), c = await satu({ hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: 'b' } });
  assert.equal(a!.kunci, b!.kunci); assert.notEqual(a!.kunci, c!.kunci); assert.match(a!.kunci!, /^Edit:[0-9a-f]{16}$/);
});
test('Codex', async () => {
  assert.partialDeepStrictEqual(await satu({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: ['git', 'push'] }, turn_id: 't' }, 'codex'), { app: 'codex', jenis: 'perlu_allow', teks: 'git push' });
  assert.partialDeepStrictEqual(await satu({ hook_event_name: 'Stop', last_assistant_message: 'Siap' }, 'codex'), { app: 'codex', jenis: 'siap', latar: [] });
});
test('tab: hanya claude.exe yang dijalankan terus oleh VS Code, bukan yang dalam terminalnya', async () => {
  // Salinan cmd.exe dengan nama lain, supaya pokok prosesnya sama seperti yang sebenar.
  const cmd = process.env['ComSpec']!, f = (n: string) => join(dir, n), rantai = async (mula: string) => { dapat.length = 0; const c = spawn(f('code.exe'), ['/d', '/c', f(mula)], { env: { ...process.env, PIXELME_DATA: dir } }); c.stdin.end(JSON.stringify({ ...biasa, hook_event_name: 'Stop' })); await new Promise((r) => c.on('exit', r)); return dapat[0]!; };
  for (const n of ['code.exe', 'claude.exe']) copyFileSync(cmd, f(n));
  writeFileSync(f('hook.cmd'), `@"${exe}" --hook claude\r\n`); writeFileSync(f('extension.cmd'), `@"${f('claude.exe')}" /d /c "${f('hook.cmd')}"\r\n`); writeFileSync(f('terminal.cmd'), `@"${cmd}" /d /c "${f('extension.cmd')}"\r\n`);
  const a = await rantai('extension.cmd'), b = await rantai('terminal.cmd'); assert.deepEqual([a.permukaan, a.tab, a.pid! > 0], ['vscode', true, true]); assert.deepEqual([b.permukaan, b.tab, b.pid! > 0], ['vscode', undefined, true]);
});
test('transkrip dan output alat tak dihantar', async () => {
  const p = await satu({ hook_event_name: 'PostToolUse', tool_name: 'Read', tool_input: { file_path: 'a' }, tool_response: 'ISI-RAHSIA' }); assert.ok(!/RAHSIA|rahsia/.test(JSON.stringify(p)));
});
test('sentiasa exit 0 tanpa output: input rosak, kosong, besar, pelayan mati', async () => {
  for (const s of ['', 'bukan json', '[]', '{"hook_event_name":5}']) { const r = await jalan(s); assert.deepEqual([r.kod, r.keluar], [0, ''], s); }
  dapat.length = 0; const besar = await jalan({ hook_event_name: 'PostToolUse', tool_name: 'Read', tool_input: {}, tool_response: 'é'.repeat(5_000_000) }); assert.deepEqual([besar.kod, besar.keluar, dapat.length], [0, '', 1]);
  const kosong = mkdtempSync(join(tmpdir(), 'pixelme-'));
  const tiada = await jalan({ hook_event_name: 'Stop' }, 'claude', kosong); assert.deepEqual([tiada.kod, tiada.keluar], [0, '']);
  const s = spawnSync('cmd', ['/c', 'exit 0']); writeFileSync(join(kosong, 'runtime.json'), JSON.stringify({ port: 47822, token: 't', pid: s.pid })); const mati = await jalan({ hook_event_name: 'Stop' }, 'claude', kosong); assert.deepEqual([mati.kod, mati.keluar], [0, '']);
  writeFileSync(join(kosong, 'runtime.json'), JSON.stringify({ port: 47822, token: 't', pid: process.pid })); const port_mati = await jalan({ hook_event_name: 'Stop' }, 'claude', kosong); assert.equal(port_mati.kod, 0);
  rmSync(kosong, { recursive: true }); console.log(`masa: pelayan mati ${mati.ms.toFixed(0)} ms, port tertutup ${port_mati.ms.toFixed(0)} ms, 10 MB ${besar.ms.toFixed(0)} ms`);
  let n = 0; for (let i = 0; i < 5; i++) n += (await jalan({ hook_event_name: 'Stop' })).ms; console.log(`masa: biasa ${(n / 5).toFixed(0)} ms`);
});
