// iPhone tiruan untuk ujian: app web seperti dibuka dari Home Screen. Saiz skrin dan alamat ditetapkan oleh ujian melalui CDP. electron scripts/phone-main.cjs --remote-debugging-port=9334 [--data=folder] [--safari]
const { app, BrowserWindow } = require('electron'); const { join } = require('node:path');
app.disableHardwareAcceleration(); app.setPath('userData', process.argv.find((a) => a.startsWith('--data='))?.slice(7) ?? join(__dirname, '../../out/data-telefon')); app.commandLine.appendSwitch('force-color-profile', 'srgb');
app.whenReady().then(() => {
  const nampak = process.argv.includes('--nampak'); // user menekan sendiri
  const w = new BrowserWindow({ show: nampak, width: 390, height: 797, useContentSize: true, resizable: false, title: 'iPhone tiruan', webPreferences: { offscreen: !nampak, backgroundThrottling: false, contextIsolation: false, sandbox: false, ...(process.argv.includes('--safari') ? {} : { preload: join(__dirname, 'phone-preload.cjs') }) } });
  w.webContents.on('console-message', (e) => console.log(e.message)); w.webContents.setWindowOpenHandler(({ url }) => { console.log('BUKA', url); return { action: 'deny' }; });
  w.removeMenu(); void w.loadURL('about:blank');
});
