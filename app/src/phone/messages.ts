// Bentuk mesej antara laptop dan telefon. Kedua-dua hujung menyemak semula apa yang diterima dan membuang yang lain.
import type { App, BarisSenarai, Keadaan, Mod } from '../types.ts';
import { semakBahasa, type PilihanBahasa } from '../language.ts';

export const JENIS_KAD = ['kebenaran', 'jawapan', 'plan', 'siap', 'ralat', 'kerja', 'fikir'] as const;
export type JenisKad = (typeof JENIS_KAD)[number];
export interface Soalan { teks: string; banyak: boolean; pilihan: { label: string; huraian: string }[] }
export interface KadTelefon {
  id: string; /** `SesiTelefon.id` */ sesi: string; jenis: JenisKad; app: App; tempat: string; projek: string; sejak: number; tempoh: number | null;
  tajuk: string; isi: string; arahan: string; /** Siap: jawapan akhir AI. Kosong kalau sama dengan `isi`. */ jawapan: string;
  /** false: ada yang dipotong, jadi Allow tak boleh ditawarkan. */
  penuh: boolean; soalan: Soalan[]; boleh: 'jawab' | 'buka' | 'laptop' | 'tiada'; pautan: string;
}
/** Sesi AI yang masih terbuka. `akhir`: masa jawapan terakhir yang disimpan, 0 kalau belum ada. */
export interface SesiTelefon { id: string; app: App; tempat: string; projek: string; tajuk: string; k: 'fikir' | 'kerja' | 'kebenaran' | 'jawapan' | 'rehat'; akhir: number }
export interface Balasan { masa: number; teks: string }
/** Lama ke baru. */
export interface MesejBalasan { v: 1; t: 'balasan'; masa: number; id: string; senarai: Balasan[] }
export interface MesejKeadaan { v: 1; t: 'keadaan'; masa: number; mod: Mod; k: Keadaan; kad: KadTelefon[]; senarai: { jumlah: number; baris: BarisSenarai[] }; kunciPush: string; /** Tiada: laptop versi lama. */ sesi?: SesiTelefon[]; bahasa?: PilihanBahasa }
export type Sebab = 'dihantar' | 'dah_dijawab' | 'laptop' | 'salah';
export interface MesejHasil { v: 1; t: 'hasil'; masa: number; id: string; sebab: Sebab }
export interface MesejRahsia { v: 1; t: 'rahsia'; masa: number; rahsia: string }
export type SaizWidget = 'kecil' | 'sederhana' | 'besar' | 'kunci';
export interface KotakWidget { x: number; y: number; w: number; h: number; id: string; buat: 'allow' | 'tak' | 'segar' }
export interface MesejWidget { v: 1; t: 'widget'; masa: number; png: string; putus: string; kotak: KotakWidget[]; kerja: boolean }
/** Rajah atau gambar yang diminta. `png`: PNG atau JPEG dalam base64, kosong kalau gagal. `w` dan `h`: saiz asal dalam px. */
export interface MesejRajah { v: 1; t: 'rajah'; masa: number; id: string; png: string; w: number; h: number }
export type KeTelefon = MesejKeadaan | MesejBalasan | MesejHasil | MesejRahsia | MesejWidget | MesejRajah;

export interface Langganan { endpoint: string; p256dh: string; auth: string }
export interface MesejHai { v: 1; t: 'hai'; masa: number; langganan: Langganan | null }
/** `pilih`: satu isi bagi setiap soalan, iaitu nombor pilihan atau teks sendiri. */
export interface MesejJawab { v: 1; t: 'jawab'; masa: number; id: string; buat: 'allow' | 'tak' | 'teks' | 'pilih'; teks: string; pilih: (number[] | string)[] }
/** Minta jawapan lama satu sesi. */
export interface MesejBaca { v: 1; t: 'baca'; masa: number; id: string }
/** User menukar suis bahasa pada telefon. */
export interface MesejBahasa { v: 1; t: 'bahasa'; masa: number; bahasa: PilihanBahasa }
/** Minta laptop melukis kod Mermaid. `id` dipilih oleh telefon. */
export interface MintaRajah { v: 1; t: 'rajah'; masa: number; id: string; kod: string }
/** Minta fail gambar yang disebut dalam jawapan sesi `sesi`. `jalan` tepat seperti yang ditulis oleh AI. */
export interface MintaGambar { v: 1; t: 'gambar'; masa: number; id: string; sesi: string; jalan: string }
export type KeLaptop = MesejHai | MesejBaca | MesejBahasa | MintaRajah | MintaGambar | { v: 1; t: 'rahsia_ok'; masa: number } | MesejJawab;

export const HAD_TEKS = 2000, HAD_ARAHAN = 20_000;
const objek = (j: unknown): j is Record<string, unknown> => !!j && typeof j === 'object' && !Array.isArray(j);
/** Buang aksara kawalan kecuali baris baru, dan aksara arah teks yang boleh menyamarkan isi. */
export const bersih = (s: unknown, n = HAD_TEKS): string => (typeof s === 'string' ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').slice(0, n).trim() : '');
const ID = /^[\w-]{22}$/;
/** Laluan fail gambar pada cakera laptop. Alamat web dan laluan rangkaian bukan. */
export const gambarLokal = (u: string): boolean => /\.(?:png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(u) && !/^(?:(?!file:\/\/\/[a-z]:)[a-z][a-z\d+.-]+:|[\\/]{2})/i.test(u);

/** Dijalankan di laptop. */
export function semakKeLaptop(j: unknown): KeLaptop | null {
  if (!objek(j) || j['v'] !== 1 || !Number.isFinite(j['masa'])) return null;
  const masa = j['masa'] as number, t = j['t'];
  if (t === 'rahsia_ok') return { v: 1, t, masa };
  if (t === 'bahasa') { const bahasa = semakBahasa(j['bahasa']); return bahasa && { v: 1, t, masa, bahasa }; }
  if (t === 'hai') {
    const l = j['langganan'];
    return { v: 1, t, masa, langganan: objek(l) && [l['endpoint'], l['p256dh'], l['auth']].every((x) => typeof x === 'string' && x.length < 1000) ? { endpoint: l['endpoint'] as string, p256dh: l['p256dh'] as string, auth: l['auth'] as string } : null };
  }
  if ((t !== 'jawab' && t !== 'baca' && t !== 'rajah' && t !== 'gambar') || typeof j['id'] !== 'string' || !ID.test(j['id'])) return null;
  if (t === 'baca') return { v: 1, t, masa, id: j['id'] };
  if (t === 'rajah') { const kod = bersih(j['kod'], 4000); return kod ? { v: 1, t, masa, id: j['id'], kod } : null; }
  if (t === 'gambar') { const sesi = j['sesi'], jalan = bersih(j['jalan'], 1000); return typeof sesi === 'string' && ID.test(sesi) && gambarLokal(jalan) ? { v: 1, t, masa, id: j['id'], sesi, jalan } : null; }
  const buat = j['buat'], teks = bersih(j['teks']), asal = Array.isArray(j['pilih']) ? j['pilih'] : [];
  if (buat !== 'allow' && buat !== 'tak' && buat !== 'teks' && buat !== 'pilih') return null;
  if ((buat === 'teks' && !teks) || asal.length > 20) return null;
  const pilih = asal.map((p) => (Array.isArray(p) ? p.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 50).slice(0, 50) : bersih(p)));
  return { v: 1, t, masa, id: j['id'], buat, teks, pilih };
}

/** Dijalankan di telefon. Kandungan dah disahkan datang dari laptop, jadi hanya bentuk luar disemak. */
export function semakKeTelefon(j: unknown): KeTelefon | null {
  if (!objek(j) || j['v'] !== 1 || !Number.isFinite(j['masa'])) return null;
  const ok = j['t'] === 'keadaan' ? Array.isArray(j['kad']) && objek(j['senarai']) && typeof j['k'] === 'string'
    : j['t'] === 'hasil' ? typeof j['id'] === 'string' && typeof j['sebab'] === 'string'
      : j['t'] === 'balasan' ? typeof j['id'] === 'string' && Array.isArray(j['senarai'])
      : j['t'] === 'rajah' ? typeof j['id'] === 'string' && typeof j['png'] === 'string' && /^[A-Za-z\d+/]*=*$/.test(j['png']) && Number.isFinite(j['w']) && Number.isFinite(j['h'])
      : j['t'] === 'rahsia' ? typeof j['rahsia'] === 'string' : j['t'] === 'widget' && typeof j['png'] === 'string' && Array.isArray(j['kotak']);
  return ok ? j as unknown as KeTelefon : null;
}
