// Sambungan telefon ke rumah, dan rahsia yang disimpan dalam app di Home Screen.
import { semakKeTelefon, type KeLaptop, type KeTelefon } from '../phone/messages.ts';
import { buka, kunci, rahsiaSah, token, tutup } from '../phone/crypto.ts';

const NAMA = 'pixelme', SENYAP = 35_000;
type TanpaKepala<T> = T extends unknown ? Omit<T, 'v' | 'masa'> : never;
interface Simpanan { rahsia: string; /** Pautan ikon semasa rahsia ini disimpan. Pautan lain bermakna QR baru. */ hash: string }
function baca(): Simpanan | null { try { const j = JSON.parse(localStorage.getItem(NAMA) ?? 'null') as Simpanan | null; return j && rahsiaSah(j.rahsia) ? j : null; } catch { return null; } }

export class Sambungan {
  rahsia: string | null = null; ada = false; sejak = 0; /** Kod ditolak oleh rumah. */ tamat = false;
  private ws: WebSocket | null = null; private cuba = 0; private jam = 0; private akhir = 0; private masa = 0; private tetap: boolean; private hash: string;
  private o: { pada: (m: KeTelefon) => void; tukar: () => void; hai: () => void };
  /** `tetap`: rahsia kekal diberi terus oleh skrip widget, jadi jangan simpan. */
  constructor(hash: string, tetap: boolean, o: Sambungan['o']) {
    this.o = o; this.tetap = tetap; this.hash = hash; const s = tetap ? null : baca();
    this.rahsia = s && (s.hash === hash || !rahsiaSah(hash)) ? s.rahsia : rahsiaSah(hash) ? hash : null;
    setInterval(() => { if (!document.hidden && this.ws && Date.now() - this.akhir > SENYAP) this.mula(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (this.ws?.readyState !== 1 || Date.now() - this.akhir > 12_000)) this.mula(); });
  }
  /** QR yang belum ditukar dengan rahsia kekal. */
  get baru(): boolean { return !this.tetap && !!this.rahsia && baca()?.rahsia !== this.rahsia; }
  guna(kod: string): boolean { const k = kod.trim().split('#').at(-1) ?? ''; if (!rahsiaSah(k)) return false; this.rahsia = k; this.tamat = false; this.mula(); return true; }

  mula(): void {
    clearTimeout(this.jam); const lama = this.ws; this.ws = null; lama?.close(); this.masa = 0; this.akhir = Date.now();
    const r = this.rahsia; if (!r) return this.putus();
    const w = this.ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/ws`, ['pixelme', `telefon.${token(r)}`]), k = kunci(r, 'ke-telefon');
    let kenal = false; // laptop dah diberi salam pada sambungan ini
    w.onmessage = (e) => {
      if (this.ws !== w || typeof e.data !== 'string') return;
      this.akhir = Date.now(); this.cuba = 0; let j: Record<string, unknown>; try { j = JSON.parse(e.data) as Record<string, unknown>; } catch { return; }
      if (j['t'] === 'laptop') { this.ada = j['ada'] === true; if (typeof j['sejak'] === 'number') this.sejak = j['sejak']; if (this.ada && !kenal) this.o.hai(); kenal = this.ada; return this.o.tukar(); }
      const m = j['t'] === 'sulit' ? semakKeTelefon(buka(j['d'], k)) : null; if (!m || m.masa < this.masa) return;
      this.masa = m.masa;
      if (m.t !== 'rahsia') return this.o.pada(m);
      if (!this.baru || !rahsiaSah(m.rahsia)) return;
      localStorage.setItem(NAMA, JSON.stringify({ rahsia: m.rahsia, hash: this.hash } satisfies Simpanan)); this.rahsia = m.rahsia; this.mula();
    };
    w.onclose = (e) => {
      if (this.ws !== w) return; this.ws = null;
      if (e.code === 4401) { // token dah mati: telefon ini diputuskan, atau QR tamat
        const s = baca(); if (s?.rahsia === r) localStorage.removeItem(NAMA);
        this.rahsia = !this.tetap && s && s.rahsia !== r ? s.rahsia : null; this.tamat = !this.rahsia; return this.rahsia ? this.mula() : this.putus();
      }
      this.jam = window.setTimeout(() => this.mula(), Math.min(15_000, 1000 * 2 ** this.cuba++)); this.putus();
    };
  }
  private putus(): void { this.ada = false; this.o.tukar(); }
  hantar(m: TanpaKepala<KeLaptop>): boolean {
    if (!this.rahsia || this.ws?.readyState !== 1) return false;
    this.ws.send(JSON.stringify({ t: 'sulit', d: tutup({ v: 1, masa: Date.now(), ...m }, kunci(this.rahsia, 'ke-laptop')) })); return true;
  }
}
