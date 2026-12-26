// Fail gambar yang disebut dalam jawapan AI, dibaca dari cakera laptop ini sahaja.
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, resolve } from 'node:path';
import { gambarLokal } from '../phone/messages.ts';

const HAD_FAIL = 20_000_000, JENIS: Record<string, string> = { jpg: 'jpeg', svg: 'svg+xml' };
/** Laluan rangkaian (\\pelayan\...) ditolak sebelum disentuh, sebab membukanya menghantar log masuk Windows ke pelayan itu. */
const SETEMPAT = /^[a-z]:\\[^:]*$/i;
const nyahkod = (s: string): string => { try { return decodeURIComponent(s); } catch { return s; } };
/** Folder sesi dan semua induknya: AI menulis laluan dari akar projek, tetapi mungkin sedang berada dalam subfolder. */
function induk(folder: string): string[] { const o: string[] = []; if (isAbsolute(folder)) for (let d = folder; ; d = dirname(d)) { o.push(d); if (dirname(d) === d) break; } return o; }

export async function bacaGambar(jalan: string, folder: string): Promise<string> {
  for (const s of new Set([jalan, nyahkod(jalan)])) {
    const j = s.replace(/^file:\/\/\/(?=[a-z]:)/i, '').replace(/^\/([a-z])\//i, '$1:/'); // /c/... ialah laluan Git Bash
    for (const d of isAbsolute(j) ? [''] : induk(folder)) {
      const f = resolve(d, j); if (!SETEMPAT.test(f)) continue;
      const asal = await realpath(f).catch(() => ''); if (!SETEMPAT.test(asal) || !gambarLokal(asal)) continue;
      const x = await stat(asal), jenis = extname(asal).slice(1).toLowerCase(); if (!x.isFile() || x.size > HAD_FAIL) continue;
      return `data:image/${JENIS[jenis] ?? jenis};base64,${(await readFile(asal)).toString('base64')}`;
    }
  }
  throw new Error('gambar tiada');
}
