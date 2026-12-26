// npm run hook:install [-- --helper=laluan.exe] [--jawab] [--tulis]   Tanpa --tulis, hanya tunjuk perubahan.
// --jawab: pasang bersama hook jawapan telefon. hook:remove -- --jawab membuang hook jawapan sahaja.
import { existsSync } from 'node:fs'; import { join } from 'node:path';
import { buang, failHook, milikJawab, pasang, rancang, tulis } from '../src/main/hook-files.ts';
const a = process.argv.slice(2), mod = a[0], jawab = a.includes('--jawab'), nilai = (n) => a.find((x) => x.startsWith(`--${n}=`))?.slice(n.length + 3);
const helper = nilai('helper') ?? join(process.env.LOCALAPPDATA, 'Programs', 'PixelMe', 'resources', 'helper', 'pixelme-helper.exe');
if (mod === 'pasang' && !existsSync(helper)) { console.error(`Helper tiada: ${helper}`); process.exit(1); }
for (const s of ['claude', 'codex']) {
  const f = nilai(s) ?? failHook(s);
  if (mod === 'buang' && !existsSync(f)) continue;
  const r = rancang(f, (j) => (mod === 'pasang' ? pasang(j, s, helper, jawab) : buang(j, jawab ? milikJawab : undefined)));
  console.log(`\n${f}: ${r.lama === r.baru ? 'tiada perubahan' : `${r.lama.split('\n').length} baris kepada ${r.baru.split('\n').length} baris`}`);
  if (a.includes('--tulis')) { const b = tulis(f, r); console.log(b ? `Ditulis. Sandaran: ${b}` : 'Ditulis.'); }
}
if (!a.includes('--tulis')) console.log('\nBelum ditulis. Tambah --tulis untuk menulis.');
