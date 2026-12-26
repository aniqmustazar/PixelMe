// Permintaan hook jawapan yang sedang ditahan. Tiada satu pun jalan di sini yang menghasilkan jawapan tanpa user sendiri menekan: mesej `jawab` daripada telefon, atau butang dalam bubble dan panel Sesi Aktif.
import type { BarisSesi, Peristiwa, Permukaan } from '../types.ts';
import { PERMUKAAN } from '../types.ts';
import type { Otak } from '../brain/brain.ts';
import { ALAT, NAMA_APP, tempat, tutupRahsia } from '../brain/text.ts';
import { HAD_ARAHAN, type JenisKad, type MesejJawab, type Sebab, type Soalan } from '../phone/messages.ts';
import { idBaru } from '../phone/crypto.ts';
import { T, type Teks } from '../language.ts';

type Json = Record<string, unknown>;
export interface Permintaan {
  app: 'claude-code' | 'codex'; permukaan: Permukaan; sesi: string; projek: string; peristiwa: 'PermissionRequest' | 'PreToolUse' | 'Stop';
  alat: string; kunci: string; input: Json; teks: string; masa: number; pid: number; /** Folder kerja semasa Stop. */ folder: string;
}
/** 200: cetak ke stdout, exit 0. 202: cetak ke stderr, exit 2 (asyncRewake). 204: exit 0 tanpa output. */
export interface Keluaran { kod: 200 | 202 | 204; badan: string }
export const LEPAS: Keluaran = { kod: 204, badan: '' };
export const HAD_TUNGGU = 43_200_000 - 60_000;
/** Dialog laptop terbuka serentak dengan hook, jadi tak perlu dilepaskan bila user ada. Terbukti untuk kebenaran Claude di terminal (2026-12-25) dan VS Code (2026-12-27). Codex menunggu hook. App Claude, soalan dan plan belum diuji, jadi dilepaskan. */
const serentak = (p: Permintaan) => p.app === 'claude-code' && (p.peristiwa === 'Stop' || ((p.permukaan === 'terminal' || p.permukaan === 'vscode') && jenisKad(p) === 'kebenaran'));

const objek = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v);
const teks = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
export function semakPermintaan(j: unknown, kini: number): Permintaan | null {
  if (!objek(j) || j['v'] !== 1 || !teks(j['sesi'], 200) || !objek(j['input'])) return null;
  const app = j['app'], peristiwa = j['peristiwa'], permukaan = j['permukaan'], masa = j['masa'], pid = j['pid'];
  if ((app !== 'claude-code' && app !== 'codex') || (peristiwa !== 'PermissionRequest' && peristiwa !== 'PreToolUse' && peristiwa !== 'Stop')) return null;
  return {
    app, peristiwa, permukaan: PERMUKAAN.find((p) => p === permukaan) ?? 'terminal', sesi: teks(j['sesi'], 200), projek: teks(j['projek'], 100), alat: teks(j['alat'], 200), kunci: teks(j['kunci'], 200),
    input: j['input'], teks: teks(j['teks'], 4000), masa: Number.isFinite(masa) ? Math.min(masa as number, kini) : kini, pid: Number.isInteger(pid) ? pid as number : 0, folder: teks(j['folder'], 1000),
  };
}

const TANYA = new Set(['AskUserQuestion', 'request_user_input']);
export function jenisKad(p: Permintaan): JenisKad | null {
  if (p.peristiwa === 'Stop') return 'siap';
  if (TANYA.has(p.alat)) return soalan(p).length ? 'jawapan' : null;
  if (p.peristiwa !== 'PermissionRequest') return null;
  return p.alat === 'ExitPlanMode' ? 'plan' : 'kebenaran';
}
export function soalan(p: Permintaan): Soalan[] {
  const q = p.input['questions'];
  if (!Array.isArray(q) || q.length > 20 || !q.every((x) => objek(x) && typeof x['question'] === 'string')) return [];
  return (q as Json[]).map((x) => ({
    teks: teks(x['question'], 600), banyak: x['multiSelect'] === true,
    pilihan: (Array.isArray(x['options']) ? x['options'] : []).filter(objek).slice(0, 20).map((o) => ({ label: teks(o['label'], 200), huraian: teks(o['description'], 300) })),
  }));
}
/** Apa yang user akan luluskan, sepenuhnya. `penuh` palsu kalau ada yang dipotong atau ditutup, dan Allow tak boleh ditawarkan. */
export function butiran(p: Permintaan): { isi: string; arahan: string; penuh: boolean } {
  const app = NAMA_APP[p.app], i = p.input, gabung = (v: unknown): string => (typeof v === 'string' ? v : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join(' ') : JSON.stringify(v, null, 1) ?? '');
  if (p.alat === 'ExitPlanMode') { const s = gabung(i['plan']); return siap(T('Plan dah siap. Semak dan luluskan.'), s, !!s); }
  const [kata, medan] = ALAT.arahan.test(p.alat) ? [T('jalankan arahan'), ['command', 'cmd']] : ALAT.fail.test(p.alat) ? [T('ubah fail'), ['file_path', 'notebook_path', 'path', 'command', 'input']] : ALAT.laman.test(p.alat) ? [T('buka laman'), ['url']] : [T('guna alat {nama}', { nama: p.alat.split('__').at(-1)! }), []];
  const utama = medan.find((k) => i[k] !== undefined), baris = utama ? [gabung(i[utama])] : [];
  for (const [k, v] of Object.entries(i)) {
    if (k === utama || k === 'timeout' || (k === 'description' && utama)) continue;
    const s = gabung(v);
    baris.push(k === 'content' ? s : k === 'old_string' ? s.replace(/^/gm, '- ') : k === 'new_string' ? s.replace(/^/gm, '+ ') : `${k}: ${s}`);
  }
  return siap(`${T('{app} nak {buat}', { app, buat: kata as string })}:`, baris.join('\n'), true);

  function siap(isi: string, asal: string, ok: boolean) {
    // Aksara halimunan boleh menyembunyikan sebahagian arahan, jadi ia ditunjuk.
    const jelas = asal.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, (c) => `<U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}>`);
    const tertutup = tutupRahsia(jelas);
    return { isi, arahan: tertutup.slice(0, HAD_ARAHAN), penuh: ok && tertutup === jelas && jelas.length <= HAD_ARAHAN };
  }
}

/** Kebenaran yang arahan penuhnya muat dalam bubble dan panel laptop, jadi boleh dijawab di situ. Null: hanya di sesi itu. */
export function ringkas(p: Permintaan): { isi: string; arahan: string } | null {
  if (jenisKad(p) !== 'kebenaran') return null;
  const { isi, arahan, penuh } = butiran(p); return penuh && arahan && arahan.length <= 200 && arahan.split('\n').length <= 5 ? { isi, arahan } : null;
}
/** Permintaan bagi bubble ini, supaya butangnya tak pernah menjawab permintaan yang lain. `id` bubble bermula dengan sesi dan kunci. */
export const untukBubble = (tahan: [string, Permintaan][], id: string): [string, Permintaan] | undefined => tahan.find(([, p]) => id.startsWith(`${p.app}:${p.sesi}#${p.kunci}#`));
/** Baris panel Sesi Aktif. Yang memerlukan user di atas. */
export function barisSesi(terbuka: ReturnType<Otak['terbuka']>, tahan: [string, Permintaan][]): BarisSesi[] {
  const semua = terbuka.map((s): BarisSesi => {
    const p = tahan.find(([, p]) => `${p.app}:${p.sesi}` === s.sesi && ringkas(p)), k = p ? 'kebenaran' : s.k, app = NAMA_APP[s.app];
    return { sesi: s.sesi, ikon: k === 'rehat' ? 'siap' : k, tajuk: s.tajuk || s.projek || app, keterangan: `${app} · ${tempat(s.app, s.permukaan)} · ${T(KATA[k])}`, ...(p ? { izin: { id: p[0], arahan: ringkas(p[1])!.arahan } } : {}) };
  });
  const perlu = (b: BarisSesi) => b.ikon === 'kebenaran' || b.ikon === 'jawapan'; return [...semua.filter(perlu), ...semua.filter((b) => !perlu(b))];
}
const KATA: Record<ReturnType<Otak['terbuka']>[number]['k'], Teks> = { kebenaran: 'tunggu kebenaran', jawapan: 'tunggu jawapan', kerja: 'sedang buat', fikir: 'sedang fikir', rehat: 'rehat' };
/** Beritahu otak bahawa permintaan itu baru dijawab melalui PixelMe. */
export const dahDijawab = (p: Permintaan): Peristiwa => ({ v: 1, app: p.app, permukaan: p.permukaan, sesi: p.sesi, projek: p.projek, jenis: p.peristiwa === 'Stop' ? 'prompt' : 'dijawab', kunci: p.kunci, masa: Date.now() });

const j = (o: object): Keluaran => ({ kod: 200, badan: JSON.stringify(o) });
const DARI = 'User tulis dari telefon: ';
/** JSON untuk hook. Null kalau jawapan itu tak padan dengan permintaan. */
export function bentuk(p: Permintaan, m: Pick<MesejJawab, 'buat' | 'teks' | 'pilih'>): Keluaran | null {
  const jenis = jenisKad(p), putus = (decision: object) => j({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } });
  if (jenis === 'siap') return m.buat !== 'teks' ? null : p.app === 'codex' ? j({ decision: 'block', reason: m.teks }) : { kod: 202, badan: DARI + m.teks };
  if (jenis === 'jawapan') {
    const q = soalan(p), pilih = m.buat === 'teks' && q.length === 1 ? [m.teks] : m.buat === 'pilih' ? m.pilih : [];
    const isi = q.map((s, i) => { const a = pilih[i]; return typeof a === 'string' ? a : (s.banyak ? a ?? [] : (a ?? []).slice(0, 1)).map((n) => s.pilihan[n]?.label).filter(Boolean).join(', '); });
    if (pilih.length !== q.length || isi.some((x) => !x)) return null;
    // Kunci `answers` mesti sama tepat dengan soalan asal, bukan yang dipotong untuk paparan.
    const asal = (p.input['questions'] as Json[]).map((x) => x['question'] as string), jawapan = Object.fromEntries(asal.map((s, i) => [s, isi[i]!]));
    if (p.app === 'codex') return j({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `User dah jawab dari telefon. ${asal.map((s, i) => `${s} ${isi[i]}`).join(' | ')}. Teruskan dengan jawapan itu.` } });
    return putus({ behavior: 'allow', updatedInput: { ...p.input, answers: jawapan } });
  }
  if (jenis !== 'kebenaran' && jenis !== 'plan') return null;
  if (m.buat === 'allow') return !butiran(p).penuh ? null : putus(jenis === 'plan' ? { behavior: 'allow', updatedInput: p.input } : { behavior: 'allow' });
  if (m.buat === 'tak') return putus({ behavior: 'deny', message: 'User tak benarkan (dari PixelMe).' });
  return m.buat === 'teks' ? putus({ behavior: 'deny', message: DARI + m.teks }) : null;
}

interface Ditahan { p: Permintaan; jawab: (k: Keluaran) => void }
export interface OpsyenTunggu {
  /** Telefon boleh menjawab. */ telefon: () => boolean; /** Butangnya ada pada laptop. */ laptop: (p: Permintaan) => boolean; /** Tetingkap sesi itu sedang di depan, jadi user akan menjawab di situ. */ diDepan: (p: Permintaan) => boolean;
  hidup: (pid: number) => boolean; /** Saat sejak input terakhir, dibundar ke bawah. */ diam: () => number; berubah: () => void; abaiHadir?: boolean;
}
export class Tunggu {
  private semuaTahan = new Map<string, Ditahan>();
  private o: OpsyenTunggu;
  constructor(o: OpsyenTunggu) { this.o = o; }

  private boleh(p: Permintaan): boolean { return this.o.telefon() || this.o.laptop(p); }
  /** Pulangkan id kalau ditahan. Kalau tidak, `jawab` dah dipanggil dengan 204. */
  tambah(p: Permintaan, jawab: (k: Keluaran) => void): string | null {
    if (!jenisKad(p) || !this.boleh(p)) { jawab(LEPAS); return null; }
    if (p.peristiwa === 'Stop') this.lepaskan((x) => x.peristiwa === 'Stop' && x.sesi === p.sesi && x.app === p.app);
    const id = idBaru(); this.semuaTahan.set(id, { p, jawab }); this.o.berubah(); return id;
  }
  /** Helper dibunuh atau putus: jawapan tak boleh sampai lagi. */
  buang(id: string): void { if (this.semuaTahan.delete(id)) this.o.berubah(); }
  get ada(): boolean { return this.semuaTahan.size > 0; }
  semua(): [string, Permintaan][] { return [...this.semuaTahan].map(([id, x]) => [id, x.p]); }

  jawab(id: string, m: Pick<MesejJawab, 'buat' | 'teks' | 'pilih'>): { sebab: Sebab; p?: Permintaan } {
    const x = this.semuaTahan.get(id);
    if (!x) return { sebab: 'dah_dijawab' };
    const k = bentuk(x.p, m);
    if (!k) return { sebab: 'salah' };
    this.semuaTahan.delete(id); x.jawab(k); this.o.berubah(); return { sebab: 'dihantar', p: x.p };
  }

  /** Sesi bergerak di laptop, jadi permintaan itu dah dijawab atau tak relevan. */
  bergerak(e: Peristiwa): void {
    this.lepaskan((p) => p.app === e.app && p.sesi === e.sesi && e.masa >= p.masa && (e.jenis === 'prompt' || e.jenis === 'tutup'
      || (p.peristiwa !== 'Stop' && (e.jenis === 'siap' || e.jenis === 'ralat' || e.jenis === 'batal' || ((e.jenis === 'alat_siap' || e.jenis === 'dijawab') && e.kunci === p.kunci)))));
  }
  /** Panggil setiap 500 ms selagi ada yang ditahan. */
  semak(kini: number): void {
    if (!this.semuaTahan.size) return;
    const inputPasti = kini - (this.o.diam() + 1) * 1000; // input terakhir berlaku pada atau selepas saat ini
    this.lepaskan((p) => kini - p.masa >= HAD_TUNGGU || (p.pid > 0 && !this.o.hidup(p.pid))
      || !this.boleh(p) || (!this.o.abaiHadir && !serentak(p) && (this.o.laptop(p) ? this.o.diDepan(p) && (!this.o.telefon() || inputPasti > p.masa) : inputPasti > p.masa)));
  }
  lepaskan(pilih: (p: Permintaan) => boolean = () => true): void {
    let n = 0; for (const [id, x] of [...this.semuaTahan]) if (pilih(x.p)) { this.semuaTahan.delete(id); x.jawab(LEPAS); n++; }
    if (n) this.o.berubah();
  }
}
