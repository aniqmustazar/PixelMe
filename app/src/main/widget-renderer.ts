// Tetingkap tersembunyi yang melukis gambar widget pada skala iPhone (3), tak kira skala skrin laptop. Dibuang bila tak dipakai.
import { BrowserWindow } from 'electron';
import TEL from '../../data/phone.json';
import type { KotakWidget, MesejWidget, SaizWidget } from '../phone/messages.ts';
import type { DataWidget } from '../phone/widget.ts';

const REHAT = 60_000;
type Hasil = Pick<MesejWidget, 'png' | 'putus' | 'kotak'>;
export class LukisWidget {
  private w: BrowserWindow | null = null; private jam: NodeJS.Timeout | undefined; private giliran: Promise<unknown> = Promise.resolve();
  lukis(k: SaizWidget, d: DataWidget): Promise<Hasil> { const h = this.giliran.then(() => this.satu(k, d)); this.giliran = h.catch(() => this.tutup()); return h; }
  tutup(): void { clearTimeout(this.jam); if (this.w && !this.w.isDestroyed()) this.w.destroy(); this.w = null; }

  private async satu(k: SaizWidget, d: DataWidget): Promise<Hasil> {
    clearTimeout(this.jam);
    if (!this.w || this.w.isDestroyed()) {
      this.w = new BrowserWindow({ show: false, width: 400, height: 400, skipTaskbar: true, focusable: false, webPreferences: { offscreen: true, backgroundThrottling: false, contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
      await this.w.loadURL('pixelme://app/widget.html'); this.w.webContents.debugger.attach();
    }
    const c = this.w.webContents, cdp = c.debugger, [width, height] = TEL.widget[k] as [number, number];
    await cdp.sendCommand('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: false });
    await cdp.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const satu = async (putus: boolean): Promise<[KotakWidget[], string]> => {
      const kotak = await c.executeJavaScript(`lukis(${JSON.stringify(k)},${JSON.stringify(d)},${putus})`) as KotakWidget[];
      return [kotak, (await cdp.sendCommand('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 } }) as { data: string }).data];
    };
    const [kotak, png] = await satu(false), [, putus] = await satu(true);
    this.jam = setTimeout(() => this.tutup(), REHAT); return { png, putus, kotak };
  }
}
