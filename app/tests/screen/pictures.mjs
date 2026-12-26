// Fail gambar yang disebut dalam jawapan AI, dari cakera laptop ke iPhone tiruan: node tests/screen/pictures.mjs. Ujian ini tak pernah menekan Allow.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { tulisPng } from '../../scripts/png.mjs';
import { DATA, jeda, log, semak, tamat } from './base.mjs';
import { pautanQr } from './phone-base.mjs';
import { bersih, BUKTI, buka, gambar, helper, iphone, nampak, peristiwa, tak, tekan } from './phone-simulator.mjs';
const hubungi = []; const luar = createServer((q, r) => { hubungi.push(q.url); r.end(); }); await new Promise((s) => luar.listen(0, '127.0.0.1', s)); const L = `http://127.0.0.1:${luar.address().port}`;
// Projek tiruan. Sesi AI berada dalam subfolder, seperti yang selalu berlaku.
const projek = join(DATA, 'projek-gambar'), folder = join(projek, 'app'); for (const d of [folder, join(projek, 'bukti')]) mkdirSync(d, { recursive: true }); const tulis = (n, isi) => writeFileSync(join(projek, 'bukti', n), isi);
const palang = [120, 210, 160, 260, 190].map((h, i) => `<rect x="${70 + i * 100}" y="${320 - h}" width="64" height="${h}" fill="${i === 3 ? '#4460A4' : '#86A0DC'}"/><text x="${102 + i * 100}" y="348" text-anchor="middle" font-size="18" font-family="Segoe UI">${['Isn', 'Sel', 'Rab', 'Kha', 'Jum'][i]}</text>`).join('');
tulis('carta jualan.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="370"><rect width="600" height="370" fill="#FFFFFF"/><text x="30" y="38" font-size="22" font-weight="700" font-family="Segoe UI">Jualan minggu ini</text>${palang}</svg>`);
{ const w = 1600, h = 1000, b = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; b[i * 4] = (x * 255 / w + Math.random() * 60) & 255; b[i * 4 + 1] = (y * 255 / h + Math.random() * 60) & 255; b[i * 4 + 2] = (160 + Math.random() * 60) & 255; b[i * 4 + 3] = 255; } tulis('foto.png', tulisPng(w, h, b)); }
tulis('jahat.svg', `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="200" height="80" onload="fetch('${L}/onload')"><style>@import url(${L}/css);</style><script>fetch('${L}/skrip')</script><image href="${L}/imej" width="50" height="50"/><rect width="200" height="80" fill="#E6EBF6"/><text x="12" y="46" font-size="20">Isi biasa</text></svg>`);
tulis('palsu.png', 'ini bukan gambar'); const kecil = tulisPng(8, 8, Buffer.alloc(256, 200)); for (let i = 0; i < 25; i++) tulis(`k${i}.png`, kecil);

const tahan = []; let n = 0;
const siap = async (t) => { await peristiwa('claude-code', 'prompt', { tajuk: 'Tunjuk gambar' }); await nampak('Sedang fikir'); tahan.push(helper('claude', { hook_event_name: 'Stop', last_assistant_message: t, cwd: folder })); await peristiwa('claude-code', 'siap', { teks: 'Siap.' }); await nampak('Nak betulkan'); n++; };
const panel = async () => { await tekan('Tutup: Siap!'); await tekan('Session Active'); await tekan('Tunjuk gambar'); await nampak(`Jawapan ${n} daripada ${n}`); }, tutup = async () => { await tekan('Session Active'); await tekan('Session Active'); };
const G = () => iphone.js("[...document.querySelectorAll('#arahan .j-gambar img')].map(e=>({w:Math.round(e.offsetWidth),h:Math.round(e.offsetHeight),nw:e.naturalWidth,jenis:e.src.slice(5,15),ada:e.complete&&e.naturalWidth>0}))"), ada = (k) => nampak(async () => { const g = await G(); return g.length === k && g.every((x) => x.ada); }, 12_000);
const isi = () => iphone.js("document.getElementById('arahan').innerText");
await buka(await pautanQr(join(DATA, 'qr-gambar.png'))); await nampak('Disambung', 8000); await nampak('Pasang widget'); await tekan('Tutup: Pasang widget');

const t0 = Date.now(); await siap('### Jualan\n\nCarta terbaru ada di sini: [carta jualan](bukti/carta%20jualan.svg).\n\n- Khamis paling tinggi.'); semak('kad Siap: gambar dari folder induk', await ada(1), `${Date.now() - t0} ms`); await gambar('fasa17-siap-gambar');
await panel(); await ada(1); await gambar('fasa17-baca-gambar'); { const [g] = await G(); semak('muat pada lebar kotak, dan tajam pada skrin 3x', g.w <= 330 && g.nw >= g.w * 3, JSON.stringify(g)); }
const klik = () => iphone.js("document.querySelector('#arahan .j-gambar img').click()"); await klik(); await jeda(200); { const [g] = await G(); semak('ketik untuk besarkan, dan ditatal dalam kotaknya sendiri', g.w === 600 && await iphone.js("(a=>a.scrollWidth<=a.clientWidth)(document.getElementById('arahan'))"), JSON.stringify(g)); } await gambar('fasa17-baca-gambar-besar'); await klik(); await jeda(200); semak('ketik lagi untuk kecilkan', (await G())[0].w <= 330); await tutup();

await siap('| Fail | Nota |\n|---|---|\n| [foto](bukti/foto.png) | 1600 x 1000 |\n\nTamat.'); await panel(); semak('foto besar dalam jadual: dikecilkan jadi JPEG', await ada(1) && (await G())[0].jenis === 'image/jpeg', JSON.stringify(await G())); await gambar('fasa17-baca-gambar-foto'); await tutup();
await siap(`![jahat](bukti/jahat.svg)\n\n![web](${L}/web.png)\n\n![pelayan](//127.0.0.1/kongsi/x.png)\n\n![palsu](bukti/palsu.png)\n\n![tiada](bukti/tiada.png)`); await panel();
semak('fail rosak atau tiada: diberitahu', await nampak(async () => { const t = await isi(); return t.includes('palsu.png tak dapat dibuka') && t.includes('tiada.png tak dapat dibuka'); }, 12_000)); semak('SVG jahat dan alamat luar tak menghubungi sesiapa', await ada(1) && (await jeda(800), !hubungi.length), hubungi.join()); await gambar('fasa17-gambar-gagal'); await tutup();

// ---------- Banyak gambar: ada had, dan tak diminta berulang kali ----------
await iphone.js("window.K=0;const a=WebSocket.prototype.send;WebSocket.prototype.send=function(d){K++;return a.call(this,d)};1"); await siap(Array.from({ length: 25 }, (_, i) => `[k${i}](bukti/k${i}.png)`).join(' ')); await panel(); semak('25 gambar: 8 yang pertama dipapar', await ada(8), (await G()).length);
const k0 = await iphone.js('K'); await jeda(2500); const k1 = await iphone.js('K'); semak('tiada permintaan berulang', k0 < 30 && k1 - k0 <= 2, `${k0}, kemudian ${k1 - k0} dalam 2.5 s`); await tutup();
await bersih(); await Promise.all(tahan); semak('semua muat pada satu skrin', !tak.length, tak.join(' ')); semak('log tiada nama fail', !/\.png|\.svg|bukti|projek-gambar/.test(log())); luar.close(); tamat();
