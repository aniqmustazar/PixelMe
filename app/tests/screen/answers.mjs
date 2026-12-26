// Jawapan AI pada iPhone tiruan: jadual, tajuk, senarai, pautan dan kod: node tests/screen/answers.mjs. Ujian ini tak pernah menekan Allow.
import { join } from 'node:path';
import { log, semak, tamat } from './base.mjs';
import { pautanQr } from './phone-base.mjs';
import { bersih, BUKTI, buka, gambar, helper, iphone, minta, nampak, peristiwa, tak, tekan, teks } from './phone-simulator.mjs';
const JADUAL = 'Lima nombor halaman dah dibaiki dalam [Laporan_Contoh_Akhir.docx](Kumpulan/Kerja%204/01_Laporan/Laporan_Contoh_Akhir.docx), dan tiada yang lain berubah.\n\n| Bahagian | Dulu | Kini |\n|---|---|---|\n| 2.0 Fasa A: Masalah dan cara penyelesaian | 5 | 4 |\n| 2.3 Dasar ciri | 6 | 5 |\n| 2.5 Contoh penuh bagi kes kedua | 8 | 7 |\n| 3.1 Sebab kaedah ini dipilih | 9 | 8 |\n| 3.3 Latihan dan cara memilih bilangan peringkat | 10 | 9 |';
const LEBAR = 'Perbandingan tiga pilihan:\n\n| Pilihan | Kelebihan | Kekurangan | Kos | Fail |\n|---|---|---|---|---|\n| SQLite | Satu fail sahaja, tiada pelayan, dan mudah disalin | Tak sesuai untuk ramai penulis serentak | Percuma | `src/simpanan/pangkalan-data-tempatan.ts` |\n| Postgres | Kuat dan boleh ramai pengguna | Perlu pelayan sendiri | RM40 sebulan | `infra/postgres/docker-compose.yml` |';
const CAMPUR = '## Borang dah dibaiki\nButang **Hantar** kini *menunggu* jawapan. Lihat `borang.ts` dan [panduan](https://contoh.com/a/b).\n\n### Apa yang berubah\n1. Semakan medan\n   - emel\n   - nombor telefon\n2. Ralat di bawah medan\n- [x] Ujian lulus\n- [ ] Semak pada iPhone\n\n> Nota: jangan padam draf.\n\n```\n┌────────┐     ┌──────────┐     ┌──────────────┐\n│ Borang │ ──▶ │ Semakan  │ ──▶ │ Pangkalan    │\n└────────┘     └──────────┘     └──────────────┘\n```\n<img src=x onerror="document.title=\'pecah\'"> kekal sebagai tulisan.';
const tahan = []; const siap = async (t) => { await peristiwa('claude-code', 'prompt', { tajuk: 'Baiki laporan' }); await nampak('Sedang fikir'); tahan.push(helper('claude', { hook_event_name: 'Stop', last_assistant_message: t })); await peristiwa('claude-code', 'siap', { teks: 'Siap.' }); await nampak('Nak betulkan'); };
const kira = (s) => iphone.js(`document.querySelectorAll('#arahan ${s}').length`), kotak = () => iphone.js("document.getElementById('arahan').innerText"), lebih = () => iphone.js("(a=>a.scrollWidth-a.clientWidth)(document.getElementById('arahan'))");
const saiz = (width, height) => iphone.hantar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: true });
await buka(await pautanQr(join(BUKTI, '../../out/qr-jawapan.png'))); await nampak('Disambung', 8000); await nampak('Pasang widget'); await tekan('Tutup: Pasang widget');

// ---------- Kad Siap ----------
await siap(JADUAL); semak('kad Siap: jadual sebenar', await nampak(async () => await kira('table') === 1) && await kira('td') === 15); await gambar('fasa17-siap-jadual');
semak('pautan fail jadi nama fail, dan tiada tanda mentah', (await kotak()).startsWith('Lima nombor halaman dah dibaiki dalam Laporan_Contoh_Akhir.docx, dan tiada') && !/[|[\]]|---|%20/.test(await kotak()), (await kotak()).slice(0, 90));
semak('lajur nombor sejajar di kanan', await iphone.js("(q=>q.length===10&&new Set(q.map((e,i)=>i%2+':'+Math.round(e.getBoundingClientRect().right))).size===2)([...document.querySelectorAll('#arahan td.kanan')])"));
semak('semuanya masih muat di bawah: kotak balas dan butang', /Hantar ke Claude Code/.test(await iphone.js("[...document.querySelectorAll('#papan button')].map(e=>e.getAttribute('aria-label')).join()")));

// ---------- Session Active ----------
const panel = async (n) => { await tekan('Tutup: Siap!'); await tekan('Session Active'); await tekan('Baiki laporan'); await nampak(`Jawapan ${n} daripada ${n}`); }, tutup = async () => { await tekan('Session Active'); await tekan('Session Active'); };
await panel(1); await gambar('fasa17-baca-jadual'); semak('jadual muat dalam lebar kotak', await lebih() <= 0); await saiz(320, 700); await new Promise((r) => setTimeout(r, 500)); semak('skrin 320 pt: masih muat', await lebih() <= 0, `${await lebih()}`); await saiz(390, 797); await tutup();
await siap(LEBAR); await panel(2); semak('jadual lebar: satu kad setiap baris, dengan nama lajur', await kira('table') === 0 && await kira('.j-kad') === 2 && (await kotak()).includes('Kos: RM40 sebulan') && await lebih() <= 0); await gambar('fasa17-baca-lebar');
await tekan('Lebih lama'); semak('Lebih lama: jadual pertama semula', await kira('table') === 1); await tekan('Lebih baru'); semak('Lebih baru', await kira('.j-kad') === 2); await tutup();
await siap(CAMPUR); await panel(3); { const x = await kotak(); semak('tajuk, senarai, kotak semak, petikan dan kod', await kira('.j-tajuk') === 2 && await kira('.j-item') === 6 && /1\. Semakan medan/.test(x) && /☑ Ujian lulus/.test(x) && await kira('blockquote') === 1 && !/[*`#]/.test(x), x.slice(0, 160)); }
semak('rajah teks ditatal ke tepi dalam kotaknya sendiri', await iphone.js("(e=>e.scrollWidth>e.clientWidth)(document.querySelector('#arahan pre'))") && await lebih() <= 0); semak('HTML daripada AI hanya tulisan', await kira('img') === 0 && await kira('a') === 0 && (await kotak()).includes('<img src=x') && await iphone.js("document.title!=='pecah'")); await gambar('fasa17-baca-campur');
await iphone.js("{const a=document.getElementById('arahan');a.scrollTop=a.scrollHeight;1}"); await gambar('fasa17-baca-campur-bawah'); await tutup();

// ---------- Allow kekal teks asal ----------
const h = helper('codex', minta('Bash', { command: 'echo "**a**" | grep `b` # | c |' })); await nampak('Perlukan Allow'); semak('arahan pada kad Allow kekal tepat seperti asalnya', (await teks()).includes('echo "**a**" | grep `b` # | c |')); await tekan('Tak'); await h;
await bersih(); await Promise.all(tahan); semak('semua muat pada satu skrin', !tak.length, tak.join(' ')); semak('log tiada isi', !/Laporan_Contoh|SQLite|Borang/.test(log())); tamat();
