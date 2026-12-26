import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SUIS, type Notifikasi, type Tetapan } from '../types.ts';
import { LALAI, semakBahasa } from '../language.ts';

export function bacaTetapan(dir: string): Tetapan {
  let j: Record<string, unknown> = {};
  try { j = JSON.parse(readFileSync(join(dir, 'tetapan.json'), 'utf8')) ?? {}; } catch { /* belum ada atau rosak: guna lalai */ }
  const n = (j['notifikasi'] ?? {}) as Partial<Notifikasi>, k = j['kedudukan'] as { x?: unknown; y?: unknown } | null | undefined, s = j['saiz'];
  return {
    bahasa: semakBahasa(j['bahasa']) ?? LALAI,
    saiz: s === 'K' || s === 'B' ? s : 'S',
    kedudukan: k && Number.isFinite(k.x) && Number.isFinite(k.y) ? { x: k.x as number, y: k.y as number } : null,
    munculSendiri: j['munculSendiri'] !== false,
    notifikasi: Object.fromEntries(SUIS.map((x) => [x, n[x] !== false])) as Notifikasi,
  };
}
/** Antivirus atau pengindeks boleh mengunci fail sekejap, dan Windows menolak rename semasa itu. Cuba semula 20 kali, lebih kurang setengah saat. */
export function tulisAtom(fail: string, data: unknown, namakan = renameSync): void {
  const s = `${fail}.${process.pid}.tmp`;
  writeFileSync(s, JSON.stringify(data, null, 2));
  for (let i = 0; ; i++) {
    try { return namakan(s, fail); } catch (e) {
      if (i >= 20 || !/^(EPERM|EACCES|EBUSY)$/.test((e as NodeJS.ErrnoException).code ?? '')) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
}
export function simpanTetapan(dir: string, t: Tetapan): void {
  try { mkdirSync(dir, { recursive: true }); tulisAtom(join(dir, 'tetapan.json'), t); } catch (e) { console.error('tetapan tak dapat disimpan', (e as Error).message); }
}
