import type { App, Jenis, Peristiwa } from '../types.ts';

/** UI Automation hanya tahu "sedang menjana" atau tidak: 4 saat pertama fikir, selepas itu kerja. */
export const FIKIR_MS = 4000;
const CODEX_MS = 5000;

export class ChatDesktop {
  private jalan = new Map<App, { pid: number; jam: NodeJS.Timeout }>();
  private codexAkhir = -Infinity;
  private hantar: (p: Peristiwa) => void;
  constructor(hantar: (p: Peristiwa) => void) { this.hantar = hantar; }

  pada(app: App, apa: 'mula' | 'siap' | 'tutup', pid: number, kini: number): void {
    if (apa === 'mula') {
      // App ChatGPT yang sama menjalankan Codex. Hook lebih tepat, jadi ia menang.
      if (this.jalan.has(app) || (app === 'chatgpt' && kini - this.codexAkhir < CODEX_MS)) return;
      this.jalan.set(app, { pid, jam: setTimeout(() => this.kirim(app, pid, 'alat', Date.now()), FIKIR_MS) });
      this.kirim(app, pid, 'prompt', kini);
    } else if (this.henti(app)) this.kirim(app, pid, apa, kini);
  }
  /** Peristiwa hook Codex dari app ChatGPT baru sampai. */
  codex(kini: number): void {
    this.codexAkhir = kini;
    const pid = this.jalan.get('chatgpt')?.pid;
    if (pid !== undefined && this.henti('chatgpt')) this.kirim('chatgpt', pid, 'tutup', kini);
  }
  /** Sensor terhenti: jangan biar status lama tersangkut. */
  putus(kini: number): void { for (const [app, { pid }] of [...this.jalan]) this.pada(app, 'tutup', pid, kini); }

  private henti(app: App): boolean { clearTimeout(this.jalan.get(app)?.jam); return this.jalan.delete(app); }
  private kirim(app: App, pid: number, jenis: Jenis, masa: number): void { this.hantar({ v: 1, app, permukaan: 'desktop', sesi: 'desktop', jenis, pid, masa }); }
}
