import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buang, buangSemua, failHook, pasang, rancang, tulis } from '../src/main/hook-files.ts';

const H = 'C:\\Apps\\PixelMe\\resources\\helper\\pixelme-helper.exe', lain = { type: 'command', command: 'echo hai' };
const user = () => ({ model: 'x', hooks: { Stop: [{ matcher: '', hooks: [lain] }], PreCompact: [{ hooks: [lain] }] }, theme: 'dark' });

test('pasang menggabung, buang memulangkan yang asal, dua kali tetap satu', () => {
  for (const s of ['claude', 'codex'] as const) for (const asal of [user(), {}, { hooks: {} }, { theme: 'dark' }]) {
    const a = pasang(asal, s, H), b = pasang(a, s, H.replace('Apps', 'Lain')), teks = JSON.stringify(b);
    assert.equal(teks.split('pixelme-helper.exe').length - 1, s === 'claude' ? 16 : 8); assert.ok(!teks.includes('Apps'), 'laluan lama diganti');
    assert.deepEqual(buang(b), 'hooks' in asal && !Object.keys(asal.hooks as object).length ? {} : asal);
    assert.deepEqual(Object.keys(a).filter((k) => k !== 'hooks'), Object.keys(asal).filter((k) => k !== 'hooks'));
  }
  const a = pasang(user(), 'claude', H) as { hooks: Record<string, { hooks: unknown[] }[]> };
  assert.deepEqual(a.hooks['Stop'], [{ matcher: '', hooks: [lain] }, { hooks: [{ type: 'command', command: H, args: ['--hook', 'claude'], async: true, timeout: 5 }] }]);
  assert.deepEqual(a.hooks['SessionEnd']![0]!.hooks, [{ type: 'command', command: H, args: ['--hook', 'claude'], timeout: 1 }]);
});
test('susunan fail user kekal: entri yang sama tak ditulis semula, dan hook jawapan hanya menambah baris', () => {
  const p = pasang(user(), 'claude', H) as { hooks: Record<string, { hooks: Record<string, unknown>[] }[]> };
  const susun = Object.fromEntries(Object.entries(p.hooks).reverse().map(([k, g]) => [k, g.map((x) => ({ ...x, hooks: x.hooks.map((h) => Object.fromEntries(Object.entries(h).reverse())) }))]));
  const asal = { a: 1, hooks: susun, theme: 'dark' }, baris = (j: unknown) => JSON.stringify(j, null, 2).replaceAll(',\n', '\n').split('\n');
  assert.equal(JSON.stringify(pasang(asal, 'claude', H)), JSON.stringify(asal));
  const baru = baris(pasang(asal, 'claude', H, true)); let i = 0; for (const b of baris(asal)) { i = baru.indexOf(b, i) + 1; assert.ok(i, `hilang atau beralih: ${b}`); }
});
test('entri campur dalam kumpulan yang sama: hanya entri kita dibuang', () => {
  assert.deepEqual(buang({ hooks: { Stop: [{ hooks: [lain, { type: 'command', command: H }] }] } }), { hooks: { Stop: [{ hooks: [lain] }] } });
});
test('fail: sandaran, jarak, CRLF, BOM dan JSON rosak', () => {
  const d = mkdtempSync(join(tmpdir(), 'pixelme-')), f = join(d, 'settings.json');
  try {
    const asal = JSON.stringify(user(), null, 4).replaceAll('\n', '\r\n'); writeFileSync(f, asal);
    const b = tulis(f, rancang(f, (j) => pasang(j, 'claude', H)))!; assert.equal(readFileSync(b, 'utf8'), asal);
    tulis(f, rancang(f, buang)); assert.equal(readFileSync(f, 'utf8'), asal, 'sama bait demi bait selepas dibuang');
    assert.equal(tulis(f, rancang(f, buang)), null, 'tiada perubahan, tiada sandaran baru');
    writeFileSync(f, '\uFEFF{"a":1}'); assert.doesNotThrow(() => rancang(f, buang));
    writeFileSync(f, '{"a":1,}'); assert.throws(() => rancang(f, (j) => pasang(j, 'claude', H)), /tak disentuh/); assert.equal(readFileSync(f, 'utf8'), '{"a":1,}');
    assert.ok(readdirSync(d).every((n) => !n.endsWith('.tmp')));
  } finally { rmSync(d, { recursive: true }); }
});
test('uninstall: hook user kekal, sandaran yang dah sama dibuang, fail rosak tak disentuh', () => {
  const d = mkdtempSync(join(tmpdir(), 'pixelme-')), rumah = process.env['USERPROFILE'], codex = process.env['CODEX_HOME'];
  try {
    process.env['USERPROFILE'] = d; delete process.env['CODEX_HOME']; mkdirSync(join(d, '.claude')); mkdirSync(join(d, '.codex'));
    const c = failHook('claude'), x = failHook('codex'), asal = JSON.stringify(user(), null, 2); assert.ok(c.startsWith(d));
    writeFileSync(c, asal); writeFileSync(x, '{}\n');
    for (const [f, s] of [[c, 'claude'], [x, 'codex']] as const) tulis(f, rancang(f, (j) => pasang(j, s, H)));
    assert.equal(buangSemua(), true); assert.equal(readFileSync(c, 'utf8'), asal); assert.equal(readFileSync(x, 'utf8'), '{}\n');
    assert.deepEqual([readdirSync(join(d, '.claude')), readdirSync(join(d, '.codex'))], [['settings.json'], ['hooks.json']]);
    writeFileSync(c, '{rosak'); assert.equal(buangSemua(), false); assert.equal(readFileSync(c, 'utf8'), '{rosak');
  } finally { process.env['USERPROFILE'] = rumah; if (codex) process.env['CODEX_HOME'] = codex; rmSync(d, { recursive: true }); }
});
