// Alat ujian: node scripts/cdp.mjs <halaman> <ungkapan JS> [gambar.png]. Perlu app dijalankan dengan --remote-debugging-port=9333.
import { writeFileSync } from 'node:fs';
const [, , nama, js, png] = process.argv;
const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.url.endsWith(`${nama}.html`));
if (!t) { console.log(`halaman ${nama} tiada`); process.exit(2); }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const tunggu = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); tunggu.get(d.id)?.(d); };
const cmd = (method, params) => new Promise((r) => { tunggu.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
setTimeout(() => process.exit(3), 15000).unref();
const h = await cmd('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
console.log(JSON.stringify(h.result.result?.value ?? h.result.exceptionDetails ?? h.result));
if (png) writeFileSync(png, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
ws.close(); process.exit(0);
