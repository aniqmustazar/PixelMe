// Tetingkap tersembunyi yang melukis gambar untuk telefon, tak kira skala skrin laptop. Dibuang bila tak dipakai.
import { BrowserWindow } from 'electron';
import TEL from '../../data/phone.json';
import type { KotakWidget, MesejRajah, MesejWidget, SaizWidget } from '../phone/messages.ts';
import type { DataWidget } from '../phone/widget.ts';
import { bacaGambar } from './pictures.ts';

const REHAT = 60_000, HAD_MASA = 10_000;
class Pelukis {
  private w: BrowserWindow | null = null; private jam: NodeJS.Timeout | undefined; private giliran: Promise<unknown> = Promise.resolve(); private halaman: string;
  constructor(halaman: string) { this.halaman = halaman; }
  tutup(): void { clearTimeout(this.jam); if (this.w && !this.w.isDestroyed()) this.w.destroy(); this.w = null; }

  /** Satu demi satu. Yang gagal atau tergantung ditutup bersama tetingkapnya, supaya yang seterusnya bermula bersih. */
  protected guna<T>(f: () => Promise<T>): Promise<T> {
    const h = this.giliran.then(async () => {
      let jam: NodeJS.Timeout | undefined;
      try { return await Promise.race([this.buka().then(f), new Promise<never>((_, x) => { jam = setTimeout(() => x(new Error('masa tamat')), HAD_MASA); })]); } finally { clearTimeout(jam); }
    });
    this.giliran = h.then(() => { this.jam = setTimeout(() => this.tutup(), REHAT); }, () => this.tutup()); return h;
  }
  private async buka(): Promise<void> {
    clearTimeout(this.jam); if (this.w && !this.w.isDestroyed()) return;
    this.w = new BrowserWindow({ show: false, width: 400, height: 400, skipTaskbar: true, focusable: false, webPreferences: { offscreen: true, backgroundThrottling: false, contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
    await this.w.loadURL(`pixelme://app/${this.halaman}`); this.w.webContents.debugger.attach();
  }
  protected async saiz(width: number, height: number, deviceScaleFactor: number): Promise<void> {
    const cdp = this.w!.webContents.debugger; await cdp.sendCommand('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
    await cdp.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  }
  protected js(s: string): Promise<unknown> { return this.w!.webContents.executeJavaScript(s); }
  protected async gambar(width: number, height: number): Promise<string> { return (await this.w!.webContents.debugger.sendCommand('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 } }) as { data: string }).data; }
}

type Hasil = Pick<MesejWidget, 'png' | 'putus' | 'kotak'>;
export class LukisWidget extends Pelukis {
  constructor() { super('widget.html'); }
  lukis(k: SaizWidget, d: DataWidget): Promise<Hasil> {
    return this.guna(async () => {
      const [w, h] = TEL.widget[k] as [number, number]; await this.saiz(w, h, 3); // skala iPhone
      const satu = async (putus: boolean): Promise<[KotakWidget[], string]> => [await this.js(`lukis(${JSON.stringify(k)},${JSON.stringify(d)},${putus})`) as KotakWidget[], await this.gambar(w, h)];
      const [kotak, png] = await satu(false), [, putus] = await satu(true); return { png, putus, kotak };
    });
  }
}

/** Rumah menolak mesej melebihi 1 MB, dan penyulitan menambah satu pertiga. */
const HAD_PNG = 700_000, HAD_SISI = 4096;
type Gambar = Pick<MesejRajah, 'png' | 'w' | 'h'>;
export class LukisGambar extends Pelukis {
  constructor() { super('picture.html'); }
  async lukis(jalan: string, folder: string): Promise<Gambar> { const url = await bacaGambar(jalan, folder); return this.guna(() => this.js(`lukis(${JSON.stringify(url)},${HAD_PNG})`) as Promise<Gambar>); }
}
export class LukisRajah extends Pelukis {
  constructor() { super('diagram.html'); }
  lukis(kod: string): Promise<Gambar> {
    return this.guna(async () => {
      await this.saiz(1200, 800, 2); const { w, h } = await this.js(`lukis(${JSON.stringify(kod)})`) as { w: number; h: number };
      for (let s = Math.min(3, HAD_SISI / Math.max(w, h)); s >= 0.5; s /= 1.5) { await this.saiz(w, h, s); const png = await this.gambar(w, h); if (png.length <= HAD_PNG) return { png, w, h }; }
      throw new Error('terlalu besar');
    });
  }
}
