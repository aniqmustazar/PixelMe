import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { tabClaude } from '../src/main/vscode-tabs.ts';

const akar = mkdtempSync(join(tmpdir(), 'pixelme-')); after(() => rmSync(akar, { recursive: true }));
function tulis(nama: string, nilai: object | string | null, dir = akar): void {
  mkdirSync(join(dir, nama), { recursive: true }); const db = new DatabaseSync(join(dir, nama, 'state.vscdb'));
  db.exec('create table if not exists ItemTable (key text unique on conflict replace, value blob); delete from ItemTable');
  if (nilai !== null) db.prepare('insert into ItemTable values (?, ?)').run('Anthropic.claude-code', Buffer.from(typeof nilai === 'string' ? nilai : JSON.stringify(nilai)));
  db.close();
}
const dapat = (dir = akar) => { const s = tabClaude(dir); return s && [...s].sort(); };

test('tab dan sidebar semua tetingkap VS Code digabung', () => {
  tulis('satu', { panelTabSessions: [{ sessionId: 'a', title: 'Rahsia' }, { sessionId: 'b' }], sidebarChatSession: 'c', lain: 'x' }); tulis('dua', { panelTabSessions: [], sidebarChatSession: 'd' }); tulis('tanpa-claude', null);
  assert.deepEqual(dapat(), ['a', 'b', 'c', 'd']);
});
test('tab ditukar kepada sesi lain: sesi lama hilang daripada rekod', async () => {
  await new Promise((r) => setTimeout(r, 20)); tulis('dua', { panelTabSessions: [], sidebarChatSession: 'e' }); assert.deepEqual(dapat(), ['a', 'b', 'c', 'e']);
});
test('tiada tab langsung bukan sama dengan tak tahu', () => {
  const d = join(akar, '../', `${akar.split(/[\\/]/).at(-1)}-kosong`); after(() => rmSync(d, { recursive: true }));
  tulis('x', { panelTabSessions: [] }, d); assert.deepEqual(dapat(d), []);
  rmSync(d, { recursive: true }); tulis('y', { bentukBaru: 1 }, d); assert.equal(dapat(d), null, 'bentuk rekod dah berubah');
  rmSync(d, { recursive: true }); tulis('z', 'bukan json', d); assert.equal(dapat(d), null, 'JSON rosak');
  rmSync(d, { recursive: true }); mkdirSync(join(d, 'w'), { recursive: true }); writeFileSync(join(d, 'w', 'state.vscdb'), 'bukan sqlite'); assert.equal(dapat(d), null, 'fail rosak');
  assert.equal(dapat(join(d, 'tiada')), null, 'VS Code tak dipasang');
});
