// Rajah Mermaid dalam jawapan AI: dilukis oleh laptop, dipapar pada iPhone tiruan: node tests/screen/diagrams.mjs. Ujian ini tak pernah menekan Allow.
import { createServer } from 'node:http';
import { join } from 'node:path';
import { jeda, log, semak, tamat } from './base.mjs';
import { pautanQr } from './phone-base.mjs';
import { bersih, BUKTI, buka, gambar, helper, iphone, nampak, peristiwa, tak, tekan } from './phone-simulator.mjs';
const hubungi = []; const luar = createServer((q, r) => { hubungi.push(q.url); r.end(); }); await new Promise((s) => luar.listen(0, '127.0.0.1', s)); const L = `http://127.0.0.1:${luar.address().port}`;
const M = (k) => `\`\`\`mermaid\n${k}\n\`\`\``;
const ALIR = 'graph TD\n  A[Data disimpan pada satu peranti sahaja?] -->|Ya| B[SQLite]\n  A -->|Tidak| C[Bentuk data tetap?]\n  C -->|Ya| D[PostgreSQL]\n  C -->|Tidak| E[MongoDB]';
const JUJUKAN = 'sequenceDiagram\n  participant T as Telefon\n  participant R as Rumah\n  participant L as Laptop\n  T->>R: Minta rajah\n  R->>L: Minta rajah\n  L-->>T: Gambar';
const LEBAR = `graph LR\n  ${Array.from({ length: 7 }, (_, i) => `N${i}[Langkah nombor ${i + 1}] --> N${i + 1}[Langkah nombor ${i + 2}]`).join('\n  ')}`;
const JAHAT = [`%%{init: {"securityLevel":"loose","themeCSS":"@import url(${L}/css); .node { background: url(${L}/latar) }"}}%%\ngraph TD\n  A["<img src='${L}/gambar' onerror='fetch(&quot;${L}/skrip&quot;)'>Satu"] --> B[Dua]\n  click A href "javascript:fetch('${L}/klik')"`, `flowchart TD\n  A@{ img: "${L}/bentuk", label: "Gambar", w: 60, h: 60 } --> B[Dua]`];
const tahan = []; let n = 0;
const siap = async (t) => { await peristiwa('claude-code', 'prompt', { tajuk: 'Lukis rajah' }); await nampak('Sedang fikir'); tahan.push(helper('claude', { hook_event_name: 'Stop', last_assistant_message: t })); await peristiwa('claude-code', 'siap', { teks: 'Siap.' }); await nampak('Nak betulkan'); n++; };
const panel = async () => { await tekan('Tutup: Siap!'); await tekan('Session Active'); await tekan('Lukis rajah'); await nampak(`Jawapan ${n} daripada ${n}`); }, tutup = async () => { await tekan('Session Active'); await tekan('Session Active'); };
const G = () => iphone.js("[...document.querySelectorAll('#arahan .j-rajah img')].map(e=>({w:Math.round(e.offsetWidth),h:Math.round(e.offsetHeight),nw:e.naturalWidth,ada:e.complete&&e.naturalWidth>0}))"), ada = (k) => nampak(async () => { const g = await G(); return g.length === k && g.every((x) => x.ada); }, 12_000);
await buka(await pautanQr(join(BUKTI, '../../out/qr-rajah.png'))); await nampak('Disambung', 8000); await nampak('Pasang widget'); await tekan('Tutup: Pasang widget');

const t0 = Date.now(); await siap(`### Cara memilih\n\n${M(ALIR)}\n\nMula dengan **SQLite** kalau projek kecil.`); semak('kad Siap: rajah jadi gambar', await ada(1), `${Date.now() - t0} ms, ${JSON.stringify(await G())}`); await gambar('fasa17-siap-rajah');
semak('kod rajah tak lagi nampak, dan teks lain kekal', await iphone.js("(t=>!t.includes('graph TD')&&t.includes('Cara memilih')&&t.includes('Mula dengan SQLite'))(document.getElementById('arahan').innerText)")); await panel(); await ada(1); await gambar('fasa17-baca-rajah');
{ const [g] = await G(); semak('tajam pada skrin 3x', g.nw >= g.w * 2, JSON.stringify(g)); } await tutup();

// ---------- Dua rajah, dan kedudukan tatal kekal semasa gambar sampai ----------
await siap(`${M(JUJUKAN)}\n\n${M('pie title Masa\n  "Kod" : 60\n  "Ujian" : 40')}\n\n${M(LEBAR)}\n\nTamat.`); await panel(); semak('rajah jujukan, pai dan rajah lebar', await ada(3), JSON.stringify(await G())); await gambar('fasa17-baca-rajah-dua');
semak('rajah lebar ditatal dalam kotaknya sendiri', await iphone.js("(e=>e.scrollWidth>e.clientWidth+20)([...document.querySelectorAll('#arahan .j-rajah')].at(-1))") && await iphone.js("(a=>a.scrollWidth-a.clientWidth<=0)(document.getElementById('arahan'))"));
await iphone.js("{const a=document.getElementById('arahan');a.scrollTop=a.scrollHeight;1}"); await gambar('fasa17-baca-rajah-lebar'); await tutup();

// ---------- Rosak dan jahat ----------
await siap(`Rosak:\n${M('graph TD\n  A[belum ditutup --> ???')}`); await panel(); semak('rajah rosak: diberitahu, dan kodnya masih boleh dibaca', await nampak(() => iphone.js("(t=>t.includes('tak dapat dilukis')&&t.includes('belum ditutup'))(document.getElementById('arahan').innerText)"), 12_000)); await tutup();
await siap(JAHAT.map(M).join('\n\n')); await panel(); const jawab = () => iphone.js("document.querySelectorAll('#arahan .j-rajah, #arahan .j-nota').length"); semak('rajah jahat: selesai, dilukis atau ditolak', await nampak(async () => await jawab() === 2, 25_000)); await jeda(1000);
semak('rajah jahat tak menghubungi sesiapa', hubungi.length === 0, hubungi.join()); await gambar('fasa17-rajah-jahat'); await tutup();
await siap(M('graph TD\n  X[Selepas itu] --> Y[Masih boleh]')); await panel(); semak('rajah seterusnya masih dilukis', await ada(1)); await tutup();
await bersih(); await Promise.all(tahan); semak('semua muat pada satu skrin', !tak.length, tak.join(' ')); { const g = log().split('rajah gagal').length - 1; semak('rajah yang gagal tak dicuba berulang kali', g >= 1 && g <= 3, g); } semak('log tiada isi', !/graph|SQLite|Langkah|127\.0\.0\.1/.test(log())); luar.close(); tamat();
