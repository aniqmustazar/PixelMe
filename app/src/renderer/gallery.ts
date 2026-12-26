// Pembangunan sahaja: semua keadaan UI pada koordinat yang sama dengan gambar rujukan UI (piksel rujukan / 3 = u).
import M from '../../data/sprite.json';
import { selAvatar, zUI } from '../../data/drawing.js';
import type { DataSprite, Mod, NamaAnimasi, Notifikasi, PaparBubble } from '../types.ts';
import { SUIS } from '../types.ts';
import { KUMPULAN, susunBubble } from '../layout.ts';
import { Papan, sediaFon } from './base.ts';
import { lukisBubble, saizBubble } from './draw-bubble.ts';
import { lukisPanel } from './draw-panel.ts';
import type { DataPanel } from '../messages.ts';

const data = M as unknown as DataSprite, sf = devicePixelRatio, Z = zUI(sf), p = new Papan(document.body);
await sediaFon();
const helaian = Object.fromEntries(await Promise.all(Object.entries(data.helaian).map(async ([id, h]) => [id, await createImageBitmap(await (await fetch(encodeURIComponent(h.fail))).blob())] as const)));
const siap = p.mula(2000 / 3 * Z / sf, 1745 / 3 * Z / sf, sf), tiada = () => undefined;
document.body.style.background = '#E6EBF6';
p.segi('#1C1D2A', 456, 206, 200, 210);

const avatar = (mod: Mod, nama: NamaAnimasi, f: number, x: number, y: number) => p.gambar(selAvatar(helaian, data, mod, nama, f), x, y);
function bubble(b: Omit<PaparBubble, 'id' | 'mini'> | null, x: number, y: number, jumlah: number, o: { mod?: Mod; mini?: boolean; atas?: boolean; kanan?: boolean; butang?: boolean } = {}): void {
  const isi = b && { ...b, id: 'g', mini: !!o.mini }, ukuran = isi && saizBubble(isi, sf);
  const s = susunBubble({ sf, Za: Z, avatar: { x: 0, y: 0 }, kawasan: { x: o.kanan ? 0 : -9e3, y: o.atas ? 0 : -9e3, w: 18e3, h: 18e3 }, kumpulan: KUMPULAN[o.mod ?? 'solo'] }, ukuran, !!o.butang)!;
  p.asal = { x: x * Z + Math.round(s.tetingkap.x * sf), y: y * Z + Math.round(s.tetingkap.y * sf) };
  lukisBubble(p, s, isi, ukuran, jumlah, { bubble: tiada, hamburger: tiada, sesi: tiada, izin: tiada }); p.asal = { x: 0, y: 0 };
}
function panel(d: DataPanel, x: number, y: number): void { p.asal = { x: x * Z, y: y * Z }; lukisPanel(p, d, tiada); p.asal = { x: 0, y: 0 }; }

avatar('solo', 'berdiri', 0, 14, 103); bubble({ jenis: 'siap', tajuk: 'Siap!', isi: 'Borang log masuk dah dibaiki dan 12 ujian lulus.', sumber: 'Claude Code · projek-web · 4 min' }, 14, 103, 2);
avatar('solo', 'berdiri', 2, 178, 103); bubble({ jenis: 'kebenaran', tajuk: 'Perlukan kebenaran', isi: 'Claude Code nak jalankan arahan: npm install', sumber: 'projek-web · luluskan di terminal' }, 178, 103, 1);
avatar('couple', 'berdiri', 0, 342, 103); bubble({ jenis: 'jawapan', tajuk: 'Perlukan jawapan', isi: 'Codex tanya: nak guna tema cerah atau gelap?', sumber: 'Codex · portfolio' }, 342, 103, 3, { mod: 'couple' });
avatar('solo', 'berdiri', 1, 502, 103); bubble({ jenis: 'siap', tajuk: 'Siap!', isi: '', sumber: '' }, 502, 103, 0, { mini: true });
panel({ jenis: 'senarai', senarai: { jumlah: 3, baris: [
  { ikon: 'kerja', tajuk: 'Baiki borang log masuk', keterangan: 'Claude Code · sedang buat · 4 min' }, { ikon: 'kebenaran', tajuk: 'Pasang pakej npm', keterangan: 'Codex · tunggu kebenaran' }, { ikon: 'fikir', tajuk: 'Ringkaskan nota minggu 10', keterangan: 'ChatGPT · sedang fikir' }] } }, 12, 228);
panel({ jenis: 'senarai', senarai: { jumlah: 0, baris: [] } }, 12, 326);
panel({ jenis: 'menu', mod: 'solo', saiz: 'S' }, 164, 228);
panel({ jenis: 'tetapan', tetapan: { munculSendiri: true, notifikasi: { ...Object.fromEntries(SUIS.map((s) => [s, true])), chatgpt: false } as Notifikasi } }, 306, 228);
avatar('solo', 'taip', 1, 476, 230); bubble(null, 476, 230, 3, { butang: true });
avatar('couple', 'fikir', 3, 476, 324);
avatar('solo', 'berdiri', 0, 440, 452); bubble({ jenis: 'ralat', tajuk: 'Ada ralat', isi: 'Had penggunaan dah sampai. Cuba lagi nanti.', sumber: 'Claude Code · projek-web' }, 440, 452, 1, { atas: true, kanan: true });
// Kes tambahan yang tiada dalam rujukan: mod solo, teks panjang, senarai penuh, 99+.
if (location.hash === '#lebih') {
  const lagi = p.mula(2000 / 3 * Z / sf, 1745 / 3 * Z / sf, sf), panjang = 'Teks yang sangat panjang untuk menguji pemotongan baris supaya tak melimpah keluar dari bingkai '.repeat(3);
  bubble({ jenis: 'siap', tajuk: 'Siap!', isi: panjang, sumber: 'Claude Code · nama-projek-yang-sangat-panjang-sekali · 1 j 12 min' }, 15, 103, 120);
  bubble({ jenis: 'ralat', tajuk: 'Ada ralat', isi: 'Ok.', sumber: 'Codex' }, 220, 103, 10);
  bubble({ jenis: 'jawapan', tajuk: 'Perlukan jawapan', isi: 'x'.repeat(200), sumber: '' }, 343, 103, 0);
  panel({ jenis: 'menu', mod: 'couple', saiz: 'B' }, 164, 228);
  panel({ jenis: 'senarai', senarai: { jumlah: 9, baris: Array.from({ length: 6 }, (_, i) => ({ ikon: (['jawapan', 'kebenaran', 'fikir', 'kerja'] as const)[i % 4]!, tajuk: panjang, keterangan: 'Claude Code · sedang buat · 1 j 12 min' })) } }, 12, 228);
  lagi();
} else siap();
if (location.hash === '#piksel') for (const e of document.querySelectorAll('span')) e.style.display = 'none';
document.title = 'sedia';
