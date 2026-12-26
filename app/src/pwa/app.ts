// App web PixelMe di Home Screen iPhone: satu skrin dengan kad, avatar dan senarai belum selesai.
import M from '../../data/sprite.json';
import type { DataSprite } from '../types.ts';
import { bahasa, bahasaLain, LALAI, semakBahasa, setBahasa, T, type PilihanBahasa, type Teks } from '../language.ts';
import { masa, NAMA_APP, potong } from '../brain/text.ts';
import { Pemain } from '../brain/player.ts';
import { Papan, sediaFon } from '../renderer/base.ts';
import { ukur, type Blok, type Helaian, type Kad } from '../phone/draw.ts';
import type { Balasan, KadTelefon, KeTelefon, MesejJawab, MesejKeadaan, SesiTelefon } from '../phone/messages.ts';
import { DUDUK, ikonKad, jam, lalu, skrinApp } from '../phone/screens.ts';
import { idBaru, rahsiaSah } from '../phone/crypto.ts';
import { jawapan as binaJawapan, type Rajah } from './markdown.ts';
import { Notis } from './notifications.ts';
import { Sambungan } from './connection.ts';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, data = M as unknown as DataSprite;
const skrin = el('skrin'), vv = window.visualViewport!, papan = el('papan'), medan = el<HTMLTextAreaElement>('medan'), kotakArahan = el('arahan'), kabur = el('kabur'), status = el('status'), p = new Papan(papan, true);
const hash = location.hash.slice(1), dalamWidget = hash[0] === 'w' && rahsiaSah(hash.slice(1)); // dibuka oleh skrip widget dalam Scriptable
const diHome = dalamWidget || (navigator as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;

// ---------- Keadaan ----------
let keadaan: MesejKeadaan | null = null, bezaMasa = 0;
/** Kad yang sedang dipapar, dan bila ia mula dipapar. */
let kini: KadTelefon | null = null, tukarKad = 0;
let utama = new URLSearchParams(location.search).get('i') ?? ''; // kad dari notifikasi, atau yang dibuka dari Sesi Aktif
/** Panel yang user buka sendiri di atas kad. `abai`: kad yang dah ada semasa ia dibuka. `masa`: jawapan yang sedang dibaca, 0 untuk yang terbaru. */
let panel: { jenis: 'widget' | 'sesi' | 'baca'; abai: string; sesi?: SesiTelefon; masa: number } | null = null;
/** Jawapan setiap sesi yang pernah dibuka, ikut id sesi. */
const balasan = new Map<string, Balasan[]>();
/** Kad Siap yang kotak tulisannya dibuka. Kad Siap lain ditunjuk dalam bacaan penuh. `masaKad`: jawapan yang sedang dibaca pada kad itu, 0 untuk yang terbaru. */
let tulis = '', masaKad = 0, diminta = '';
const rajah = new Map<string, { m: { t: 'rajah'; id: string; kod: string } | { t: 'gambar'; id: string; sesi: string; jalan: string }; g: Rajah | null }>(); let nomborRajah = 0;
const ditutup = new Set<string>(), draf = new Map<string, string>();
let pilih: number[] = [], jawapan: (number[] | string)[] = [], dibuka = false, habis = false;
let hantaran: { teks: Teks; kunci: boolean; jam: number } | null = null;
/** 0 belum ditekan, 1 menunggu, 2 Scriptable tak terbuka, 3 terbuka, 4 kod disalin. */
let skrip = '', cubaSkema = 0, salin: Teks | '' = ''; let bermula = Date.now();
const pemain = new Pemain(data, Date.now()), MENGHANTAR: Teks = 'Menghantar…', PUTUS: Teks = 'Laptop terputus. Jawapan belum dihantar.', /** u */ KOTAK = 126;

/** Bahasa yang dipilih pada telefon ini atau di laptop, yang mana lebih baru. */
let pilihanBahasa = LALAI;
function pakaiBahasa(b: PilihanBahasa): void { pilihanBahasa = b; setBahasa(b.kod); kabur.setAttribute('aria-label', T('Selesai menaip')); lukis(); }
function tukarBahasa(b: PilihanBahasa): void { localStorage.setItem('bahasa', JSON.stringify(b)); pakaiBahasa(b); }

const notis = new Notis(() => { hai(); lukis(); }, () => { if (!sibuk()) location.reload(); }), daftar = diHome ? notis.mula(!dalamWidget) : Promise.resolve();
const s = new Sambungan(dalamWidget ? hash.slice(1) : hash, dalamWidget, { pada: terima, hai: () => { hai(); for (const x of rajah.values()) if (!x.g) s.hantar(x.m); }, tukar: () => { if (!s.ada && hantaran?.teks === MENGHANTAR) beri(PUTUS, false); lukis(); } });
function hai(): void { s.hantar({ t: 'hai', langganan: notis.langganan }); }
/** Rajah dan gambar dalam satu jawapan. Laptop yang melukis, sebab kod daripada AI tak patut dijalankan dalam app yang memegang rahsia dan boleh menekan Allow. */
const ambilRajah = (sesi: string, teks: string) => (jenis: 'rajah' | 'gambar', isi: string): Rajah | null => {
  // Fail yang sama boleh bertukar isi antara dua jawapan, jadi gambar diingat bersama jawapannya.
  const kunci = jenis === 'rajah' ? isi : `${sesi}|${isi}|${teks}`; let x = rajah.get(kunci); if (x) return x.g;
  if (rajah.size >= 20) rajah.delete(rajah.keys().next().value!); const id = idBaru(); rajah.set(kunci, x = { m: jenis === 'rajah' ? { t: jenis, id, kod: isi } : { t: jenis, id, sesi, jalan: isi }, g: null }); s.hantar(x.m); return null; // tak bersambung: diminta semula bila laptop ada
};

function terima(m: KeTelefon): void {
  if (m.t === 'hasil') {
    if (!hantaran || m.id !== kini?.id) return;
    if (m.sebab === 'salah') return beri('Jawapan tak diterima. Cuba lagi.', false);
    if (m.sebab === 'dihantar') draf.delete(m.id);
    beri(m.sebab === 'dihantar' ? 'Dihantar.' : m.sebab === 'laptop' ? 'Jawab di laptop.' : 'Dah dijawab di laptop.', true); return;
  }
  if (m.t === 'balasan') { balasan.set(m.id, m.senarai); if (m.id === panel?.sesi?.id) panel.masa ||= m.senarai.at(-1)?.masa ?? 0; lukis(); return; }
  if (m.t === 'rajah') { for (const x of rajah.values()) if (x.m.id === m.id) { x.g = { url: m.png && `data:image/${m.png.startsWith('/9j/') ? 'jpeg' : 'png'};base64,${m.png}`, w: m.w, h: m.h }; nomborRajah++; siapSusun.clear(); lukis(); } return; }
  if (m.t !== 'keadaan') return;
  const b = semakBahasa(m.bahasa); if (b && b.pada > pilihanBahasa.pada) tukarBahasa(b); else if (b && b.pada < pilihanBahasa.pada) s.hantar({ t: 'bahasa', bahasa: pilihanBahasa }); // ditukar semasa terputus
  keadaan = m; bezaMasa = m.masa - Date.now();
  if (pemain.mod !== m.mod) pemain.tukarMod(Date.now()); pemain.setKeadaan(m.k, m.kad[0]?.jenis === 'siap');
  const ada = new Set(m.kad.map((k) => k.id)); for (const id of ditutup) if (!ada.has(id)) ditutup.delete(id);
  const dibaca = panel?.sesi && m.sesi?.find((x) => x.id === panel!.sesi!.id); if (dibaca && (dibaca.akhir !== panel!.sesi!.akhir || !balasan.has(dibaca.id))) { panel!.sesi = dibaca; s.hantar({ t: 'baca', id: dibaca.id }); }
  if (!dalamWidget) void daftar.then(() => notis.semak(m.kunciPush, m.kad.filter((k) => k.jenis === 'kebenaran' || k.jenis === 'jawapan' || k.jenis === 'plan').length));
  detik(); lukis();
}
/** Papar hasil pada kad semasa. Kad yang dah selesai diganti sendiri, kecuali ada teks user yang belum dihantar. */
function beri(teks: Teks, selesai: boolean): void {
  clearTimeout(hantaran?.jam); const kekal = !selesai || (teks !== 'Dihantar.' && teks !== MENGHANTAR && !!draf.get(kini?.id ?? ''));
  hantaran = { teks, kunci: selesai, jam: teks === MENGHANTAR ? window.setTimeout(() => beri(PUTUS, false), 9000) : kekal ? 0 : window.setTimeout(lepas, 1600) };
  status.textContent = T(teks); lukis();
}
function lepas(): void { clearTimeout(hantaran?.jam); hantaran = null; if (kini) ditutup.add(kini.id); kini = null; lukis(); }

const drafKini = () => draf.get(kini?.id ?? 'kod') ?? '';
/** User sedang mengisi kad ini, jadi jangan tukar kad di bawah jarinya. */
const sibuk = () => !!hantaran || document.activeElement === medan || !!drafKini() || !!pilih.length || !!jawapan.length || dibuka;
function pilihKad(): void {
  const semua = (keadaan?.kad ?? []).filter((k) => !ditutup.has(k.id)), lama = kini;
  if (kini && sibuk()) {
    const ada = semua.find((k) => k.id === kini!.id); if (ada) { kini = ada; return; }
    if (!hantaran) beri('Dah dijawab di laptop.', true); return;
  }
  kini = semua.find((k) => k.id === utama) ?? semua[0] ?? null;
  if (kini?.id !== lama?.id) { tukarKad = performance.now(); pilih = []; jawapan = []; dibuka = habis = false; masaKad = 0; }
  // Jawapan sampai selepas kad, jadi senarai diminta semula setiap kali sesi itu ada jawapan baru.
  const x = kini?.jenis === 'siap' ? keadaan?.sesi?.find((q) => q.id === kini!.sesi) : undefined, mahu = x ? `${x.id}|${x.akhir}` : ''; if (s.ada && mahu && mahu !== diminta) { diminta = mahu; s.hantar({ t: 'baca', id: x!.id }); }
}

// ---------- Panel ----------
function bukaPanel(jenis: 'widget' | 'sesi' | 'baca' | null, sesi?: SesiTelefon): void {
  medan.blur(); panel = jenis && { jenis, abai: kini?.id ?? '', masa: 0, ...(sesi ? { sesi } : {}) }; tukarKad = performance.now();
  if (sesi) s.hantar({ t: 'baca', id: sesi.id }); lukis();
}
/** Buka semula kad yang masih menunggu jawapan. */
function bukaKad(k: KadTelefon): void { ditutup.delete(k.id); utama = tulis = k.id; clearTimeout(hantaran?.jam); hantaran = null; kini = k; pilih = []; jawapan = []; dibuka = habis = false; bukaPanel(null); }

function hantar(buat: MesejJawab['buat'], teks = '', isi: MesejJawab['pilih'] = []): void {
  // Kad baru yang muncul tepat semasa jari menekan tak boleh terjawab.
  if (!kini || hantaran?.kunci || performance.now() - tukarKad < 700) return;
  if (!s.ada || !s.hantar({ t: 'jawab', id: kini.id, buat, teks, pilih: isi })) return beri(PUTUS, false);
  medan.blur(); beri(MENGHANTAR, true);
}
const hantarTeks = () => (drafKini().trim() ? hantar('teks', drafKini()) : medan.focus());
function hantarSoalan(): void {
  const k = kini!, teks = drafKini().trim(), isi = pilih.length ? pilih : teks; if (!isi.length) return medan.focus();
  const semua = [...jawapan, isi]; if (semua.length >= k.soalan.length) return hantar('pilih', '', semua);
  jawapan = semua; pilih = []; draf.delete(k.id); medan.value = ''; tukarKad = performance.now(); lukis();
}

// ---------- Kad ----------
interface Paparan { kad: Kad; tekan: Record<string, () => void>; /** Bacaan penuh: kotak teks yang besar. */ luas?: boolean; tertekan?: number[]; medan?: string; arahan?: string; /** Jawapan AI yang dah disusun. Tiada: `arahan` dipapar tepat seperti asalnya. */ nod?: HTMLElement }
const kotakUkur = document.createElement('div'); kotakUkur.className = 'ukur'; document.body.append(kotakUkur);
const siapSusun = new Map<string, { nod: HTMLElement; h: number }>();
/** Jawapan AI pada lebar kotak semasa. Diingat, sebab `lukis` dipanggil pada setiap bingkai. `h` dalam u. */
function susunJawapan(teks: string, lebar: number, sesi: string): { nod: HTMLElement; h: number } {
  const k = p.Z / p.sf, w = (lebar - 42) * k, kunci = `${bahasa()}|${w}|${sesi}|${teks}`; let x = siapSusun.get(kunci); if (x) return x;
  const { nod, tinggi } = binaJawapan(teks, w, kotakUkur, ambilRajah(sesi, teks)); x = { nod, h: Math.ceil(tinggi / k - 0.01) }; if (siapSusun.size > 20) siapSusun.clear(); siapSusun.set(kunci, x); return x;
}
/** Bacaan penuh: satu jawapan AI, dengan butang ke jawapan yang lain. */
function bacaPenuh(b: Balasan[], masa: number, sesi: string, lebar: number, pilih: (masa: number) => void): Pick<Paparan, 'tekan' | 'arahan' | 'nod'> & { blok: Blok[]; sumber: string } {
  const j = b.findIndex((q) => q.masa === masa), i = j < 0 ? b.length - 1 : j, y = b[i]!, { nod, h } = susunJawapan(y.teks, lebar, sesi), blok: Blok[] = [{ jenis: 'arahan', teks: y.teks, tinggi: h }], pergi = (n: number) => () => { pilih(b[n]!.masa); lukis(); };
  if (b.length > 1) blok.push({ jenis: 'pilih2', kiri: [null, T('Lebih lama')], kanan: [null, T('Lebih baru')], ...(i === 0 ? { padam: 'kiri' as const } : i === b.length - 1 ? { padam: 'kanan' as const } : {}) });
  return { blok, sumber: `${T('Jawapan {i} daripada {n}', { i: i + 1, n: b.length })} · ${jam(y.masa)}`, tekan: b.length > 1 ? { kiri: pergi(i - 1), kanan: pergi(i + 1) } : {}, arahan: y.teks, nod };
}
function kadApp(k: KadTelefon, lebar: number): Paparan {
  const app = NAMA_APP[k.app], tempoh = lalu(Date.now() + bezaMasa - k.sejak), mati = !!hantaran?.kunci || !s.ada, blok: Blok[] = [], tekan: Paparan['tekan'] = {}, teks = !!drafKini().trim();
  const kad: Kad = { ikon: ikonKad(k.jenis), tajuk: k.tajuk, isi: k.isi, sumber: '', blok }, hasil: Paparan = { kad, tekan }, jawab = k.boleh === 'jawab';
  if (k.jenis === 'kebenaran' || k.jenis === 'plan') {
    kad.sumber = [k.projek, k.tempat, tempoh].filter(Boolean).join(' · ');
    if (k.arahan) {
      // Allow hanya selepas seluruh arahan dah lalu di depan mata user.
      const w = lebar - 42, tinggi = ukur(p, k.arahan, 'f-arahan semua', w).h, panjang = tinggi > ukur(p, k.arahan, 'f-arahan', w).h, tutup = panjang && !dibuka;
      blok.push({ jenis: 'arahan', teks: k.arahan, ...(panjang && dibuka ? { tinggi: Math.min(KOTAK, tinggi) } : {}) });
      if (panjang && dibuka) { hasil.arahan = k.arahan; if (k.penuh && !habis) kad.sumber = T('Tatal sampai habis untuk benarkan.'); }
      if (jawab) blok.push(tutup ? { jenis: 'pilih2', kiri: [null, T('Buka')], kanan: ['tutup', T('Tak')], padam: mati }
        : k.penuh ? { jenis: 'pilih2', kiri: ['siap', T('Benarkan')], kanan: ['tutup', T('Tak')], padam: mati || (panjang && !habis && 'kiri') } : { jenis: 'butang', teks: T('Tak'), ikon: 'tutup', padam: mati });
      if (!k.penuh && !tutup) kad.sumber = T('Sebahagian ditutup, jadi benarkan hanya di laptop.');
      tekan['kiri'] = tutup ? () => { dibuka = true; tukarKad = performance.now(); lukis(); } : () => hantar('allow'); tekan['kanan'] = tekan['butang'] = () => hantar('tak');
    }
    if (jawab) { blok.push({ jenis: 'seksyen', teks: T('Tolak dan tulis sebab atau soalan') }, { jenis: 'medan', teks: '', padam: mati }); hasil.medan = T('Tulis di sini'); tekan['hantar'] = hantarTeks; }
  } else if (k.jenis === 'jawapan') {
    const q = jawab ? k.soalan[jawapan.length] : undefined;
    if (q) {
      kad.isi = jawapan.length ? q.teks : T('{app} tanya: {soalan}', { app, soalan: q.teks }); if (k.soalan.length > 1) kad.sumber = T('Soalan {i} daripada {n}', { i: jawapan.length + 1, n: k.soalan.length });
      if (q.pilihan.length) blok.push({ jenis: 'pilihan', senarai: q.pilihan.map((x) => [x.label, x.huraian]), pilih: hasil.tertekan = pilih });
      if (!mati) q.pilihan.forEach((_x, i) => { tekan[`pilihan${i}`] = () => { pilih = !q.banyak ? [i] : pilih.includes(i) ? pilih.filter((n) => n !== i) : [...pilih, i].sort((a, b) => a - b); lukis(); }; });
      blok.push({ jenis: 'medan', teks: '', padam: mati }); hasil.medan = q.pilihan.length ? T('Atau tulis jawapan sendiri') : T('Tulis jawapan'); tekan['hantar'] = hantarSoalan;
    } else kad.sumber = [k.projek, k.tempat, tempoh].filter(Boolean).join(' · ');
  } else {
    kad.sumber = [app, k.projek, k.jenis === 'siap' ? (k.tempoh === null ? '' : masa(k.tempoh)) : k.jenis === 'ralat' ? tempoh : masa(Date.now() + bezaMasa - k.sejak)].filter(Boolean).join(' · ');
    if (k.jenis === 'siap' && k.sesi && !(jawab && tulis === k.id)) {
      // Senarai dari laptop dipakai hanya kalau jawapan terakhirnya memang jawapan kad ini.
      const teks = k.jawapan || k.isi, b = balasan.get(k.sesi), { blok: isi, sumber, tekan: pergi, ...baca } = bacaPenuh(b?.at(-1)?.teks === teks ? b : [{ masa: k.sejak, teks }], masaKad, k.sesi, lebar, (m) => { masaKad = m; });
      kad.isi = ''; kad.sumber = `${app} · ${sumber}`; blok.push(...isi); Object.assign(tekan, pergi); Object.assign(hasil, baca, { luas: true });
      if (jawab) { blok.push({ jenis: 'butang', teks: T('Balas {app}', { app }), padam: !!hantaran?.kunci }); tekan['butang'] = () => { tulis = k.id; tukarKad = performance.now(); lukis(); }; }
    } else if (k.jawapan) { const j = susunJawapan(k.jawapan, lebar, k.sesi); kad.isi = ''; blok.push({ jenis: 'arahan', teks: k.jawapan, tinggi: Math.min(KOTAK, j.h) }); hasil.arahan = k.jawapan; hasil.nod = j.nod; }
    if (k.jenis === 'siap' && jawab && !hasil.luas) {
      if (k.sesi) { kad.penuh = true; tekan['penuh'] = () => { tulis = ''; tukarKad = performance.now(); medan.blur(); lukis(); }; }
      blok.push({ jenis: 'seksyen', teks: T('Nak betulkan atau tambah apa-apa?') }, { jenis: 'medan', baris: 2, teks: '' }, { jenis: 'butang', teks: T('Hantar ke {app}', { app }), ikon: 'hantar', padam: mati });
      hasil.medan = T('Tulis di sini'); tekan['butang'] = hantarTeks;
    }
  }
  if (k.jenis === 'siap' || k.jenis === 'ralat' || (hantaran?.kunci && hantaran.teks !== MENGHANTAR)) tekan['kepala'] = lepas;
  if (k.boleh === 'buka' && /^https:\/\/(claude\.ai|chatgpt\.com)\//.test(k.pautan)) { blok.push({ jenis: 'butang', teks: T('Buka di {app}', { app }) }); tekan['butang'] = () => { window.open(k.pautan, '_blank', 'noopener'); }; }
  const kata = hantaran?.teks ?? (jawab && !s.ada && (teks || pilih.length) ? PUTUS : k.boleh === 'laptop' ? 'Jawab di laptop.' : null); if (kata) blok.push({ jenis: 'seksyen', teks: T(kata) });
  return hasil;
}
const langkah = (ikon: Kad['ikon'], tajuk: string, isi: string, blok: Blok[], tekan: Paparan['tekan'], medan?: string): Paparan => ({ kad: { ikon, tajuk, isi, sumber: '', blok }, tekan, ...(medan ? { medan } : {}) });
/** Kad persediaan. Null: dah siap semuanya. */
function persediaan(): Paparan | null {
  const adaHasil = kini?.jenis === 'siap' || kini?.jenis === 'ralat';
  if (!diHome) return !rahsiaSah(hash) ? langkah('telefon', T('Sambung telefon'), T('Di laptop: klik kanan avatar, tekan Sambung telefon, dan imbas QR dengan kamera iPhone.'), [], {})
    : langkah('telefon', T('Tambah ke Home Screen'), T('Supaya notifikasi boleh masuk.'), [{ jenis: 'langkah', senarai: [T('Tekan ⋯, kemudian Share.'), T('Pilih Add to Home Screen.'), T('Buka PixelMe dari Home Screen.')] }, { jenis: 'butang', teks: T(salin || 'Salin kod sambungan') }], { butang: () => void navigator.clipboard.writeText(hash).then(() => { salin = 'Dah disalin'; lukis(); }) });
  if (!s.rahsia) return dalamWidget ? langkah('laptop_putus', T('Sambungan tamat'), T('Buka app PixelMe dan sambung semula.'), [], {})
    : langkah('telefon', s.tamat ? T('Sambungan tamat') : T('Sambung telefon'), T('Imbas QR baru di laptop, atau tampal kod sambungan di sini.'), [{ jenis: 'medan', teks: '' }, ...(salin ? [{ jenis: 'seksyen', teks: T(salin) } as const] : [])], { hantar: () => { if (s.guna(drafKini())) { draf.delete('kod'); medan.value = salin = ''; } else salin = 'Kod itu tak lengkap.'; lukis(); } }, T('Tampal kod'));
  if (dalamWidget || !keadaan) return null;
  if (notis.izin === 'default') return langkah('loceng', T('Hidupkan notifikasi'), T('PixelMe beritahu bila AI siap, atau bila AI perlukan anda.'), [{ jenis: 'butang', teks: T('Hidupkan notifikasi') }], { butang: () => void notis.minta() });
  if (notis.izin === 'denied' && !localStorage.getItem('notis')) return langkah('loceng', T('Notifikasi ditutup'), T('Hidupkan dalam Settings, Notifications, PixelMe.'), [{ jenis: 'butang', teks: T('Faham') }], { butang: () => { localStorage.setItem('notis', '1'); lukis(); } });
  return localStorage.getItem('widget') || adaHasil ? null : kadWidget(); // jawapan AI lebih penting daripada langkah widget
}
function kadWidget(): Paparan | null {
  if (!skrip) { void fetch('/pixelme.txt').then((r) => (r.ok ? r.text() : '')).then((t) => { if (t) { skrip = t; lukis(); } }, () => undefined); return null; }
  const sudah = () => { localStorage.setItem('widget', '1'); cubaSkema = 0; bukaPanel(null); }, kod = `${location.origin}/#${s.rahsia}`;
  return langkah('saiz', T('Pasang widget'), '', [{ jenis: 'langkah', senarai: [T('Pasang app percuma Scriptable dari App Store.'), T('Tekan Salin skrip. Dalam Scriptable, tekan +, dan tampal.'), T('Tukar nama skrip itu kepada PixelMe.'), T('Balik ke sini dan tekan Sambung.')] }, { jenis: 'pilih2', kiri: [null, T(salin || 'Salin skrip')], kanan: [null, cubaSkema === 2 ? T('Salin kod') : T('Sambung')] },
    ...(cubaSkema > 1 ? [{ jenis: 'seksyen', teks: [T('Tak terbuka? Salin kod, buka skrip itu.'), T('Tak jadi? Nama skrip mesti PixelMe.'), T('Dah disalin. Buka skrip itu sekarang.')][cubaSkema - 2]! } as const] : [])], {
    kepala: sudah, kiri: () => void navigator.clipboard.writeText(skrip).then(() => { salin = 'Dah disalin'; lukis(); }),
    kanan: () => {
      if (cubaSkema === 2) return void navigator.clipboard.writeText(kod).then(() => { cubaSkema = 4; lukis(); });
      // Kalau halaman ini masih di depan selepas 2.5 saat, iOS tak membuka Scriptable. Kalau ia terbuka pun, kita tak tahu sama ada skrip itu jumpa, jadi kad ini kekal sehingga user menutupnya.
      cubaSkema = 1; setTimeout(() => { if (cubaSkema === 1) { cubaSkema = 2; lukis(); } }, 2500); location.href = `scriptable:///run/PixelMe?rumah=${encodeURIComponent(location.origin)}&kod=${s.rahsia}`;
    },
  });
}

const KATA_SESI: Record<SesiTelefon['k'], Teks> = { fikir: 'sedang fikir', kerja: 'sedang buat', kebenaran: 'tunggu kebenaran', jawapan: 'tunggu jawapan', rehat: 'menunggu prompt' }, HAD_SESI = 7;
const namaSesi = (x: SesiTelefon, n: number) => potong(x.tajuk || x.projek || NAMA_APP[x.app], n);
function kadPanel(lebar: number): Paparan {
  const x = panel!.sesi, semua = keadaan?.sesi ?? [];
  if (panel!.jenis === 'widget') return kadWidget() ?? langkah('saiz', T('Pasang widget'), T('Memuatkan…'), [], { kepala: () => bukaPanel(null) });
  if (!x) return {
    kad: { ikon: 'senarai', tajuk: T('Sesi Aktif'), isi: semua.length ? '' : T('Tiada sesi Claude Code atau Codex yang terbuka.'), sumber: semua.length ? T('Ketik sesi untuk baca jawapan AI.') : '', blok: [
      ...(semua.length ? [{ jenis: 'pilihan', senarai: semua.slice(0, HAD_SESI).map((q): [string, string] => [namaSesi(q, 30), [NAMA_APP[q.app], q.tajuk ? potong(q.projek, 16) : '', T(KATA_SESI[q.k])].filter(Boolean).join(' · ')]) } as const] : []),
      ...(semua.length > HAD_SESI ? [{ jenis: 'seksyen', teks: T('dan {n} sesi lama lagi', { n: semua.length - HAD_SESI }) } as const] : [])] },
    tekan: { kepala: () => bukaPanel(null), ...Object.fromEntries(semua.slice(0, HAD_SESI).map((q, i) => [`pilihan${i}`, () => bukaPanel('baca', q)])) },
  };
  const b = balasan.get(x.id), { blok, sumber, tekan: pergi, ...baca } = b?.length ? bacaPenuh(b, panel!.masa, x.id, lebar, (m) => { panel!.masa = m; }) : { blok: [] as Blok[], sumber: '', tekan: {} }, tekan: Paparan['tekan'] = { kepala: () => bukaPanel('sesi'), ...pergi };
  const tunggu = hantaran?.kunci ? undefined : keadaan?.kad.find((k) => k.sesi === x.id && k.boleh === 'jawab');
  if (tunggu) { blok.push({ jenis: 'butang', teks: tunggu.jenis === 'siap' ? T('Balas {app}', { app: NAMA_APP[x.app] }) : T('Buka permintaan AI') }); tekan['butang'] = () => bukaKad(tunggu); }
  return { kad: { ikon: 'senarai', tajuk: namaSesi(x, 24), isi: b?.length ? '' : !b ? (s.ada ? T('Memuatkan…') : T('Laptop terputus.')) : T('Belum ada jawapan. Jawapan disimpan di sini setiap kali AI siap.'), sumber, blok }, tekan, luas: true, ...baca };
}

// ---------- Lukis ----------
let helaian: Helaian | null = null, kunciLukis = '', terbukaAkhir = '', /** Kotak yang ditatal ialah arahan pada kad, bukan jawapan dalam panel. */ arahanKad = false;
const inset = document.createElement('div'); inset.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top)'; document.body.append(inset);
/** Tinggi skrin tanpa papan kekunci, bagi lebar semasa. */
let penuhPt = 0, lebarPt = 0, siapTaip = -1e9;
const menaip = () => document.activeElement === medan && !medan.hidden && !medan.disabled;
/** Papan kekunci terbuka, atau masih turun. Susun atur di belakang tak ikut mengecil. */
const terlindung = () => menaip() || performance.now() - siapTaip < 600;
function ruang(lebar: number): number {
  const h = Math.round(vv.height * vv.scale); if (lebar !== lebarPt) { lebarPt = lebar; penuhPt = 0; } penuhPt = Math.max(penuhPt, h); return terlindung() ? penuhPt : h;
}
/** Letak medan: di tempatnya pada kad, atau timbul besar di atas papan kekunci. `atas` dalam pt. Bar iOS di atas papan kekunci mungkin tak dikira, jadi guna separuh atas skrin sahaja. */
let tempatMedan: Record<string, string> = {}, atasMedan = 0;
function letakMedan(): void {
  const t = menaip(); if (kabur.hidden === t) { kabur.hidden = !t; papan.inert = kotakArahan.inert = t; skrin.classList.toggle('timbul', t); }
  Object.assign(medan.style, t ? { left: '16px', width: `${lebarPt - 32}px`, top: `${vv.offsetTop + atasMedan}px`, height: `${Math.max(60, Math.min(vv.height * vv.scale, Math.floor(penuhPt * 0.53)) - atasMedan - 10)}px` } : tempatMedan);
}
/** iOS menolak halaman ke atas bila papan kekunci keluar, dan membenarkannya ditarik lagi. Letak semula skrin pada bahagian yang nampak. Dipanggil pada setiap bingkai, sebab iOS tak selalu memberitahu bila papan kekunci ditutup. */
let lekatPt = 0;
function lekat(): void {
  if (vv.scale > 1.01) return; // user sedang mengezum
  if (scrollX || scrollY) scrollTo(0, 0); const y = Math.round(vv.offsetTop); if (y !== lekatPt) { lekatPt = y; skrin.style.top = `${y}px`; }
}
function lukis(): void {
  if (!helaian) return; lekat();
  p.sf = devicePixelRatio; if (p.Z === 1) p.mula(4, 4, devicePixelRatio)();
  const k = p.Z / p.sf, lebar = document.documentElement.clientWidth, L = Math.floor(lebar / k), nampak = ruang(lebar), H = nampak / k, inset0 = parseFloat(getComputedStyle(inset).paddingTop) / k - 23.5, atas = dalamWidget ? Math.max(0, inset0) : inset0;
  atasMedan = (atas + (dalamWidget ? 48 : 26)) * k; letakMedan();
  pilihKad(); const sedia = persediaan(), perlu = kini && (kini.jenis === 'kebenaran' || kini.jenis === 'jawapan' || kini.jenis === 'plan');
  if (!s.rahsia) panel = null;
  // Permintaan baru lebih penting daripada panel. Panel kembali selepas ia dijawab.
  const dipanel = panel && !(perlu && kini!.id !== panel.abai) ? kadPanel(L) : null, guna = !dipanel && !(sedia && (!perlu || !s.rahsia)) && !!kini;
  const x = dipanel ?? (sedia && (!perlu || !s.rahsia) ? sedia : kini ? kadApp(kini, L) : !keadaan && !s.ada && Date.now() - bermula > 5000 ? langkah('laptop_putus', T('Laptop terputus'), s.sejak ? T('Kali terakhir disambung {jam}.', { jam: jam(s.sejak) }) : T('Hidupkan laptop dan buka PixelMe.'), [], {}) : null); if (x?.tekan['kepala']) x.kad.tutup = true;
  const sambung = !diHome || !s.rahsia ? null : keadaan?.senarai ?? null;
  const a = pemain.frame, kunciBaru = JSON.stringify([bahasa(), x?.kad, nomborRajah, x?.medan, sambung, keadaan?.sesi?.length, s.ada, hantaran?.kunci, L, H, atas, a.mod, DUDUK.has(a.nama), x && Object.keys(x.tekan)]);
  if (kunciBaru === kunciLukis) return; kunciLukis = kunciBaru;
  let adaMedan = false, adaArahan = false;
  const kotak = (ex: number, ey: number, w: number, h: number) => ({ left: `${ex * k}px`, top: `${ey * k}px`, width: `${w * k}px`, height: `${h * k}px` });
  const isi = (tinggi: number) => {
    const siap = p.mula(lebar, tinggi * k, devicePixelRatio);
    const t = skrinApp(p, helaian!, {
      kad: x?.kad ?? null, senarai: sambung, ada: s.ada, a, bingkai: () => pemain.frame, lebar: L, tinggi, atas, anjak: x?.kad.blok?.length ? 0 : 26,
      ...(sambung ? { sesi: keadaan?.sesi?.length ?? 0, widget: !dalamWidget } : {}), suis: !dalamWidget && (!!sambung || !diHome || !s.rahsia), luas: !!x?.luas, scriptable: dalamWidget,
      sentuh: (n, ex, ey, w, h) => {
        if (n === 'medan') { adaMedan = true; tempatMedan = kotak(ex, ey, w, h); return; }
        if (n === 'arahan') { adaArahan = true; Object.assign(kotakArahan.style, kotak(ex, ey, w, h)); return; }
        if (n === 'bahasa') { p.butang(T('Bahasa Inggeris'), ex, ey, w, h, () => { const b = bahasaLain(pilihanBahasa); s.hantar({ t: 'bahasa', bahasa: b }); tukarBahasa(b); }, { id: n, suis: bahasa() === 'en' }); return; }
        if (n === 'widget' || n === 'sesi') { const e = p.butang(n === 'sesi' ? T('Sesi Aktif') : 'Widget', ex, ey, w, h, () => bukaPanel(dipanel && panel?.jenis === n ? null : n), { id: n }); e.setAttribute('aria-expanded', String(!!dipanel && (panel!.jenis === n || (n === 'sesi' && panel!.jenis === 'baca')))); return; }
        const f = x!.tekan[n]; if (!f) return;
        const b = x!.kad.blok?.find((q) => (n === 'butang' ? q.jenis === 'butang' : q.jenis === 'pilih2')), pilihan = x!.kad.blok?.find((q) => q.jenis === 'pilihan'), i = Number(n.slice(7));
        const label = n === 'kepala' ? T('Tutup: {tajuk}', { tajuk: x!.kad.tajuk }) : n === 'penuh' ? T('Baca skrin penuh') : n === 'hantar' ? T('Hantar') : n.startsWith('pilihan') ? (pilihan?.jenis === 'pilihan' ? String([pilihan.senarai[i]].flat()[0]) : n) : b?.jenis === 'pilih2' ? (n === 'kiri' ? b.kiri : b.kanan)[1] : b?.jenis === 'butang' ? b.teks : n;
        const e = p.butang(label, ex, ey, w, h, () => x!.tekan[n]!(), { id: n }); if (n.startsWith('pilihan') && !dipanel) e.setAttribute('aria-pressed', String(!!x!.tertekan?.includes(i)));
      },
    });
    siap(); return t;
  };
  const perluTinggi = isi(H), penuh = perluTinggi > H + 0.01 ? Math.ceil(perluTinggi) : H; if (penuh > H) isi(penuh); papan.style.height = `${penuh * k}px`; skrin.style.height = `${nampak}px`;
  medan.hidden = !adaMedan; kotakArahan.hidden = !adaArahan;
  if (adaMedan) { medan.placeholder = x!.medan ?? ''; medan.setAttribute('aria-label', x!.medan ?? ''); medan.disabled = !!hantaran?.kunci; const v = drafKini(); if (medan.value !== v) medan.value = v; }
  letakMedan();
  arahanKad = adaArahan && guna; const kunciKotak = `${guna ? kini!.id : 'panel'}|${x?.nod?.style.width ?? ''}|${x?.arahan ?? ''}`;
  // Rajah yang baru sampai menukar isi kotak yang sama, jadi kedudukan tatal dikekalkan.
  if (adaArahan && (terbukaAkhir !== kunciKotak || (x!.nod && kotakArahan.firstChild !== x!.nod))) { const y = terbukaAkhir === kunciKotak ? kotakArahan.scrollTop : 0; terbukaAkhir = kunciKotak; kotakArahan.className = x!.nod ? 'f-isi' : 'f-arahan'; kotakArahan.replaceChildren(x!.nod ?? x!.arahan!); kotakArahan.scrollTop = y; }
  if (!adaArahan) terbukaAkhir = '';
  semakHabis();
}
/** Allow bagi arahan panjang hanya selepas baris terakhir betul-betul nampak pada skrin ini, bukan di belakang papan kekunci. */
function semakHabis(): void { if (arahanKad && !habis && !terlindung() && kotakArahan.scrollTop + kotakArahan.clientHeight >= kotakArahan.scrollHeight - 6) { habis = true; lukis(); } }
medan.addEventListener('input', () => { draf.set(kini?.id ?? 'kod', medan.value); if (medan.value.trim()) pilih = []; lukis(); });
medan.addEventListener('focus', lukis);
medan.addEventListener('blur', () => { siapTaip = performance.now(); lukis(); setTimeout(() => { lukis(); semakHabis(); }, 650); });
// Ketik di luar kotak sama seperti tick pada papan kekunci. Ketikan itu tak boleh sampai kepada Allow di belakangnya.
kabur.addEventListener('mousedown', (e) => e.preventDefault()); kabur.addEventListener('click', () => { tukarKad = performance.now(); medan.blur(); });
kotakArahan.addEventListener('scroll', semakHabis, { passive: true });

let jamBingkai = 0;
function detik(): void {
  clearTimeout(jamBingkai); if (document.hidden || !helaian) return; // tersorok: jangan guna bateri
  const t = Date.now(), n = pemain.detik(t); lukis(); p.cat(); jamBingkai = window.setTimeout(detik, Math.max(16, n - Date.now()));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && (cubaSkema === 1 || cubaSkema === 2)) cubaSkema = 3; if (!document.hidden) { bermula = Math.max(bermula, Date.now() - 3000); detik(); } });
for (const x of [window, vv]) for (const n of ['resize', 'scroll']) x.addEventListener(n, () => lukis());
// iOS boleh membuka app yang sama dengan pautan baru: QR lain, atau kad dari notifikasi.
addEventListener('hashchange', () => location.reload());

try { pakaiBahasa(semakBahasa(JSON.parse(localStorage.getItem('bahasa') ?? 'null')) ?? LALAI); } catch { /* rosak: kekal Bahasa Melayu */ }
if (diHome) s.mula(); // serentak dengan fon dan gambar
const [gambar] = await Promise.all([Promise.all(Object.entries(data.helaian).map(async ([id, x]) => [id, await createImageBitmap(await (await fetch(encodeURIComponent(x.fail))).blob())] as const)), sediaFon()]);
helaian = Object.fromEntries(gambar);
if (diHome) { void daftar.then(lukis); setTimeout(lukis, 5100); setInterval(lukis, 15_000); }
detik(); lukis();
