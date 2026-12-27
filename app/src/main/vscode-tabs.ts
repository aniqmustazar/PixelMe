// Sesi Claude Code yang sedang ditunjuk dalam tab atau sidebar VS Code, daripada rekod extension itu sendiri. Baca sahaja, dan hanya ID sesi yang diambil.
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** shortcut: paling banyak 20 tetingkap VS Code yang rekodnya terbaru, naikkan kalau user buka lebih daripada itu serentak. */
const HAD_FAIL = 20;
const TANYA = `select cast(json_extract(v, '$.sidebarChatSession') as text) sisi, json_type(v, '$.panelTabSessions') jenis,
  (select json_group_array(json_extract(t.value, '$.sessionId')) from json_each(v, '$.panelTabSessions') t) tab
  from (select cast(value as text) v from ItemTable where key = 'Anthropic.claude-code')`;
const simpanan = new Map<string, { masa: number; sesi: string[] | null }>();

function baca(fail: string): string[] | null {
  const db = new DatabaseSync(fail, { readOnly: true });
  try {
    const r = db.prepare(TANYA).get() as { sisi: string | null; jenis: string | null; tab: string } | undefined;
    return !r || (r.jenis !== 'array' && !r.sisi) ? null : [...(JSON.parse(r.tab) as (string | null)[]), r.sisi].filter((x) => x !== null);
  } finally { db.close(); }
}

/** `akar` ialah folder workspaceStorage. Null: rekod tiada, rosak atau bentuknya dah berubah, jadi pemanggil tak boleh membuat keputusan daripadanya. */
export function tabClaude(akar: string): Set<string> | null {
  try {
    const fail = readdirSync(akar).flatMap((d) => { const f = join(akar, d, 'state.vscdb'), s = statSync(f, { throwIfNoEntry: false }); return s ? [{ f, masa: s.mtimeMs }] : []; })
      .sort((a, b) => b.masa - a.masa).slice(0, HAD_FAIL);
    for (const { f, masa } of fail) if (simpanan.get(f)?.masa !== masa) simpanan.set(f, { masa, sesi: baca(f) });
    const ada = fail.flatMap(({ f }) => simpanan.get(f)!.sesi ?? []), kenal = fail.some(({ f }) => simpanan.get(f)!.sesi);
    return kenal ? new Set(ada) : null;
  } catch { return null; }
}
