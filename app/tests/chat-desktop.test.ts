import assert from 'node:assert/strict';
import test from 'node:test';
import type { Peristiwa } from '../src/types.ts';
import { ChatDesktop } from '../src/main/chat-desktop.ts';

test('mula, kerja selepas 4 saat, siap', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const p: Peristiwa[] = [], c = new ChatDesktop((x) => p.push(x));
  c.pada('claude-chat', 'mula', 5, 0); t.mock.timers.tick(3999); assert.equal(p.length, 1);
  t.mock.timers.tick(1); c.pada('claude-chat', 'siap', 5, 9000); c.pada('claude-chat', 'siap', 5, 9001); t.mock.timers.tick(9000);
  assert.deepEqual(p.map((x) => x.jenis), ['prompt', 'alat', 'siap']); assert.equal(p[0]!.pid, 5);
});
test('hook Codex menang atas UI Automation app ChatGPT', () => {
  const p: Peristiwa[] = [], c = new ChatDesktop((x) => p.push(x));
  c.codex(1000); c.pada('chatgpt', 'mula', 5, 1800); assert.equal(p.length, 0);
  c.pada('chatgpt', 'mula', 5, 9000); c.codex(9300); c.pada('chatgpt', 'siap', 5, 12000);
  assert.deepEqual(p.map((x) => x.jenis), ['prompt', 'tutup']);
});
test('sensor mati: status dibuang', () => {
  const p: Peristiwa[] = [], c = new ChatDesktop((x) => p.push(x));
  c.pada('claude-chat', 'mula', 5, 0); c.putus(100); assert.deepEqual(p.map((x) => x.jenis), ['prompt', 'tutup']);
});
