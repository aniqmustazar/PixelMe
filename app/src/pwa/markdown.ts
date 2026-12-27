// Jawapan AI dalam bentuk yang senang dibaca: jadual, tajuk, senarai, pautan dan kod. Apa yang tak dikenali kekal sebagai teks, jadi isinya tak hilang.
// Hanya elemen dan teks yang dibina di sini. HTML daripada AI dipapar sebagai tulisan, dan hanya pautan web boleh ditekan. Nama laman sebenar sentiasa nampak, sebab label ditulis oleh AI.
import { gambarLokal } from '../phone/messages.ts';
import { T } from '../language.ts';
/** `fail`: pautan ke fail gambar pada laptop. `url`: laman web. */
export type Isi = (string | { g: 'tebal' | 'condong' | 'potong' | 'kod' | 'pautan'; isi: Isi; fail?: string; url?: string })[];
export interface Jadual { j: 'jadual'; kepala: Isi[]; baris: Isi[][]; kanan: boolean[] }
export type Blok = { j: 'teks'; isi: Isi } | { j: 'tajuk'; aras: number; isi: Isi } | { j: 'item'; aras: number; tanda: string; isi: Isi } | { j: 'petikan'; isi: Blok[] } | { j: 'kod'; bahasa: string; teks: string } | { j: 'garis' } | Jadual;

const DALAM = 5; // had sarang, supaya teks yang pelik tak membina pokok yang sangat dalam
const POLA = /(?<!`)(?<pagar>`+)(?!`)(?<kod>[\s\S]+?)(?<!`)\k<pagar>(?!`)|(?<gambar>!?)\[(?<label>(?:[^[\]]|\[[^[\]]*\])*)\]\((?<url>[^()\n]*(?:\([^()\n]*\)[^()\n]*)*)\)|\*\*(?=\S)(?<tebal>[\s\S]*?\S)\*\*(?!\*)|(?<!\w)__(?=\S)(?<tebal2>[\s\S]*?\S)__(?!\w)|~~(?=\S)(?<potong>[\s\S]*?\S)~~|(?<![\w*])\*(?=[^\s*])(?<condong>[^*\n]*[^\s*])\*(?![\w*])|(?<!\w)_(?=[^\s_])(?<condong2>[^_\n]*[^\s_])_(?!\w)|\\(?<lari>[*_`|[\]#~<>])|(?<baris><br\s*\/?>)|<(?<sudut>https?:\/\/[^\s<>]+)>|(?<telus>https?:\/\/[^\s<>`\"']+)/gi;

/** Null kalau bukan laman web, atau kalau ada nama pengguna yang boleh menyamar sebagai laman lain. */
function laman(u: string): URL | null { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && !x.username && !x.password ? x : null; } catch { return null; } }
/** Nama laman sebenar di belakang tulisan yang tak bermula dengannya, supaya pautan tak boleh menyamar. */
const sebenar = (tulisan: string, w: URL): Isi => (tulisan.toLowerCase().replace(/^https?:\/\//, '').split(/[/?#\s]/)[0] === w.host ? [] : [` (${w.host})`]);
/** Pautan tak boleh duduk di dalam pautan lain. */
const tanpaPautan = (x: Isi): Isi => x.flatMap((q): Isi => (typeof q === 'string' ? [q] : q.g === 'pautan' ? tanpaPautan(q.isi) : [{ ...q, isi: tanpaPautan(q.isi) }]));
function pautan(gambar: boolean, label: string, url: string, n: number): Isi {
  const u = url.trim().replace(/\s+"[^"]*"$/, '').replace(/^<|>$/g, ''), nama = label.trim() || u.split(/[\\/]/).at(-1)!, w = laman(u);
  return [...(gambar ? [`${T('Gambar')}: `] : []), { g: 'pautan', isi: tanpaPautan(baris(nama, n + 1)), ...(gambarLokal(u) ? { fail: u } : {}), ...(w ? { url: w.href } : {}) }, ...(w ? sebenar(nama, w) : [])];
}
/** Alamat yang ditulis terus. Tanda baca di hujung ialah sebahagian daripada ayat, kecuali kurungan yang dibuka dalam alamat itu. */
function telus(s: string): Isi {
  let u = s; while (/[.,;:!?*_~\]}…]$/.test(u) || (u.endsWith(')') && u.split(')').length > u.split('(').length)) u = u.slice(0, -1);
  const w = laman(u); return w ? [{ g: 'pautan', isi: [u], url: w.href }, ...sebenar(u, w), ...(u === s ? [] : [s.slice(u.length)])] : [s];
}
export function baris(s: string, n = 0): Isi {
  const o: Isi = []; let i = 0; if (n > DALAM) return [s];
  for (const m of s.matchAll(POLA)) {
    const g = m.groups!, tebal = g['tebal'] ?? g['tebal2'], condong = g['condong'] ?? g['condong2']; if (m.index > i) o.push(s.slice(i, m.index)); i = m.index + m[0].length;
    if (g['kod'] !== undefined) o.push({ g: 'kod', isi: [g['kod'].replace(/^ (.*\S.*) $/, '$1')] });
    else if (g['url'] !== undefined) o.push(...pautan(!!g['gambar'], g['label'] ?? '', g['url'], n));
    else if (g['sudut'] ?? g['telus']) o.push(...telus((g['sudut'] ?? g['telus'])!));
    else if (tebal !== undefined) o.push({ g: 'tebal', isi: baris(tebal, n + 1) });
    else if (condong !== undefined) o.push({ g: 'condong', isi: baris(condong, n + 1) });
    else if (g['potong'] !== undefined) o.push({ g: 'potong', isi: baris(g['potong'], n + 1) });
    else o.push(g['lari'] ?? '\n');
  }
  if (i < s.length) o.push(s.slice(i)); return o;
}

const PAGAR = /^(\s*)(`{3,}|~{3,})\s*([\w+-]*)[^`]*$/, TAJUK = /^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/, GARIS = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/, PETIKAN = /^\s*>\s?(.*)$/, ITEM = /^(\s*)([-*+•]|\d{1,9}[.)])\s+(.*)$/, PISAH = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/, NOMBOR = /^[-+−]?(?:RM|[$€£])?\s*\d[\d.,\s]*(?:%|x|ms|s|MB|KB|GB)?$|^[-–—]?$/i;
const sel = (s: string) => s.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((x) => x.trim().replaceAll('\\|', '|'));
const adaJadual = (b: string[], i: number) => b[i]!.includes('|') && PISAH.test(b[i + 1] ?? '') && b[i + 1]!.includes('-') && sel(b[i]!).length === sel(b[i + 1]!).length;
const mulaBlok = (b: string[], i: number) => [PAGAR, TAJUK, GARIS, PETIKAN, ITEM].some((r) => r.test(b[i]!)) || adaJadual(b, i);

export function hurai(teks: string, n = 0): Blok[] {
  const b = teks.split('\n'), o: Blok[] = [], inden: number[] = []; let i = 0, m: RegExpExecArray | null;
  while (i < b.length) {
    const s = b[i]!; if (!s.trim()) { i++; continue; }
    if ((m = PAGAR.exec(s))) {
      const tutup = new RegExp(`^\\s*${m[2]![0]}{${m[2]!.length},}\\s*$`), kiri = new RegExp(`^\\s{0,${m[1]!.length}}`), k: string[] = []; i++;
      while (i < b.length && !tutup.test(b[i]!)) k.push(b[i++]!.replace(kiri, '')); i++; o.push({ j: 'kod', bahasa: m[3]!.toLowerCase(), teks: k.join('\n') });
    } else if ((m = TAJUK.exec(s))) { o.push({ j: 'tajuk', aras: m[1]!.length, isi: baris(m[2]!) }); i++; }
    else if (adaJadual(b, i)) {
      const kepala = sel(s), arah = sel(b[i + 1]!), isi: string[][] = []; i += 2;
      // Sel yang lebih dicantum ke sel akhir, dan yang kurang dikosongkan, supaya tiada isi yang hilang.
      while (i < b.length && b[i]!.includes('|')) { const x = sel(b[i++]!), l = kepala.length; isi.push(Array.from({ length: l }, (_, j) => (j === l - 1 ? x.slice(j).join(' | ') : x[j] ?? ''))); }
      o.push({ j: 'jadual', kepala: kepala.map((x) => baris(x)), baris: isi.map((r) => r.map((x) => baris(x))), kanan: kepala.map((_, j) => /^:?-+:$/.test(arah[j]!) && !arah[j]!.startsWith(':') || (!arah[j]!.includes(':') && isi.length > 0 && isi.some((r) => r[j]) && isi.every((r) => NOMBOR.test(r[j]!.replace(/[*`]/g, ''))))) });
    } else if (GARIS.test(s)) { o.push({ j: 'garis' }); i++; }
    else if (n < DALAM && PETIKAN.test(s)) { const k: string[] = []; while (i < b.length && (m = PETIKAN.exec(b[i]!))) { k.push(m[1]!); i++; } o.push({ j: 'petikan', isi: hurai(k.join('\n'), n + 1) }); }
    else if ((m = ITEM.exec(s))) {
      const kiri = m[1]!.replace(/\t/g, '    ').length, k = [m[3]!]; while (inden.length && kiri < inden.at(-1)!) inden.pop(); if (!inden.length || kiri > inden.at(-1)! + 1) inden.push(kiri); i++;
      while (i < b.length && /^\s{2,}\S/.test(b[i]!) && !mulaBlok(b, i)) k.push(b[i++]!.trim());
      const isi = k.join('\n'), kotak = /^\[([ xX])\]\s+/.exec(isi); o.push({ j: 'item', aras: Math.min(inden.length, DALAM), tanda: kotak ? (kotak[1] === ' ' ? '☐' : '☑') : /\d/.test(m[2]!) ? m[2]! : '•', isi: baris(kotak ? isi.slice(kotak[0].length) : isi) });
    } else { const k = [s]; i++; while (i < b.length && b[i]!.trim() && !mulaBlok(b, i)) k.push(b[i++]!); o.push({ j: 'teks', isi: baris(k.join('\n')) }); }
  }
  return o;
}

// ---------- Elemen ----------
// Jangan guna <span>: style.css meletak semua span secara mutlak, untuk tulisan di atas kanvas.
function elemen(nama: string, kelas: string, ...anak: (Node | string)[]): HTMLElement { const e = document.createElement(nama); if (kelas) e.className = kelas; e.append(...anak); return e; }
const TANDA = { tebal: 'strong', condong: 'em', potong: 's', kod: 'code', pautan: 'u' } as const;
/** Dari Home Screen, iOS membuka `_blank` dalam pelayar di atas PixelMe, dengan butang ke Safari. Pautan ke rumah sendiri kekal tulisan, sebab ia boleh menukar sambungan telefon ini. */
function pautanElemen(url: string, isi: (Node | string)[]): HTMLElement { const e = elemen('a', '', ...isi) as HTMLAnchorElement; e.href = url; e.target = '_blank'; e.rel = 'noopener noreferrer'; return e; }
const isiElemen = (x: Isi): (Node | string)[] => x.map((q) => (typeof q === 'string' ? q : q.url && new URL(q.url).origin !== location.origin ? pautanElemen(q.url, isiElemen(q.isi)) : elemen(TANDA[q.g], '', ...isiElemen(q.isi))));
function jadual(t: Jadual): HTMLElement {
  const sel = (nama: string) => (x: Isi, j: number) => elemen(nama, t.kanan[j] ? 'kanan' : '', ...isiElemen(x));
  return elemen('table', '', elemen('thead', '', elemen('tr', '', ...t.kepala.map(sel('th')))), elemen('tbody', '', ...t.baris.map((r) => elemen('tr', '', ...r.map(sel('td'))))));
}
/** Jadual yang terlalu lebar: satu kad setiap baris, dengan nama lajur di depan setiap nilai. */
const kadJadual = (t: Jadual): HTMLElement => elemen('div', '', ...t.baris.map((r) => elemen('div', 'j-kad', ...r.flatMap((x, j) => (!x.length ? [] : [j ? elemen('div', '', ...(t.kepala[j]!.length ? [elemen('b', 'j-label', ...isiElemen(t.kepala[j]!), ': ')] : []), ...isiElemen(x)) : elemen('div', 'j-nama', ...isiElemen(x))])))));
/** Rajah atau gambar dari laptop. `url` kosong: gagal. Null: belum sampai, jadi kod atau pautannya dipapar dahulu. */
export interface Rajah { url: string; w: number; h: number }
type Ambil = (jenis: 'rajah' | 'gambar', isi: string) => Rajah | null;
const HAD_LUKIS = 8; // bagi satu jawapan. Mesti jauh di bawah simpanan dalam app.ts, supaya gambar tak saling membuang dan diminta semula tanpa henti
function rajah(kod: string, px: number, ambil: Ambil): HTMLElement {
  const g = ambil('rajah', kod), pre = elemen('pre', '', kod); if (!g) return pre;
  if (!g.url) return elemen('div', '', elemen('div', 'j-nota', T('Rajah ini tak dapat dilukis. Ini kodnya:')), pre);
  // Rajah lebar dikecilkan sehingga 65% sahaja, supaya tulisannya masih boleh dibaca. Selebihnya ditatal ke tepi.
  const e = document.createElement('img'), w = Math.min(g.w, Math.max(px, g.w * 0.65)); e.alt = T('Rajah'); e.src = g.url; e.style.width = `${w}px`; e.style.height = `${w * g.h / g.w}px`; return elemen('div', 'j-rajah', e);
}
const failGambar = (x: Isi): string[] => x.flatMap((q) => (typeof q === 'string' ? [] : [...(q.fail ? [q.fail] : []), ...failGambar(q.isi)]));
/** Gambar yang disebut dalam satu blok dipapar di bawahnya, muat pada lebar kotak. Ketik untuk besarkan, dan tatal dalam kotaknya sendiri. */
function denganGambar(e: HTMLElement, isi: Isi, px: number, ambil: Ambil): HTMLElement {
  const semua = [...new Set(failGambar(isi))].flatMap((fail) => {
    const g = ambil('gambar', fail), nama = fail.split(/[\\/]/).at(-1)!; if (!g) return []; if (!g.url) return [elemen('div', 'j-nota', T('{nama} tak dapat dibuka.', { nama }))];
    const i = document.createElement('img'), kecil = Math.min(g.w, px), besar = Math.min(g.w, px * 3), saiz = (w: number) => { i.style.width = `${w}px`; i.style.height = `${w * g.h / g.w}px`; };
    i.alt = `${T('Gambar')} ${nama}`; i.src = g.url; saiz(kecil); i.onclick = () => saiz(i.style.width === `${kecil}px` ? besar : kecil); return [elemen('div', 'j-rajah j-gambar', i)];
  });
  return semua.length ? elemen('div', '', e, ...semua) : e;
}
function blokElemen(b: Blok, px: number, lebar: Map<HTMLElement, Jadual>, ambil: Ambil): HTMLElement {
  if (b.j === 'jadual') { const e = jadual(b); lebar.set(e, b); return denganGambar(e, [...b.kepala, ...b.baris.flat()].flat(), px, ambil); }
  if (b.j === 'kod') return b.bahasa === 'mermaid' && b.teks.trim() ? rajah(b.teks, px, ambil) : elemen('pre', '', b.teks);
  if (b.j === 'garis') return elemen('hr', '');
  if (b.j === 'petikan') return elemen('blockquote', '', ...b.isi.map((x) => blokElemen(x, px, lebar, ambil)));
  if (b.j === 'item') { const e = elemen('div', 'j-item', elemen('b', 'j-tanda', `${b.tanda} `), ...isiElemen(b.isi)); e.style.marginLeft = `${(b.aras - 1) * 16}px`; return denganGambar(e, b.isi, px, ambil); }
  return denganGambar(elemen('div', b.j === 'tajuk' ? `j-tajuk${b.aras > 2 ? ' kecil' : ''}` : 'j-teks', ...isiElemen(b.isi)), b.isi, px, ambil);
}
/** Bina jawapan pada lebar `px`. `tempat`: kotak ukur dalam halaman, sebab jadual hanya tahu ia terlalu lebar selepas disusun. */
export function jawapan(teks: string, px: number, tempat: HTMLElement, ambil: Ambil = () => null): { nod: HTMLElement; tinggi: number } {
  let n = 0; const had: Ambil = (jenis, isi) => (n++ < HAD_LUKIS ? ambil(jenis, isi) : null);
  const lebar = new Map<HTMLElement, Jadual>(), nod = elemen('div', 'f-isi jawapan', ...hurai(teks).map((b) => blokElemen(b, px, lebar, had))); nod.style.width = `${px}px`; tempat.append(nod);
  for (const [e, t] of lebar) if (t.baris.length && (e.offsetWidth > e.parentElement!.clientWidth + 1 || [...e.querySelectorAll('tr')].some((r) => r.offsetHeight > 132))) e.replaceWith(kadJadual(t)); // 132: lebih enam baris tulisan
  const tinggi = nod.getBoundingClientRect().height; nod.remove(); return { nod, tinggi };
}
