// Sambungan keluar dari laptop ke rumah. Sambung semula sendiri: 1, 2, 4 hingga 15 saat.
const DENYUT = 30_000, HAD_PONG = 10_000;
export interface OpsyenJambatan { alamat: string; rahsia: string; pada: (m: Record<string, unknown>) => void; tukar: (ada: boolean) => void }

export class Jambatan {
  ada = false;
  private ws: WebSocket | null = null; private cuba = 0; private jam: NodeJS.Timeout | undefined; private denyut: NodeJS.Timeout | undefined; private pong: NodeJS.Timeout | undefined; private hidup = false;
  private o: OpsyenJambatan;
  constructor(o: OpsyenJambatan) { this.o = o; }

  mula(): void { if (this.hidup) return; this.hidup = true; this.cuba = 0; this.sambung(); }
  /** Mesej yang dah dihantar sempat keluar dahulu, kemudian soket ditutup. */
  henti(): void { this.hidup = false; clearTimeout(this.jam); const w = this.ws; this.lepas(); w?.close(1000); }
  /** Selepas laptop bangun dari tidur: soket lama biasanya dah mati tanpa diberitahu. */
  segera(): void { if (!this.hidup) return; clearTimeout(this.jam); const w = this.ws; this.lepas(); w?.close(); this.cuba = 0; this.sambung(); }
  hantar(m: object): boolean { if (!this.ada || this.ws?.readyState !== 1) return false; this.ws.send(JSON.stringify(m)); return true; }

  private lepas(): void { clearInterval(this.denyut); clearTimeout(this.pong); this.ws = null; if (this.ada) { this.ada = false; this.o.tukar(false); } }
  private sambung(): void {
    const w = this.ws = new WebSocket(`${this.o.alamat.replace(/^http/, 'ws')}/api/ws`, ['pixelme', `laptop.${this.o.rahsia}`]);
    this.pong = setTimeout(() => this.segera(), HAD_PONG); // rangkaian baru bangun boleh menggantung sambungan lebih 20 saat
    w.onopen = () => {
      clearTimeout(this.pong);
      if (this.ws !== w) return w.close();
      this.ada = true; this.o.tukar(true);
      this.denyut = setInterval(() => { w.send('ping'); clearTimeout(this.pong); this.pong = setTimeout(() => this.segera(), HAD_PONG); }, DENYUT);
    };
    w.onmessage = (e) => {
      if (this.ws !== w || typeof e.data !== 'string') return;
      this.cuba = 0; // hanya selepas rumah benar-benar menjawab
      if (e.data === 'pong') return clearTimeout(this.pong);
      try { const j: unknown = JSON.parse(e.data); if (j && typeof j === 'object') this.o.pada(j as Record<string, unknown>); } catch { /* bukan JSON: abaikan */ }
    };
    w.onerror = () => undefined; // `close` sentiasa menyusul
    w.onclose = () => { if (this.ws !== w) return; this.lepas(); if (this.hidup) this.jam = setTimeout(() => this.sambung(), Math.min(15_000, 1000 * 2 ** this.cuba++)); };
  }
}
