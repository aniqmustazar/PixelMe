import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

export type Sumber = 'claude' | 'codex';
type Json = Record<string, unknown>;
interface Kumpulan { matcher?: string; hooks?: Json[] }
const TANDA = 'pixelme-helper.exe';
const milikKita = (h: Json) => [h['command'], h['commandWindows']].some((c) => typeof c === 'string' && c.toLowerCase().includes(TANDA));
/** Entri hook jawapan sahaja. Hook status kekal bila telefon diputuskan. */
export const milikJawab = (h: Json) => milikKita(h) && [h['command'], ...(Array.isArray(h['args']) ? h['args'] : [])].some((c) => typeof c === 'string' && /(^|\s)--jawab(\s|$)/.test(c));

const PERISTIWA: Record<Sumber, string[]> = {
  claude: ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest', 'PermissionDenied', 'Elicitation', 'ElicitationResult', 'Notification', 'TaskCreated', 'TaskCompleted', 'Stop', 'StopFailure', 'Interrupt', 'SessionEnd'],
  codex: ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PermissionRequest', 'PostToolUse', 'Stop', 'Interrupt', 'SessionEnd'],
};
export const failHook = (s: Sumber): string => s === 'claude' ? join(homedir(), '.claude', 'settings.json') : join(process.env['CODEX_HOME'] || join(homedir(), '.codex'), 'hooks.json');

/** Hook jawapan menahan AI sampai telefon menjawab, jadi ia tak async. `asyncRewake` jalan di belakang dan membangunkan sesi. */
const JAWAB: Record<Sumber, [peristiwa: string, tambahan: Json, matcher?: string][]> = {
  claude: [['PermissionRequest', {}], ['Stop', { asyncRewake: true }]],
  codex: [['PermissionRequest', {}], ['Stop', {}], ['PreToolUse', {}, 'request_user_input']],
};
export const TIMEOUT_JAWAB = 43_200;
const arahan = (s: Sumber, mod: string, helper: string): Json => s === 'claude' ? { type: 'command', command: helper, args: [mod, 'claude'] }
  // Codex: satu baris arahan, dan mesti tetap supaya kelulusan user tak gugur.
  : { type: 'command', command: `${helper.includes(' ') ? `"${helper}"` : helper} ${mod} codex` };

function entri(s: Sumber, peristiwa: string, helper: string): Json {
  // Interrupt mengabaikan async, dan SessionEnd mesti sempat dihantar sebelum proses tamat.
  const segera = peristiwa === 'SessionEnd' || peristiwa === 'Interrupt', masa = segera ? { timeout: 1 } : { async: true, timeout: 5 };
  return { ...arahan(s, '--hook', helper), ...masa };
}

/** Buang entri kita sahaja. Kumpulan atau peristiwa yang jadi kosong kerana itu turut dibuang. */
export function buang(j: Json, milik: (h: Json) => boolean = milikKita): Json {
  const h = j['hooks'] as Record<string, Kumpulan[]> | undefined;
  if (!h || typeof h !== 'object') return j;
  const baru: Record<string, unknown> = {};
  for (const [e, k] of Object.entries(h)) {
    if (!Array.isArray(k) || !k.some((g) => g?.hooks?.some(milik))) { baru[e] = k; continue; }
    const sisa = k.flatMap((g) => { if (!g?.hooks?.some(milik)) return [g]; const lain = g.hooks.filter((x) => !milik(x)); return lain.length ? [{ ...g, hooks: lain }] : []; });
    if (sisa.length) baru[e] = sisa;
  }
  const { hooks: _lama, ...lain } = j;
  return Object.keys(baru).length || !Object.keys(h).length ? Object.fromEntries(Object.entries(j).map(([k, v]) => [k, k === 'hooks' ? baru : v])) : lain;
}
export function pasang(j: Json, s: Sumber, helper: string, jawab = false): Json {
  const b = buang(j), h = { ...(b['hooks'] as Record<string, Kumpulan[]> | undefined) };
  for (const e of PERISTIWA[s]) h[e] = [...(h[e] ?? []), { hooks: [entri(s, e, helper)] }];
  if (jawab) for (const [e, tambahan, matcher] of JAWAB[s]) h[e] = [...(h[e] ?? []), { ...(matcher ? { matcher } : {}), hooks: [{ ...arahan(s, '--jawab', helper), ...tambahan, timeout: TIMEOUT_JAWAB }] }];
  // Kekalkan susunan fail user: entri yang sama tepat dan kedudukan setiap kunci tak berubah.
  const asal = (j['hooks'] ?? {}) as Record<string, Kumpulan[]>, susun: Record<string, Kumpulan[]> = {};
  for (const e of new Set([...Object.keys(asal).filter((x) => h[x]), ...Object.keys(h)])) susun[e] = Array.isArray(asal[e]) && Array.isArray(h[e]) ? h[e].map((g) => asal[e]!.find((x) => isDeepStrictEqual(x, g)) ?? g) : h[e]!;
  return 'hooks' in j ? Object.fromEntries(Object.entries(j).map(([k, v]) => [k, k === 'hooks' ? susun : v])) : { ...j, hooks: susun };
}

/** Kira kandungan baru tanpa menulis. Baling ralat kalau JSON user rosak, supaya fail itu tak disentuh. */
export function rancang(fail: string, ubah: (j: Json) => Json): { lama: string; baru: string } {
  const lama = existsSync(fail) ? readFileSync(fail, 'utf8') : '', isi = lama.replace(/^\uFEFF/, '');
  let j: unknown;
  try { j = isi.trim() ? JSON.parse(isi) : {}; } catch (e) { throw new Error(`${fail} bukan JSON yang sah, jadi tak disentuh. ${(e as Error).message}`); }
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error(`${fail} bukan objek JSON, jadi tak disentuh.`);
  const baru = ubah(j as Json);
  if (JSON.stringify(baru) === JSON.stringify(j)) return { lama, baru: lama };
  const jarak = /\n([ \t]+)"/.exec(isi)?.[1] ?? '  ', eol = isi.includes('\r\n') ? '\r\n' : '\n';
  return { lama, baru: (JSON.stringify(baru, null, jarak) + (!isi || isi.endsWith('\n') ? '\n' : '')).replaceAll('\n', eol) };
}
/** Salinan sandaran bertarikh, tulis ke fail sementara, kemudian tukar nama. Pulangkan laluan sandaran. */
export function tulis(fail: string, r: { lama: string; baru: string }, sandar = true): string | null {
  if (r.lama === r.baru) return null;
  mkdirSync(dirname(fail), { recursive: true });
  let sandaran: string | null = null;
  if (existsSync(fail)) {
    if (readFileSync(fail, 'utf8') !== r.lama) throw new Error(`${fail} berubah semasa diproses. Cuba lagi.`);
    if (sandar) copyFileSync(fail, sandaran = `${fail}.pixelme-${new Date().toISOString().replace(/[:.]/g, '-')}.bak`);
  }
  const s = `${fail}.pixelme.tmp`; writeFileSync(s, r.baru); renameSync(s, fail); return sandaran;
}
/** Untuk uninstaller: buang hook kita dari kedua-dua fail, dan sandaran kita yang dah sama dengan fail akhir. Fail yang rosak tak disentuh. */
export function buangSemua(): boolean {
  let semua = true;
  for (const f of [failHook('claude'), failHook('codex')]) try {
    if (!existsSync(f)) continue;
    tulis(f, rancang(f, (j) => buang(j)), false);
    const akhir = readFileSync(f, 'utf8'), dir = dirname(f);
    for (const n of readdirSync(dir)) if (n.startsWith(`${basename(f)}.pixelme-`) && n.endsWith('.bak') && readFileSync(join(dir, n), 'utf8') === akhir) rmSync(join(dir, n));
  } catch { semua = false; }
  return semua;
}
