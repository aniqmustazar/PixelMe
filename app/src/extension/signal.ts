import type { App, Jenis } from '../types.ts';

export interface Lihatan { henti: boolean; kad: boolean; panjang: number; laluan: string; t: number }
/** Butang Stop pernah hilang 0.37 s di tengah kerja (Codex web), jadi "siap" ditahan sekejap. */
export const TAHAN = 1200;
const TUMBUH = 40;

/** Tukar apa yang nampak pada halaman kepada peristiwa. Tulen: tiada DOM, tiada jam sendiri. */
export class Isyarat {
  aktif = false;
  private mula = 0; private kerja = false; private kad = false; private asas = Infinity; private hilang: number | null = null; private laluan = ''; private dihenti = -Infinity;

  /** User tekan Stop atau Esc. */
  henti(t: number): void { this.dihenti = t; }

  lihat(l: Lihatan): Jenis[] {
    const keluar: Jenis[] = [];
    if (!this.aktif) {
      if (!l.henti) return keluar;
      this.aktif = true; this.mula = l.t; this.kerja = this.kad = false; this.asas = Infinity; this.hilang = null; this.laluan = l.laluan; this.dihenti = -Infinity;
      keluar.push('prompt');
    }
    if (l.kad !== this.kad) { this.kad = l.kad; keluar.push(l.kad ? 'perlu_allow' : 'dijawab'); if (!l.kad) this.kerja = true; }
    if (l.henti || l.kad) {
      this.hilang = null; this.laluan = l.laluan;
      // Saat pertama diabaikan: prompt user sendiri baru masuk ke halaman.
      if (!this.kerja && l.t - this.mula >= 1000) {
        this.asas = Math.min(this.asas, l.panjang);
        if (l.panjang - this.asas >= TUMBUH) { this.kerja = true; keluar.push('alat'); }
      }
      return keluar;
    }
    this.hilang ??= l.t;
    if (l.t - this.hilang < TAHAN) return keluar;
    this.aktif = false;
    // Pindah ke perbualan lain semasa AI menjana bukan "siap".
    const pindah = idPerbualan(this.laluan) !== '' && idPerbualan(l.laluan) !== idPerbualan(this.laluan);
    keluar.push(pindah || this.hilang - this.dihenti < 3000 ? 'batal' : 'siap');
    return keluar;
  }
}

export const idPerbualan = (laluan: string): string => laluan.split('/').find((b) => b.length >= 16) ?? '';

export function kenalApp(hos: string, laluan: string, mod: string): App {
  if (hos === 'claude.ai') return /^\/code(\/|$)/.test(laluan) ? 'claude-code' : 'claude-chat';
  return mod ? (/codex/i.test(mod) ? 'codex' : 'chatgpt') : /^\/(codex|local)(\/|$)/.test(laluan) ? 'codex' : 'chatgpt';
}

export function tajukHalaman(t: string): string {
  const s = t.replace(/\s*[-–|]\s*(Claude|Claude Code|ChatGPT|Codex)$/, '').trim();
  return /^(Claude|Claude Code|ChatGPT|Codex|New (session|chat))?$/i.test(s) ? '' : s.slice(0, 60);
}
