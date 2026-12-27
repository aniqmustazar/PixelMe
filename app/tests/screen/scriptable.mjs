// Tiruan kecil kelas Scriptable supaya skrip widget yang sebenar (worker/public/pixelme.txt) boleh dijalankan dalam Node.
import { randomUUID } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const Fungsi = Object.getPrototypeOf(async () => {}).constructor;
/** `alamat`: rumah sebenar di belakang https://rumah.uji. Pulangkan { widget, amaran, laman, keychain }. `aksi`: seperti Scriptable sebenar, skrip dijalankan untuk aksi, kemudian sekali lagi untuk melukis. */
export async function jalankan(kod, o) {
  if (!o.aksi) return sekali(kod, o); const a = await sekali(kod, o), b = await sekali(kod, { ...o, aksi: null }); return { ...b, aksi: a };
}
async function sekali(kod, { alamat, cache, keychain = {}, family = null, aksi = null, query = {}, papan = '' }) {
  const hasil = { widget: null, amaran: [], laman: null, papan, tamat: false, minta: [] }; mkdirSync(cache, { recursive: true });
  class Tindan { isi = []; addSpacer(n) { this.isi.push(n ?? 'lentur'); } addStack() { const s = new Tindan(); this.isi.push(s); return s; } layoutHorizontally() { this.arah = 'mendatar'; } layoutVertically() { this.arah = 'menegak'; } centerAlignContent() {} addImage(i) { const g = { gambar: i }; this.isi.push(g); return g; } addProgress(nilai, o) { const s = new Tindan(); Object.assign(s, { nilai, ...o }); this.isi.push(s); return s; } setAction(tajuk, o) { this.aksi = { tajuk, ...o }; } }
  class ListWidget extends Tindan { setPadding(...p) { this.tepi = p; } addImage(i) { this.gambar = i; return {}; } addText(s) { this.teks = s; return {}; } }
  class Request { method = 'GET'; headers = {}; constructor(u) { this.u = u; } async loadString() { hasil.minta.push(this.u); const r = await fetch(this.u.replace('https://rumah.uji', alamat), { method: this.method, headers: this.headers, ...(this.body ? { body: this.body } : {}), signal: AbortSignal.timeout(this.timeoutInterval * 1000) }); this.response = { statusCode: r.status }; return r.text(); } }
  const dunia = {
    args: { queryParameters: query, widgetAction: aksi && { id: aksi } }, config: { runsInWidget: !!family, runsInApp: !family, widgetFamily: family },
    Keychain: { contains: (k) => k in keychain, get: (k) => { if (!(k in keychain)) throw new Error('tiada'); return keychain[k]; }, set: (k, v) => { keychain[k] = v; }, remove: (k) => { delete keychain[k]; } },
    Script: { name: () => 'PixelMe', setWidget: (w) => { hasil.widget = w; }, complete: () => { hasil.tamat = true; } }, Pasteboard: { pasteString: () => hasil.papan, copyString: (s) => { hasil.papan = s; } },
    FileManager: { local: () => ({ cacheDirectory: () => { const d = join(cache, aksi ? 'aksi' : 'lukis'); mkdirSync(d, { recursive: true }); return d; }, libraryDirectory: () => cache, joinPath: join, fileExists: existsSync, write: (p, d) => writeFileSync(p, d), writeString: (p, s) => writeFileSync(p, s), remove: (p) => rmSync(p), readImage: (p) => ({ png: readFileSync(p) }) }) },
    Data: { fromBase64String: (s) => Buffer.from(s, 'base64') }, Image: { fromData: (d) => ({ png: d }) }, UUID: { string: () => randomUUID().toUpperCase() }, Request, ListWidget,
    Alert: class { addAction() {} addCancelAction() {} async presentAlert() { hasil.amaran.push(this.title); return 0; } }, WebView: class { async loadURL(u) { hasil.laman = u; } async present() { hasil.boleh = this.shouldAllowRequest; } }, Safari: { async openInApp(u) { hasil.safari = u; } },
    Color: class { constructor(h, a) { Object.assign(this, { h, a }); } }, Size: class { constructor(w, h) { Object.assign(this, { w, h }); } },
    Rect: class { constructor(x, y, w, h) { Object.assign(this, { x, y, w, h }); } }, DrawContext: class { kotak = []; setFillColor(c) { this.warna = c; } fillRect(r) { this.kotak.push(r); } getImage() { return { kotak: this.kotak, saiz: this.size }; } },
    self: undefined, crypto: undefined, TextEncoder: undefined, TextDecoder: undefined, atob: undefined, btoa: undefined, Buffer: undefined, process: undefined, window: undefined, navigator: undefined, require: undefined, module: undefined, setTimeout: undefined,
  };
  await new Fungsi(...Object.keys(dunia), kod)(...Object.values(dunia)); return hasil;
}
/** Kedudukan butang dalam pt, dikira daripada susunan spacer dan stack. */
export function butangWidget(w) { const o = [], cari = (s) => s.aksi ?? (s.isi ?? []).map(cari).find(Boolean); let y = 0; for (const b of w.isi) { if (typeof b === 'number') { y += b; continue; } if (typeof b === 'string') continue; let x = 0, t = 0; for (const c of b.isi) { if (typeof c === 'number') x += c; else if (typeof c !== 'string') { o.push({ x, y, w: c.size.w, h: c.size.h, id: cari(c).id, tajuk: cari(c).tajuk }); x += c.size.w; t = c.size.h; } } y += t; } return o; }
/** Gelang dalam butang segar, atau undefined. */
export function gelangWidget(w) { const cari = (s) => { for (const c of s.isi ?? []) { if (c.nilai !== undefined) return c; const x = cari(c); if (x) return x; } }; return cari(w); }
