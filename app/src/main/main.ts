import { app, BrowserWindow, ipcMain, net, Notification, powerMonitor, powerSaveBlocker, protocol, safeStorage, screen, session, shell, type Rectangle } from 'electron';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import M from '../../data/sprite.json';
import ID_EXTENSION from '../../../extension/id.json';
import { dip4, zUI } from '../../data/drawing.js';
import type { App, DataSprite, Kotak, Mod, Peristiwa } from '../types.ts';
import type { AksiPanel, DataPanel, Izin, KeRenderer, KeUtama, PanelTelefon } from '../messages.ts';
import { Otak } from '../brain/brain.ts';
import { Pemain } from '../brain/player.ts';
import { masa, tempat } from '../brain/text.ts';
import { bahasa, bahasaLain, setBahasa, T, type PilihanBahasa, type Teks } from '../language.ts';
import { jepitAvatar, KUMPULAN, letak, zAvatar, type Geometri, type Susunan } from '../layout.ts';
import { ChatDesktop } from './chat-desktop.ts';
import { buangSemua } from './hook-files.ts';
import { LukisGambar, LukisRajah, LukisWidget } from './widget-renderer.ts';
import { mulaPelayan } from './server.ts';
import { qr } from './qr.ts';
import { Telefon } from './phone.ts';
import { bacaTetapan, simpanTetapan, tulisAtom } from './settings.ts';
import { tabClaude } from './vscode-tabs.ts';
import { barisSesi, dahDijawab, ringkas, Tunggu, untukBubble, type Permintaan } from './pending-requests.ts';

const data = M as unknown as DataSprite;
const argumen = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
// Ujian guna folder data sendiri supaya tetapan sebenar user tak disentuh.
const dirData = argumen('data') ? resolve(argumen('data')!) : join(app.getPath('appData'), 'PixelMe');
app.setName('PixelMe'); app.setPath('userData', dirData); app.setAppUserModelId('com.pixelme.app');
app.commandLine.appendSwitch('process-per-site');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.disableHardwareAcceleration();
protocol.registerSchemesAsPrivileged([{ scheme: 'pixelme', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (process.argv.includes('--buang-hook')) app.exit(buangSemua() ? 0 : 1); // dipanggil oleh uninstaller
else if (!app.requestSingleInstanceLock({ hantar: process.argv.slice(1) }) || process.argv.includes('--keluar')) app.exit(0);
else app.whenReady().then(mula, (e) => { console.error(e); app.exit(1); });

const kaliPertama = !existsSync(join(dirData, 'tetapan.json'));
const tetapan = bacaTetapan(dirData), otak = new Otak(() => tetapan.notifikasi); setBahasa(tetapan.bahasa.kod);
let pemain = new Pemain(data, Date.now());
const topeng: Record<string, Uint8Array> = {}, had = {} as Record<string, [number, number, number, number]>;
let wAvatar: BrowserWindow | null = null, wBubble: BrowserWindow | null = null, wPanel: BrowserWindow | null = null;
let sediaAvatar = false, nampak = false, keluar = false, selesai = false, sediaBubble = false, sediaPanel = false;
/** Muncul hanya untuk menunjuk satu notis, sebab Windows menolak notifikasi. */
let sekejap = false, notisDitolak = false;
let rumah = { x: 0, y: 0 }, kini = { x: 0, y: 0 }, sf = 1, Za = 1;          // DIP
let panel: DataPanel | null = null, titikMenu: { x: number; y: number } | null = null;
let susunan: Susunan | null = null, noBubble = 0, kunciBubble = '', adaBubblePenuh = false;
let hover = false, hoverAkhir = 0;
let seret: { kursor: { x: number; y: number }; asal: { x: number; y: number }; gerak: boolean } | null = null;
let klikTertunda = 0, jamDetik: NodeJS.Timeout | undefined, sensor: ChildProcess | null = null;

const dirApp = app.getAppPath();
const laluanHelper = app.isPackaged ? join(process.resourcesPath, 'helper', 'pixelme-helper.exe') : resolve(dirApp, '../helper/bin/pixelme-helper.exe');

function log(s: string): void {
  try {
    const f = join(dirData, 'log.txt');
    if (existsSync(f) && statSync(f).size > 256 * 1024) rmSync(f);
    appendFileSync(f, `${new Date().toISOString()} ${s}\n`);
  } catch { /* log tak boleh ganggu app */ }
}

async function mula(): Promise<void> {
  mkdirSync(dirData, { recursive: true });
  const akar = join(dirApp, 'dist', 'ui');
  protocol.handle('pixelme', (q) => {
    const f = resolve(akar, '.' + decodeURIComponent(new URL(q.url).pathname));
    return f.startsWith(akar + sep) ? net.fetch(pathToFileURL(f).href) : new Response(null, { status: 404 });
  });
  // Kod rajah dan fail gambar tak dipercayai, jadi kedua-dua halaman itu tak boleh mengambil apa-apa selain skrip dan fonnya sendiri. Mermaid menulis gaya di dalam rajah.
  const CSP: Record<string, string> = { 'pixelme://app/diagram.html': "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src 'self'", 'pixelme://app/picture.html': "default-src 'none'; script-src 'self'; img-src data:" };
  session.defaultSession.webRequest.onHeadersReceived((d, cb) => cb({ responseHeaders: { ...d.responseHeaders, 'Content-Security-Policy': [CSP[d.url] ?? "default-src 'self'"] } }));
  session.defaultSession.setPermissionRequestHandler((_w, _p, cb) => cb(false));
  app.on('web-contents-created', (_e, w) => { w.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('will-navigate', (e) => e.preventDefault()); });
  app.on('window-all-closed', () => { /* kekal menunggu di belakang */ });
  app.on('second-instance', (_e, _a, _d, tambahan) => {
    const a = (tambahan as { hantar?: string[] } | undefined)?.hantar ?? [];
    if (a.includes('--keluar')) return berhenti();
    if (!a.includes('--tunggu')) muncul('klik ikon');
  });
  app.on('before-quit', () => { keluar = true; telefon.henti(); tunggu.lepaskan(); widget.tutup(); rajah.tutup(); gambar.tutup(); });
  app.on('quit', () => { sensor?.kill(); try { rmSync(join(dirData, 'runtime.json')); } catch { /* dah tiada */ } });
  for (const e of ['display-metrics-changed', 'display-added', 'display-removed'] as const) screen.on(e as 'display-added', skrinBertukar);
  daftarIpc();

  const token = randomBytes(32).toString('hex');
  try {
    const { port } = await mulaPelayan({ token, asalExtension: `chrome-extension://${ID_EXTENSION.id}`, pada: terima, tunggu: (p, jawab) => { telefon.catat(p); const id = tunggu.tambah(p, jawab); tunggu.semak(Date.now()); return () => { if (id) tunggu.buang(id); }; } });
    tulisAtom(join(dirData, 'runtime.json'), { port, token, pid: process.pid });
  } catch (e) { log(`pelayan gagal: ${(e as NodeJS.ErrnoException).code}`); }

  if (kaliPertama) { mulaDenganWindows(); simpanTetapan(dirData, tetapan); }
  if (!process.argv.includes('--tunggu')) muncul('dibuka');
  else if (!tetapan.munculSendiri) return berhenti();
  mulaSensor(); kursor();
  setInterval(kemaskini, 1000);
  setInterval(() => { semakBuka(); if (!nampak && !tetapan.munculSendiri && !otak.adaSesi()) berhenti(); }, 5000);
  mulaTelefon();
}
function hidup(pid: number): boolean { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } }
function berhenti(): void { keluar = true; if (nampak) sembunyi(); app.quit(); }

// ---------- Peristiwa ----------
const chat = new ChatDesktop((p) => terima(p));
function terima(p: Peristiwa): void {
  if (p.app === 'codex' && p.permukaan === 'desktop' && (!p.teka || p.jenis === 'prompt')) chat.codex(Date.now());
  log(`${p.app} ${p.permukaan} ${p.jenis}`);
  if (p.jenis === 'buka' || p.jenis === 'prompt') tab = tabClaude(REKOD_VSCODE);
  otak.terima(p, Date.now());
  selesai = p.jenis === 'siap' || p.jenis === 'ralat';
  if (p.jenis === 'buka' && tetapan.munculSendiri) muncul(`buka ${p.app}`);
  tunggu.bergerak(p); telefon.kemaskini(Date.now());
  kemaskini(); umumkan();
}
const notisWindows = new Set<Notification>(); // elak dikutip GC sebelum diklik
/** Bunyi untuk notis baru, dan notifikasi Windows kalau PixelMe sedang ditutup. */
function umumkan(): void {
  const baru = otak.baru(), n = tetapan.notifikasi; if (!baru.length || (!nampak && !n.walauTutup)) return;
  if (n.bunyi) { const nama = baru.some((b) => b.jenis !== 'siap') ? 'perlu' : 'siap'; suruh('bunyi', { nama }); log(`bunyi ${nama}`); }
  if (!nampak) for (const b of baru) {
    const x = new Notification({ title: b.tajuk, body: `${b.isi}\n${b.sumber}`, silent: true, icon: join(dirApp, 'dist', 'icon.png') }), buang = () => notisWindows.delete(x);
    notisWindows.add(x); x.on('click', () => { buang(); void bukaSesi(b.sesi); }); x.on('close', buang); x.show();
    // Notifikasi Windows dimatikan oleh user: avatar sendiri yang muncul dengan bubble, dan hilang semula bila bubble itu ditutup atau dijawab.
    x.on('failed', () => { buang(); notisDitolak = true; log(`notifikasi Windows ditolak: ${b.jenis}`); muncul('notis', true); });
  }
}

// ---------- Sesi Aktif ----------
let nomborSuruh = 0, hwndDepan = ''; const balasSensor = new Map<string, (x: string[]) => void>();
/** Arahan kepada sensor. `cari` dan `buka` dibalas dengan [hwnd, tepat]. ['0', '0']: tiada tetingkap, atau sensor tak menjawab dalam 3 saat. */
function suruh(buat: 'cari' | 'buka' | 'bunyi', o: object, siap?: (x: string[], lewat?: true) => void): void {
  const no = String(++nomborSuruh);
  if (siap) { const t = setTimeout(() => balas(['0', '0'], true), 3000), balas = (x: string[], lewat?: true) => { clearTimeout(t); balasSensor.delete(no); siap(x, lewat); }; balasSensor.set(no, balas); }
  sensor?.stdin?.write(`${JSON.stringify({ buat, no, ...o })}\n`);
}
const REKOD_VSCODE = argumen('vscode') ?? join(app.getPath('appData'), 'Code', 'User', 'workspaceStorage'); // --vscode: rekod VS Code ujian. Pautan tak dihantar, sebab Windows memberinya kepada VS Code sebenar user
/** Sesi yang sedang ditunjuk dalam VS Code. Null: tak tahu, jadi tiada yang disorok. */
let tab: Set<string> | null = null;
/** App desktop yang tetingkapnya dah ditutup, walaupun ia masih hidup di belakang. */
const tanpaTetingkap = new Set<string>(), appDesktop = (a: string) => (a.startsWith('claude') ? 'claude-code' : 'codex');
otak.masihBuka = (s) => (s.permukaan === 'desktop' ? !tanpaTetingkap.has(appDesktop(s.app)) : !s.tab || !tab || tab.has(s.kod));
/** Semak semula sesi mana yang masih terbuka: proses, tab VS Code, dan tetingkap app desktop. */
function semakBuka(): void {
  otak.sapu(Date.now(), hidup); tab = tabClaude(REKOD_VSCODE);
  for (const a of new Set(otak.terbuka(true).filter((s) => s.permukaan === 'desktop').map((s) => appDesktop(s.app))))
    suruh('cari', { app: a, permukaan: 'desktop', pid: 0, projek: '' }, ([h], lewat) => { if (!lewat) tanpaTetingkap[h === '0' ? 'add' : 'delete'](a); });
}
/** Tetingkap setiap permintaan yang ditahan. Kosong: masih dicari. */
const tetingkapSesi = new WeakMap<Permintaan, string>();
/** Sesi itu sedang dibuka di depan user. Kalau tetingkapnya tak pasti, anggap ya, supaya dialog app itu tak tertahan. */
function diDepan(p: Permintaan): boolean {
  const h = tetingkapSesi.get(p); if (h !== undefined) return h === '0' || h === hwndDepan;
  tetingkapSesi.set(p, ''); suruh('cari', { app: p.app, permukaan: p.permukaan, pid: p.pid, projek: p.projek }, ([h, tepat]) => { tetingkapSesi.set(p, tepat === '1' ? h! : '0'); tunggu.semak(Date.now()); }); return false;
}
/** Pergi ke sesi yang memang terbuka. Tiada jalan di sini yang membuka sesi lain, sesi kosong atau tab browser baru. */
function bukaSesi(id: string): void {
  semakBuka(); const s = otak.terbuka().find((x) => x.sesi === id); if (!s) { log('sesi dah ditutup'); return kemaskini(); }
  suruh('buka', { app: s.app, permukaan: s.permukaan, pid: s.pid, projek: s.projek, tajuk: s.tajuk }, ([h, tepat]) => {
    const kod = id.slice(s.app.length + 1);
    // Pautan ini menukar isi tab atau membuka sesi baru kalau sesi itu tak sedang ditunjuk, jadi hantar hanya bila rekod VS Code mengesahkannya dan tetingkapnya tepat. Codex tiada rekod.
    const ketab = s.tab && tepat === '1' && !!tab?.has(kod) && /^[\w-]{8,100}$/.test(kod);
    log(`sesi dibuka: ${s.app} ${s.permukaan} ${h === '0' ? 'tiada tetingkap' : tepat === '1' ? 'tepat' : 'tetingkap'}${ketab ? ' tab' : ''}`);
    if (ketab && !argumen('vscode')) void shell.openExternal(`vscode://anthropic.claude-code/open?session=${kod}`);
  });
}
/** Bila butang Benarkan di bubble dan panel terakhir bertukar tempat atau isi. */
const cap = { bubble: ['', 0], panel: ['', 0] } as Record<'bubble' | 'panel', [string, number]>;
function capkan(di: 'bubble' | 'panel', kunci: string): void { if (cap[di][0] !== kunci) cap[di] = [kunci, Date.now()]; }
/** Benarkan atau Tak yang ditekan sendiri oleh user. Permintaan yang baru muncul di bawah kursor tak boleh terjawab. */
function jawabIzin(di: 'bubble' | 'panel', { id, buat }: Izin): void {
  const ada = new Map(tunggu.semua()).get(id); if (!ada || !ringkas(ada) || (buat !== 'allow' && buat !== 'tak') || Date.now() - cap[di][1] < 700) return;
  const { sebab, p } = tunggu.jawab(id, { buat, teks: '', pilih: [] }); log(`laptop: jawab ${buat} ${sebab}`); if (p) terima(dahDijawab(p));
}

// ---------- Telefon ----------
let jaga: number | null = null, kataUjian: Teks | '' = '';
const widget = new LukisWidget(), rajah = new LukisRajah(), gambar = new LukisGambar(), diam = () => powerMonitor.getSystemIdleTime();
/** `--abai-hadir` hanya dalam versi pembangunan: uji semasa user masih guna laptop. */
const abaiHadir = !app.isPackaged && process.argv.includes('--abai-hadir');
const tunggu = new Tunggu({
  telefon: () => telefon.disambung && tetapan.notifikasi.jawabTelefon, laptop: (p) => { const n = tetapan.notifikasi; return (nampak || (notisDitolak && n.walauTutup && Date.now() - p.masa < 3000)) && n.semua && n.kebenaran && n[p.app] && !!ringkas(p); },
  diDepan, hidup, diam, berubah: () => { telefon.kemaskini(Date.now()); kemaskini(); }, abaiHadir,
});
const telefon: Telefon = new Telefon({
  dir: dirData, otak, tunggu, mod: () => pemain.mod, notifikasi: () => tetapan.notifikasi, terima, bahasa: { baca: () => tetapan.bahasa, tukar: tukarBahasa }, lukis: (k, d) => widget.lukis(k, d), rajah: (kod) => rajah.lukis(kod), gambar: (jalan, folder) => gambar.lukis(jalan, folder), log,
  sulit: { tutup: (s) => safeStorage.encryptString(s).toString('base64'), buka: (s) => safeStorage.decryptString(Buffer.from(s, 'base64')) },
  berubah: () => { if (panel?.jenis === 'telefon' && sediaPanel) hantarPanel({ jenis: 'telefon', telefon: panelTelefon() }); },
});
function mulaTelefon(): void {
  telefon.mula();
  powerMonitor.on('resume', () => telefon.segera());
  setInterval(() => tunggu.semak(Date.now()), 500);
  setInterval(() => {
    telefon.kemaskini(Date.now());
    const perlu = telefon.perluJaga(powerMonitor.isOnBatteryPower());
    if (perlu && jaga === null) jaga = powerSaveBlocker.start('prevent-app-suspension'); else if (!perlu && jaga !== null) { powerSaveBlocker.stop(jaga); jaga = null; }
  }, 1000);
}
function panelTelefon(): PanelTelefon {
  const t = telefon.paparan; if (t.cara === 'qr') return { cara: 'qr', qr: qr(t.pautan) }; if (t.cara === 'tiada') return t;
  const lalu = Date.now() - t.dilihat; return { cara: 'disambung', kata: (kataUjian && T(kataUjian)) || (!t.adaNotis ? T('Notifikasi belum dihidupkan.') : T('Kali terakhir dilihat: {masa}', { masa: lalu < 60_000 ? T('sekarang') : T('{masa} lalu', { masa: masa(lalu) }) })) };
}
async function ujianTelefon(): Promise<void> {
  const papar = (s: Teks | '') => { kataUjian = s; if (panel?.jenis === 'telefon') hantarPanel({ jenis: 'telefon', telefon: panelTelefon() }); };
  papar('Menghantar…'); papar(await telefon.ujian() ? 'Dihantar. Tengok telefon.' : 'Tak dapat dihantar.'); setTimeout(() => papar(''), 5000);
}
function mulaSensor(): void {
  if (sensor || !existsSync(laluanHelper)) return;
  const c = sensor = spawn(laluanHelper, ['--sensor', String(process.pid)], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
  c.stdin!.on('error', () => undefined); let baki = '';
  c.stdout!.on('data', (d: Buffer) => {
    const b = (baki + d.toString('utf8')).split('\n'); baki = b.pop()!;
    for (const x of b) {
      const [jenis, nama, apa, pid] = x.trim().split(' ');
      if (jenis === 'balas') { balasSensor.get(nama!)?.([apa!, pid!]); continue; }
      if (jenis === 'chat') { chat.pada(nama as App, apa as 'mula', Number(pid), Date.now()); continue; }
      if (jenis === 'baru' || jenis === 'ada') { log(`tetingkap ${jenis} ${nama}`); if (tetapan.munculSendiri) muncul(`tetingkap ${nama}`); }
      else if (jenis === 'depan') { hwndDepan = apa ?? ''; panelDepan = nama === 'pixelme'; naikkan(); if (nama === 'desktop') for (const t of [150, 400, 800]) setTimeout(naikkan, t); }
    }
  });
  c.on('error', () => log('sensor gagal'));
  c.on('exit', () => { if (sensor === c) sensor = null; chat.putus(Date.now()); if (!keluar) setTimeout(mulaSensor, 5000); });
}

// ---------- Tetingkap ----------
function cipta(nama: 'avatar' | 'bubble' | 'panel'): BrowserWindow {
  const w = new BrowserWindow({
    width: 4, height: 4, show: false, frame: false, transparent: true, thickFrame: false, hasShadow: false, roundedCorners: false,
    resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, closable: false, skipTaskbar: true, type: 'toolbar',
    focusable: nama === 'panel', alwaysOnTop: true, enableLargerThanScreen: true, title: 'PixelMe', backgroundColor: '#00000000',
    webPreferences: { preload: join(dirApp, 'dist', 'preload.cjs'), backgroundThrottling: false, contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, devTools: !app.isPackaged },
  });
  w.setAlwaysOnTop(true, 'screen-saver'); w.removeMenu();
  if (nama !== 'panel') w.setIgnoreMouseEvents(true);
  w.on('close', (e) => { if (keluar || !nampak) return; e.preventDefault(); if (nama === 'panel') tutupPanel(); });
  void w.loadURL(`pixelme://app/${nama}.html`);
  return w;
}
function hantar<S extends keyof KeRenderer>(w: BrowserWindow | null, s: S, d: KeRenderer[S]): void { if (w && !w.isDestroyed()) w.webContents.send(s, d); }
const kotak = (r: Rectangle): Kotak => ({ x: r.x, y: r.y, w: r.width, h: r.height });
function letakTetingkap(w: BrowserWindow, k: Kotak): void { w.setBounds({ x: Math.round(k.x), y: Math.round(k.y), width: k.w, height: k.h }); }

function muncul(sebab: string, untukNotis = false): void {
  if (!untukNotis) sekejap = false;
  if (nampak) { naikkan(); return; }
  log(`muncul: ${sebab}`);
  nampak = true; if (untukNotis) sekejap = true; else otak.buangNotis();
  pemain = new Pemain(data, Date.now()); kunciBubble = ''; hover = false; abaiAvatar = abaiBubble = true;
  wAvatar = cipta('avatar'); wBubble = cipta('bubble');
}
function sembunyi(): void {
  nampak = false; panel = null; susunan = null; sediaAvatar = sediaBubble = sediaPanel = false; seret = null; clearTimeout(jamDetik); clearTimeout(klikTertunda);
  for (const w of [wAvatar, wBubble, wPanel]) if (w && !w.isDestroyed()) w.destroy();
  wAvatar = wBubble = wPanel = null; log('sembunyi');
}
/** Kekal di belakang selagi perlu: untuk muncul sendiri, atau untuk memberitahu bila AI siap. */
function tutup(): void { if (tetapan.munculSendiri || (tetapan.notifikasi.walauTutup && otak.adaSesi())) sembunyi(); else berhenti(); }
/** Naik semula ke depan tanpa mengambil fokus. */
function naikkan(): void {
  if (!nampak) return;
  for (const w of [wAvatar, wBubble, wPanel]) if (w && !w.isDestroyed() && (w === wAvatar ? sediaAvatar : w === wPanel ? panel : susunan)) {
    if (!w.isVisible() || w.isMinimized()) w.showInactive();
    w.setAlwaysOnTop(true, 'screen-saver'); w.moveTop();
  }
}

// ---------- Kedudukan ----------
const kawasan = (p: { x: number; y: number }): Kotak => kotak(screen.getDisplayNearestPoint({ x: Math.round(p.x + 36 * Za / sf), y: Math.round(p.y + 45 * Za / sf) }).workArea);
const DUDUK = new Set(['fikir', 'tulis', 'taip']);
const duduk = () => DUDUK.has(pemain.frame.nama);
const hadKini = () => (duduk() && had[`${pemain.mod}/duduk`]) || had[`${pemain.mod}/berdiri`]!;
function kiraHad(baru: Record<string, Uint8Array>): void {
  const { lebar: W, kepalaAtasY, lantaiY } = data.tetingkap;
  for (const mod of ['solo', 'couple'] as const) had[`${mod}/berdiri`] = [KUMPULAN[mod][0], kepalaAtasY, KUMPULAN[mod][1] + 1, lantaiY + 1];
  for (const [k, t] of Object.entries(baru)) {
    const [mod, nama] = k.split('/') as [Mod, string];
    if (!DUDUK.has(nama)) continue;
    const h = had[`${mod}/duduk`] ??= [W, 88, 0, 0];
    t.forEach((v, i) => { if (v) { const x = i % W, y = Math.floor(i / W); h[0] = Math.min(h[0], x); h[1] = Math.min(h[1], y); h[2] = Math.max(h[2], x + 1); h[3] = Math.max(h[3], y + 1); } });
  }
}
/** Windows memindahkan tetingkap sekali lagi selepas skala bertukar, jadi letak semula bila keadaan dah reda. */
function skrinBertukar(): void { for (const t of [0, 400, 1200]) setTimeout(() => { if (nampak && !seret) { tutupPanel(); aturSkrin(); } }, t); }
/** Kira Z dan saiz untuk skrin semasa. Kaki avatar kekal di tempat yang sama bila saiz bertukar. */
function aturSkrin(): void {
  if (!wAvatar || !sediaAvatar) return;
  const lama = Za / sf, tengah = { x: Math.round(rumah.x + 36 * lama), y: Math.round(rumah.y + 45 * lama) };
  sf = screen.getDisplayNearestPoint(tengah).scaleFactor; Za = zAvatar(tetapan.saiz, sf);
  const baru = Za / sf; rumah = { x: rumah.x + 36 * (lama - baru), y: rumah.y + 85 * (lama - baru) };
  hantar(wAvatar, 'avatar:saiz', { Z: Za, sf }); kunciBubble = ''; letakAvatar(true); kemaskini();
}
function letakAvatar(paksa = false): void {
  if (!wAvatar || seret?.gerak) return;
  // Kedudukan pilihan user disimpan dalam `rumah`. Animasi yang lebih lebar dianjak sementara supaya kekal penuh dalam skrin.
  const p = jepitAvatar(rumah, hadKini(), kawasan(rumah), Za, sf);
  if (!paksa && p.x === kini.x && p.y === kini.y) return;
  kini = p; letakTetingkap(wAvatar, { ...p, w: dip4(data.tetingkap.lebar * Za / sf), h: dip4(data.tetingkap.tinggi * Za / sf) });
}
function geometri(): Geometri {
  const d = hadKini();
  return { sf, Za, avatar: kini, kawasan: kawasan(kini), kumpulan: duduk() ? [Math.min(d[0], 19), d[2] - 1] : KUMPULAN[pemain.mod] };
}

// ---------- Paparan ----------
function lukisBingkai(): void {
  clearTimeout(jamDetik);
  if (!nampak || !sediaAvatar) return;
  const t = Date.now(), n = pemain.detik(t);
  letakAvatar(); hantar(wAvatar, 'avatar:bingkai', pemain.frame);
  jamDetik = setTimeout(() => { lukisBingkai(); kemaskini(); }, Math.max(1, n - Date.now()));
}
let kunciFrame = '';
function kemaskini(): void {
  if (!nampak || !sediaAvatar) return;
  const k = otak.keadaan();
  if (k !== kunciFrame) { kunciFrame = k; pemain.setKeadaan(k, selesai); lukisBingkai(); }
  if (wAvatar && !wAvatar.isVisible()) naikkan();
  kemaskiniBubble();
  if (sekejap && sediaBubble && !adaBubblePenuh && !panel && !hover && !seret) return sembunyi();
  if ((panel?.jenis === 'senarai' || panel?.jenis === 'sesi') && wPanel && sediaPanel) hantarPanel(dataPanel(panel.jenis));
}
function kemaskiniBubble(): void {
  if (!wBubble || !sediaBubble) return;
  const t = Date.now(), diTempatBubble = panel && panel.jenis !== 'menu';
  const asal = seret?.gerak || diTempatBubble ? null : otak.bubble(t), iz = asal?.jenis === 'kebenaran' && !asal.mini ? untukBubble(tunggu.semua(), asal.id) : undefined, r = iz && ringkas(iz[1]);
  const b = r ? { ...asal!, isi: `${r.isi}\n${r.arahan}`, sumber: [iz[1].projek, tempat(iz[1].app, iz[1].permukaan)].filter(Boolean).join(' · '), izin: iz[0] } : asal;
  capkan('bubble', `${b?.id}|${b?.izin}`);
  adaBubblePenuh = !!b && !b.mini;
  const butang = !seret?.gerak && !adaBubblePenuh && (hover || panel?.jenis === 'senarai' || panel?.jenis === 'sesi');
  const d = { bahasa: bahasa(), bubble: b, butang, jumlah: otak.senarai(t).jumlah, G: geometri() }, kunci = JSON.stringify(d);
  if (kunci === kunciBubble) return;
  kunciBubble = kunci; hantar(wBubble, 'bubble:papar', { no: ++noBubble, ...d });
}
let akhirPanel = '';
function hantarPanel(d: DataPanel): void {
  const j = JSON.stringify([bahasa(), d, sf, kini]); if (d.jenis === 'sesi') capkan('panel', JSON.stringify(d.sesi.map((s) => [s.sesi, s.izin])));
  if (panel?.jenis === d.jenis && j === akhirPanel) return;
  akhirPanel = j; panel = d; hantar(wPanel, 'panel:papar', { bahasa: bahasa(), data: d, sf });
}
function dataPanel(jenis: DataPanel['jenis']): DataPanel {
  return jenis === 'menu' ? { jenis, mod: pemain.mod, saiz: tetapan.saiz }
    : jenis === 'senarai' ? { jenis, senarai: otak.senarai(Date.now()) } : jenis === 'telefon' ? { jenis, telefon: panelTelefon() } : jenis === 'sesi' ? { jenis, sesi: barisSesi(otak.terbuka(), tunggu.semua()) } : { jenis, tetapan: { notifikasi: tetapan.notifikasi, munculSendiri: tetapan.munculSendiri } };
}
function bukaPanel(jenis: DataPanel['jenis']): void {
  if (jenis === 'sesi') semakBuka();
  const d = dataPanel(jenis);
  if (!wPanel) { wPanel = cipta('panel'); wPanel.on('blur', () => setTimeout(() => { if (wPanel && !wPanel.isDestroyed() && !wPanel.isFocused()) tutupPanel(); }, 50)); }
  if (panel) tutupPanel();
  akhirPanel = ''; panel = null; cap.panel = ['', 0];
  if (sediaPanel) hantarPanel(d); else panel = d;
  kemaskiniBubble();
}
/** Dari menu klik kanan, atau dari telefon. Semua yang sedang dipapar ditukar serta-merta. */
function tukarBahasa(b: PilihanBahasa): void {
  if (b.pada <= tetapan.bahasa.pada) return; // pilihan di sini lebih baru
  tetapan.bahasa = b; setBahasa(b.kod); simpanTetapan(dirData, tetapan);
  if (panel && sediaPanel) hantarPanel(dataPanel(panel.jenis)); kemaskini(); telefon.kemaskini(Date.now());
}
function tutupPanel(): void { if (!panel) return; panel = null; wPanel?.hide(); kemaskiniBubble(); }

function daftarIpc(): void {
  const on = <S extends keyof KeUtama>(s: S, fn: (d: KeUtama[S]) => void) => ipcMain.on(s, (e, d) => { if (e.senderFrame?.url.startsWith('pixelme://app/')) fn(d); });
  on('avatar:sedia', (t) => {
    Object.assign(topeng, t); kiraHad(t);
    if (wAvatar!.isVisible()) return lukisBingkai();
    const k = screen.getPrimaryDisplay(); sf = k.scaleFactor; Za = zAvatar(tetapan.saiz, sf);
    const u = Za / sf, w = k.workArea;
    rumah = tetapan.kedudukan ?? { x: w.x + w.width - 24 - 55 * u, y: w.y + w.height - 24 - 86 * u };
    sediaAvatar = true; kunciFrame = ''; aturSkrin(); lukisBingkai();
    wAvatar!.showInactive(); wAvatar!.setAlwaysOnTop(true, 'screen-saver'); log('avatar nampak');
  });
  on('avatar:tekan', (p) => { tutupPanel(); seret = { kursor: p, asal: { ...kini }, gerak: false }; });
  on('avatar:lepas', () => {
    gerakSeret(); const s = seret; seret = null;
    if (!s) return;
    if (!s.gerak) return klik();
    rumah = jepitAvatar(kini, had[`${pemain.mod}/berdiri`]!, kawasan(kini), Za, sf);
    aturSkrin(); tetapan.kedudukan = { x: Math.round(rumah.x), y: Math.round(rumah.y) }; simpanTetapan(dirData, tetapan);
  });
  on('avatar:kanan', () => { titikMenu = screen.getCursorScreenPoint(); bukaPanel('menu'); });
  on('bubble:sedia', () => { sediaBubble = true; kunciBubble = ''; kemaskini(); });
  on('bubble:susun', ({ no, susunan: s }) => {
    if (no !== noBubble || !wBubble) return;
    susunan = s;
    if (!s) return; // kosong: tetingkap dibiarkan lutsinar dan tembus. Selepas hide() lalu showInactive(), klik pertama hilang `pointerdown`.
    letakTetingkap(wBubble, s.tetingkap); if (!wBubble.isVisible()) { wBubble.showInactive(); wBubble.setAlwaysOnTop(true, 'screen-saver'); }
  });
  on('bubble:klik', (id) => { otak.klikBubble(id); kemaskini(); });
  on('bubble:hamburger', () => { if (panel?.jenis === 'senarai') tutupPanel(); else bukaPanel('senarai'); });
  on('bubble:sesi', () => { if (panel?.jenis === 'sesi') tutupPanel(); else bukaPanel('sesi'); });
  on('bubble:izin', (i) => jawabIzin('bubble', i));
  on('panel:sedia', () => { sediaPanel = true; const d = panel; akhirPanel = ''; if (d) hantarPanel(d); });
  on('panel:saiz', ({ w, h }) => {
    if (!panel || !wPanel) return;
    const Z = zUI(sf), W = w * Z / sf, H = h * Z / sf; let p: { x: number; y: number };
    if (panel.jenis === 'menu' && titikMenu) {
      const k = kotak(screen.getDisplayNearestPoint(titikMenu).workArea);
      p = { x: Math.max(k.x, Math.min(titikMenu.x, k.x + k.w - W)), y: Math.max(k.y, Math.min(titikMenu.y, k.y + k.h - H)) };
    } else { const l = letak(geometri(), w, h, 38); p = { x: kini.x + l.x / sf, y: kini.y + l.y / sf }; }
    letakTetingkap(wPanel, { x: Math.floor(p.x), y: Math.floor(p.y), w: dip4(W), h: dip4(H) });
    if (!wPanel.isVisible()) {
      dekatPanel = Date.now(); panelDepan = false;
      wPanel.show(); wPanel.focus(); wPanel.setAlwaysOnTop(true, 'screen-saver');
      for (const w of ['#01000000', '#00000000']) wPanel.setBackgroundColor(w); // tetingkap berfokus jadi putih di penjuru tanpa pertukaran ini (diuji, Electron 45.8.2)
    }
  });
  on('panel:tutup', tutupPanel);
  on('panel:aksi', aksiPanel);
}
function aksiPanel(a: AksiPanel): void {
  if (a.jenis === 'tutup') return tutup();
  if (a.jenis === 'buka') return bukaSesi(a.sesi);
  if (a.jenis === 'izin') return jawabIzin('panel', a);
  if (a.jenis === 'mod') { tutupPanel(); return tukarMod(); }
  if (a.jenis === 'telefon') telefon.sediaQr();
  if (a.jenis === 'senarai' || a.jenis === 'tetapan' || a.jenis === 'telefon') return bukaPanel(a.jenis);
  if (a.jenis === 'ujian') return void ujianTelefon();
  if (a.jenis === 'bahasa') return tukarBahasa(bahasaLain(tetapan.bahasa));
  if (a.jenis === 'putuskan') return telefon.putuskan(); // panel ditukar melalui `berubah`
  if (a.jenis === 'saiz') { tetapan.saiz = a.saiz; aturSkrin(); hantarPanel({ jenis: 'menu', mod: pemain.mod, saiz: a.saiz }); }
  if (a.jenis === 'suis') {
    if (a.suis === 'munculSendiri') {
      tetapan.munculSendiri = !tetapan.munculSendiri; mulaDenganWindows();
    } else tetapan.notifikasi[a.suis] = !tetapan.notifikasi[a.suis];
    hantarPanel({ jenis: 'tetapan', tetapan: { notifikasi: { ...tetapan.notifikasi }, munculSendiri: tetapan.munculSendiri } });
  }
  simpanTetapan(dirData, tetapan); kemaskini();
}
/** Hanya app yang dipasang boleh sentuh entri mula bersama Windows. */
function mulaDenganWindows(): void {
  if (app.isPackaged && !argumen('data')) app.setLoginItemSettings({ openAtLogin: tetapan.munculSendiri, name: 'PixelMe', args: ['--tunggu'] });
}

// ---------- Tetikus ----------
function klik(): void {
  if (klikTertunda) { clearTimeout(klikTertunda); klikTertunda = 0; return tukarMod(); }
  klikTertunda = setTimeout(() => { klikTertunda = 0; }, 300) as unknown as number;
  pemain.lambai(Date.now()); lukisBingkai();
}
function tukarMod(): void { pemain.tukarMod(Date.now()); lukisBingkai(); kemaskini(); }
function gerakSeret(): void {
  if (!seret || !wAvatar) return;
  const c = screen.getCursorScreenPoint(), dx = c.x - seret.kursor.x, dy = c.y - seret.kursor.y;
  if (!seret.gerak) { if (Math.hypot(dx, dy) < 4) return; seret.gerak = true; kemaskini(); }
  kini = rumah = { x: seret.asal.x + dx, y: seret.asal.y + dy };
  letakTetingkap(wAvatar, { ...kini, w: dip4(data.tetingkap.lebar * Za / sf), h: dip4(data.tetingkap.tinggi * Za / sf) });
}
function atasAvatar(c: { x: number; y: number }): boolean {
  const x = Math.floor((c.x - kini.x) * sf / Za), y = Math.floor((c.y - kini.y) * sf / Za), { lebar, tinggi } = data.tetingkap, f = pemain.frame;
  return x >= 0 && y >= 0 && x < lebar && y < tinggi && topeng[`${f.mod}/${f.nama}/${f.frame}`]?.[y * lebar + x] === 1;
}
function atasBubble(c: { x: number; y: number }): boolean {
  if (!susunan || !wBubble?.isVisible()) return false;
  const t = susunan.tetingkap, x = (c.x - t.x) * sf, y = (c.y - t.y) * sf, Z = zUI(sf), { bingkai: b, butang: h } = susunan;
  return !!(b && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) || !!(h && x >= h.x && y >= h.y - 4 * Z && x < h.x + 18 * Z && y < h.y + 32 * Z);
}
let abaiAvatar = true, abaiBubble = true, dekatPanel = 0, panelDepan = false;
function kursor(): void {
  let sela = 100;
  if (nampak && wAvatar && !wAvatar.isDestroyed()) {
    const c = screen.getCursorScreenPoint(), W = data.tetingkap.lebar * Za / sf, H = data.tetingkap.tinggi * Za / sf, t = susunan?.tetingkap;
    const dekat = (k: Kotak) => c.x > k.x - 80 && c.y > k.y - 80 && c.x < k.x + k.w + 80 && c.y < k.y + k.h + 80;
    if (seret || dekat({ ...kini, w: W, h: H }) || (t && dekat(t))) sela = 16;
    if (seret) gerakSeret();
    else {
      const a = atasAvatar(c), b = atasBubble(c);
      if (a === abaiAvatar) wAvatar.setIgnoreMouseEvents(abaiAvatar = !a);
      if (wBubble && b === abaiBubble) wBubble.setIgnoreMouseEvents(abaiBubble = !b);
      const n = Date.now();
      // Windows boleh enggan beri fokus semasa user menaip di app lain. isFocused() tetap kata ya dan "blur" tak sampai, jadi ikut laporan sensor.
      if (panel && !panelDepan && wPanel?.isVisible()) {
        if (a || b || dekat(kotak(wPanel.getBounds()))) dekatPanel = n; else if (n - dekatPanel > 1500) tutupPanel();
      }
      if (a || (b && susunan?.butang)) hoverAkhir = n;
      const h = n - hoverAkhir < 1500;
      if (h !== hover) { hover = h; kemaskiniBubble(); }
    }
  } else { abaiAvatar = abaiBubble = true; hover = false; }
  setTimeout(kursor, sela);
}
