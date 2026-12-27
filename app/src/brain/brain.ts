import type { App, BarisSenarai, IsiBubble, JenisBubble, Keadaan, Notifikasi, PaparBubble, Peristiwa, Permukaan, Senarai } from '../types.ts';
import { T } from '../language.ts';
import { isiBubble, masa as teksMasa, NAMA_APP, potong, tutupRahsia } from './text.ts';

/** `umum`: dah diberitahu dengan bunyi atau notifikasi Windows. */
interface Perlu { jenis: 'kebenaran' | 'jawapan'; teks: string; masa: number; mini: boolean; umum?: true }
interface Notis { jenis: JenisBubble; /** Dibina semasa dipapar, sebab bahasa boleh bertukar. */ isi: () => IsiBubble; app: App; masa: number; tempoh: number | null; mini: boolean; tampil: number | null; umum?: true }
interface Sesi {
  id: string; pautan: string; app: App; permukaan: Permukaan; projek: string; tajuk: string;
  aktif: 'FIKIR' | 'KERJA' | null; mula: number | null; akhir: number; akhirPeristiwa: number; pid: number;
  perlu: Map<string, Perlu>; selesai: Map<string, number>; tugas: Map<string, { tajuk: string; masa: number }>; latar: string[]; notis: Notis | null; ditutup: boolean;
  /** Dah ada prompt. VS Code menghidupkan sesi kosong sendiri, dan itu bukan sesi yang user buka. */ guna: boolean; tab: boolean; /** Codex yang lama senyap. */ sepi: boolean;
}
export interface Rekod { sesi: string; app: App; permukaan: Permukaan; projek: string; tajuk: string; pautan: string; jenis: JenisBubble | 'kerja' | 'fikir'; kunci: string; masa: number; tempoh: number | null; isi: string }
const SANDARAN = 'Notification';
const SUSUNAN: Record<JenisBubble, number> = { kebenaran: 0, jawapan: 0, ralat: 1, siap: 2 };
export const TEMPOH_PENUH = 20_000;
export const TANPA_PID = 30 * 60_000;

/** Mesin keadaan tulen: tiada Electron, tiada jam sendiri. */
export class Otak {
  private sesi = new Map<string, Sesi>();
  private notif: () => Notifikasi;
  /** Tab atau tetingkap sesi itu masih ada di laptop. Diisi oleh main, sebab otak tak menyentuh Windows. */
  masihBuka: (s: { kod: string; app: App; permukaan: Permukaan; tab: boolean }) => boolean = () => true;
  constructor(notif: () => Notifikasi) { this.notif = notif; }

  terima(p: Peristiwa, kini: number): void {
    const id = `${p.app}:${p.sesi}`;
    let s = this.sesi.get(id);
    if (p.jenis === 'tutup') { if (s) this.tutup(s); return; }
    if (s?.ditutup) s = undefined; // sesi yang sama disambung semula
    if (!s) this.sesi.set(id, s = { id, pautan: '', app: p.app, permukaan: p.permukaan, projek: '', tajuk: '', aktif: null, mula: null, akhir: 0, akhirPeristiwa: kini, pid: 0, perlu: new Map(), selesai: new Map(), tugas: new Map(), latar: [], notis: null, ditutup: false, guna: false, tab: false, sepi: false });
    // Tekaan "terminal" hanya bermaksud tiada app AI di depan pada saat itu, jadi ia tak menggantikan tempat yang dah diketahui.
    s.akhirPeristiwa = kini; if (!p.teka || (p.jenis === 'prompt' && p.permukaan !== 'terminal')) s.permukaan = p.permukaan;
    if (p.pid) { s.pid = p.pid; s.tab = !!p.tab; }
    if (p.jenis !== 'buka' || p.sambung) s.guna = true;
    s.sepi = false;
    if (p.pautan) s.pautan = p.pautan;
    if (p.projek) s.projek = potong(p.projek, 40);
    if (p.tajuk && !p.jenis.startsWith('tugas')) s.tajuk = potong(tutupRahsia(p.tajuk), 60);
    const k = p.kunci ?? '';
    // Hook async boleh sampai tak ikut giliran: peristiwa yang lebih lama daripada penamat diabaikan.
    if (p.masa < s.akhir && !p.jenis.startsWith('tugas')) return;

    switch (p.jenis) {
      case 'prompt':
        s.akhir = p.masa; s.aktif = 'FIKIR'; s.mula = p.masa; s.perlu.clear(); s.selesai.clear(); s.notis = null; break;
      case 'alat': case 'alat_siap': case 'dijawab':
        if (p.jenis !== 'alat') { s.perlu.delete(k); s.perlu.delete(SANDARAN); s.selesai.set(k, p.masa); }
        if (p.agen && !s.aktif) break;
        s.aktif = 'KERJA'; s.mula ??= p.masa; s.notis = null; break;
      case 'perlu_allow': case 'perlu_jawapan': {
        if ((s.selesai.get(k) ?? -1) >= p.masa || (k === SANDARAN && s.perlu.size)) break;
        s.perlu.delete(SANDARAN);
        if (!s.perlu.has(k)) s.perlu.set(k, { jenis: p.jenis === 'perlu_allow' ? 'kebenaran' : 'jawapan', teks: p.teks ?? '', masa: p.masa, mini: false });
        s.mula ??= p.masa; s.notis = null;
        if (!p.agen || s.aktif) s.aktif = 'KERJA';
        break;
      }
      case 'tugas_cipta': s.tugas.set(k, { tajuk: potong(tutupRahsia(p.tajuk ?? p.teks ?? ''), 60), masa: p.masa }); break;
      case 'tugas_siap': s.tugas.delete(k); break;
      case 'siap': case 'ralat': case 'batal': {
        const jenis = p.jenis;
        if (jenis !== 'batal') {
          const n = this.notif(), asal = { app: s.app, permukaan: s.permukaan, projek: s.projek, tajuk: s.tajuk }, tempoh = s.mula === null ? null : p.masa - s.mula;
          s.notis = n.semua && n[jenis] && this.appOn(s.app, n)
            ? { jenis, isi: () => isiBubble(`${id}#${p.masa}`, jenis, asal, p.teks ?? '', k, tempoh), app: s.app, masa: p.masa, tempoh, mini: false, tampil: null } : null;
          s.latar = (p.latar ?? []).map((t) => potong(tutupRahsia(t), 60));
        }
        s.akhir = p.masa; s.aktif = null; s.mula = null; s.perlu.clear(); break;
      }
    }
  }

  /** Sesi tamat. Bubble yang belum dibaca tetap habiskan 20 saatnya, selebihnya dibuang. */
  private tutup(s: Sesi): void {
    if (!s.notis || s.notis.mini) { this.sesi.delete(s.id); return; }
    s.ditutup = true; s.aktif = null; s.perlu.clear(); s.tugas.clear(); s.latar = [];
  }

  private appOn(app: App, n: Notifikasi): boolean { return app === 'vscode' || n[app]; }

  keadaan(): Keadaan {
    const semua = [...this.sesi.values()];
    if (semua.some((s) => s.perlu.size)) return 'PERLU';
    if (semua.some((s) => s.aktif === 'KERJA')) return 'KERJA';
    return semua.some((s) => s.aktif === 'FIKIR') ? 'FIKIR' : 'RELAKS';
  }

  /** Semua yang boleh jadi bubble, ikut suis notifikasi. */
  private notisHidup(): { sesi: string; isi: IsiBubble; rekod: Perlu | Notis; masa: number }[] {
    const n = this.notif();
    return !n.semua ? [] : [...this.sesi.values()].filter((s) => this.appOn(s.app, n)).flatMap((s) => [
      ...[...s.perlu].map(([k, r]) => ({ sesi: s.id, isi: isiBubble(`${s.id}#${k}#${r.masa}`, r.jenis, s, r.teks, k, null), rekod: r as Perlu | Notis, masa: r.masa })),
      ...(s.notis ? [{ sesi: s.id, isi: s.notis.isi(), rekod: s.notis as Perlu | Notis, masa: s.notis.masa }] : []),
    ]).filter((b) => n[b.isi.jenis]);
  }
  /** Yang belum diberitahu. Setiap satu hanya sekali. */
  baru(): (IsiBubble & { sesi: string })[] {
    const b = this.notisHidup().filter((x) => !x.rekod.umum);
    for (const s of this.sesi.values()) for (const r of [...s.perlu.values(), s.notis]) if (r) r.umum = true; // yang suisnya OFF pun, supaya tak berbunyi lewat
    return b.map((x) => ({ ...x.isi, sesi: x.sesi }));
  }

  private depan(): { isi: IsiBubble; rekod: Perlu | Notis; susun: number; masa: number } | undefined {
    const semua = this.notisHidup().map((b) => ({ ...b, susun: SUSUNAN[b.isi.jenis] }));
    // Yang dah dikecilkan beri laluan kepada yang belum dibaca.
    return semua.sort((a, b) => Number(a.rekod.mini) - Number(b.rekod.mini) || a.susun - b.susun || b.masa - a.masa)[0];
  }

  bubble(kini: number): PaparBubble | null {
    for (;;) {
      const d = this.depan();
      if (!d) return null;
      if ('tampil' in d.rekod && !d.rekod.mini) {
        d.rekod.tampil ??= kini;
        if (kini - d.rekod.tampil >= TEMPOH_PENUH) { d.rekod.mini = true; this.buangTertutup(); continue; }
      }
      return { ...d.isi, mini: d.rekod.mini };
    }
  }

  private buangTertutup(): void { for (const s of this.sesi.values()) if (s.ditutup && (!s.notis || s.notis.mini)) this.sesi.delete(s.id); }

  klikBubble(id: string): void {
    const d = this.depan();
    if (!d || d.isi.id !== id) return;
    if (d.rekod.mini) { d.rekod.mini = false; if ('tampil' in d.rekod) d.rekod.tampil = null; }
    else if ('tampil' in d.rekod) { for (const s of this.sesi.values()) if (s.notis === d.rekod) s.notis = null; this.buangTertutup(); }
    else d.rekod.mini = true;
  }

  senarai(kini: number): Senarai {
    const semua: (BarisSenarai & { perlu: boolean; masa: number })[] = [];
    for (const s of this.sesi.values()) {
      const app = NAMA_APP[s.app], tajuk = s.tajuk || s.projek || app;
      const p = [...s.perlu.values()].at(-1);
      if (p) semua.push({ ikon: p.jenis, tajuk, keterangan: `${app} · ${p.jenis === 'kebenaran' ? T('tunggu kebenaran') : T('tunggu jawapan')}`, perlu: true, masa: p.masa });
      else if (s.aktif) semua.push({ ikon: s.aktif === 'FIKIR' ? 'fikir' : 'kerja', tajuk, keterangan: s.aktif === 'FIKIR' ? `${app} · ${T('sedang fikir')}` : `${app} · ${T('sedang buat')} · ${teksMasa(kini - (s.mula ?? kini))}`, perlu: false, masa: s.mula ?? 0 });
      for (const t of s.tugas.values()) semua.push({ ikon: 'kerja', tajuk: t.tajuk || T('Tugas'), keterangan: `${app} · ${T('belum siap')}`, perlu: false, masa: t.masa });
      for (const l of s.latar) semua.push({ ikon: 'kerja', tajuk: l || tajuk, keterangan: `${app} · ${T('kerja latar')}`, perlu: false, masa: s.akhir });
    }
    semua.sort((a, b) => Number(b.perlu) - Number(a.perlu) || b.masa - a.masa);
    return { jumlah: semua.length, baris: semua.slice(0, 6).map(({ ikon, tajuk, keterangan }) => ({ ikon, tajuk, keterangan })) };
  }

  adaSesi(): boolean { return [...this.sesi.values()].some((s) => !s.ditutup); }

  /** Sesi yang user buka dan masih ada di laptop. `semua`: termasuk yang tersorok tetapi prosesnya masih hidup. Yang terakhir menerima prompt atau siap di atas, supaya susunan tak melompat semasa AI bekerja. */
  terbuka(semua = false): { sesi: string; app: App; permukaan: Permukaan; projek: string; tajuk: string; pid: number; tab: boolean; k: 'fikir' | 'kerja' | 'kebenaran' | 'jawapan' | 'rehat' }[] {
    return [...this.sesi.values()].filter((s) => !s.ditutup && (semua || (s.guna && !s.sepi && this.masihBuka({ kod: s.id.slice(s.app.length + 1), app: s.app, permukaan: s.permukaan, tab: s.tab })))).sort((a, b) => b.akhir - a.akhir)
      .map((s) => ({ sesi: s.id, app: s.app, permukaan: s.permukaan, projek: s.projek, tajuk: s.tajuk, pid: s.pid, tab: s.tab, k: [...s.perlu.values()].at(-1)?.jenis ?? (s.aktif === 'FIKIR' ? 'fikir' : s.aktif ? 'kerja' : 'rehat') }));
  }

  /** Untuk telefon: semua perkara yang boleh jadi kad, tak kira suis notifikasi atau bubble mana yang sedang dipapar. */
  rekod(kini: number): Rekod[] {
    return [...this.sesi.values()].flatMap((s) => {
      const asas = { sesi: s.id, app: s.app, permukaan: s.permukaan, projek: s.projek, tajuk: s.tajuk, pautan: s.pautan, tempoh: null };
      const perlu = [...s.perlu].map(([kunci, r]): Rekod => ({ ...asas, jenis: r.jenis, kunci, masa: r.masa, isi: isiBubble('', r.jenis, s, r.teks, kunci, null).isi }));
      const notis: Rekod[] = s.notis ? [{ ...asas, jenis: s.notis.jenis, kunci: '', masa: s.notis.masa, tempoh: s.notis.tempoh, isi: s.notis.isi().isi }] : [];
      const kerja: Rekod[] = s.aktif && !perlu.length ? [{ ...asas, jenis: s.aktif === 'FIKIR' ? 'fikir' : 'kerja', kunci: '', masa: s.mula ?? kini, isi: s.tajuk || s.projek || NAMA_APP[s.app] }] : [];
      return [...perlu, ...notis, ...kerja];
    });
  }

  /** Buang sesi yang prosesnya dah mati, atau yang tiada PID dan senyap 30 minit. Codex di luar terminal kongsi satu proses yang hidup selepas perbualan ditutup, jadi ia hanya disorok sampai ada peristiwa baru. */
  sapu(kini: number, hidup: (pid: number) => boolean): void {
    for (const s of this.sesi.values()) if (s.pid ? !hidup(s.pid) : kini - s.akhirPeristiwa > TANPA_PID) this.tutup(s);
      else s.sepi = s.app === 'codex' && s.permukaan !== 'terminal' && !s.aktif && !s.perlu.size && kini - s.akhirPeristiwa > TANPA_PID;
  }

  /** Notis lama tak relevan lagi bila avatar muncul semula. */
  buangNotis(): void { for (const s of this.sesi.values()) s.notis = null; }
}
