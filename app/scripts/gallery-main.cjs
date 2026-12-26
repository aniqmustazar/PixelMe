// electron scripts/gallery-main.cjs --force-device-scale-factor=1.25 --hash=lebih --keluar=fail.png
const { app, BrowserWindow, protocol, net } = require('electron'); const { join } = require('node:path'); const { pathToFileURL } = require('node:url'); const { writeFileSync } = require('node:fs');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
app.setPath('userData', join(__dirname, '../../out/data-galeri-' + arg('force-device-scale-factor') + (arg('hash') ?? '')));
protocol.registerSchemesAsPrivileged([{ scheme: 'pixelme', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('force-color-profile', 'srgb');
app.whenReady().then(async () => {
  protocol.handle('pixelme', (q) => net.fetch(pathToFileURL(join(__dirname, '../dist/ui', decodeURIComponent(new URL(q.url).pathname))).href));
  const w = new BrowserWindow({ show: false, width: 800, height: 600, x: -20000, y: -20000, frame: false, skipTaskbar: true, focusable: false }); w.webContents.on('console-message', (e) => console.log(e.message));
  w.showInactive(); w.setPosition(-20000, -20000); setTimeout(() => { console.log('masa tamat'); app.exit(1); }, 25000);
  await w.loadURL(`pixelme://app/${arg('html') ?? 'gallery.html'}#${arg('hash') ?? ''}`);
  for (let i = 0; i < 100 && w.webContents.getTitle() !== 'sedia'; i++) await new Promise((r) => setTimeout(r, 50));
  const [cw, ch, terpotong] = await w.webContents.executeJavaScript(`[document.querySelector('canvas').offsetWidth,document.querySelector('canvas').offsetHeight,[...document.querySelectorAll('span')].filter(e=>!e.closest('.ukur')&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3)).map(e=>e.textContent.slice(0,40)+' '+e.scrollWidth+'>'+e.clientWidth+' '+e.scrollHeight+'>'+e.clientHeight)]`);
  if (terpotong.length) console.log(`teks melebihi kotak (${arg('force-device-scale-factor')}):`, terpotong);
  w.webContents.debugger.attach();
  const g = await w.webContents.debugger.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: cw, height: ch, scale: 1 } });
  writeFileSync(arg('keluar'), Buffer.from(g.data, 'base64')); app.quit();
});
