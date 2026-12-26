import assert from 'node:assert/strict';
import test from 'node:test';
import { Isyarat, kenalApp, tajukHalaman, type Lihatan } from '../src/extension/signal.ts';

const main = (s: Partial<Lihatan>[], pada?: (i: Isyarat, t: number) => void) => {
  const i = new Isyarat(); const l: Lihatan = { henti: false, kad: false, panjang: 0, laluan: '/new', t: 0 };
  return s.flatMap((x) => { Object.assign(l, x); pada?.(i, l.t); return i.lihat(l); });
};
const ID = '/c/6b2bd352-387c-83ee-9801-219f1673bd61';

test('rakaman ChatGPT sebenar: fikir, kerja, siap', () => {
  // [t, stop, panjang] dari chatgpt.com, 23 Dis 2026
  const r = [[453, 1, 404], [1404, 1, 420], [2607, 1, 412], [4581, 1, 424], [4825, 1, 451], [5001, 1, 455], [6602, 1, 595], [8325, 0, 595], [8700, 0, 595], [9600, 0, 595]] as const;
  assert.deepEqual(main(r.map(([t, h, panjang]) => ({ t, henti: !!h, panjang }))), ['prompt', 'alat', 'siap']);
});
test('Stop hilang 0.37 s di tengah kerja (Codex web) bukan siap', () => {
  assert.deepEqual(main([{ t: 833, henti: true }, { t: 1659, henti: false }, { t: 2025, henti: true }, { t: 13012, henti: false }]), ['prompt']);
});
test('user tekan Stop: batal', () => {
  assert.deepEqual(main([{ t: 0, henti: true }, { t: 2000, henti: false }, { t: 3300 }], (i, t) => { if (t === 2000) i.henti(1950); }), ['prompt', 'batal']);
});
test('perbualan baru dapat ID: tetap siap. Pindah perbualan: batal', () => {
  assert.deepEqual(main([{ t: 0, henti: true, laluan: '/' }, { t: 900, henti: false, laluan: ID }, { t: 2200 }]), ['prompt', 'siap']);
  assert.deepEqual(main([{ t: 0, henti: true, laluan: ID }, { t: 900, henti: false, laluan: '/' }, { t: 2200 }]), ['prompt', 'batal']);
});
test('kad kebenaran buka dan tutup; kad tahan "siap" walau Stop hilang', () => {
  assert.deepEqual(main([{ t: 0, henti: true }, { t: 500, kad: true, henti: false }, { t: 9000 }, { t: 9500, kad: false, henti: true }, { t: 12000, henti: false }, { t: 13300 }]), ['prompt', 'perlu_allow', 'dijawab', 'siap']);
});
test('kenal app dan tajuk', () => {
  assert.equal(kenalApp('claude.ai', '/code/session_1', ''), 'claude-code');
  assert.equal(kenalApp('claude.ai', '/chat/x', ''), 'claude-chat');
  assert.equal(kenalApp('chatgpt.com', '/', 'Switch mode, current mode: Codex'), 'codex');
  assert.equal(kenalApp('chatgpt.com', '/local/x', ''), 'codex');
  assert.equal(kenalApp('chatgpt.com', '/c/x', ''), 'chatgpt');
  assert.equal(tajukHalaman('Ayat ringkas - Claude'), 'Ayat ringkas');
  assert.equal(tajukHalaman('New session - Claude'), '');
  assert.equal(tajukHalaman('ChatGPT'), '');
});
