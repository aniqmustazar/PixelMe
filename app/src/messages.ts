import type { Mod, NamaAnimasi, PaparBubble, Saiz, Senarai, Suis, Tetapan } from './types.ts';
import type { Geometri, Susunan } from './layout.ts';
import type { Bahasa } from './language.ts';

export interface Bingkai { mod: Mod; nama: NamaAnimasi; frame: number }
export interface PaparanBubble { bahasa: Bahasa; no: number; bubble: PaparBubble | null; butang: boolean; jumlah: number; G: Geometri }
/** `kata`: baris bawah pada panel yang dah disambung. */
export type PanelTelefon = { cara: 'tiada' } | { cara: 'qr'; qr: string[] } | { cara: 'disambung'; kata: string };
export type DataPanel =
  | { jenis: 'telefon'; telefon: PanelTelefon }
  | { jenis: 'senarai'; senarai: Senarai }
  | { jenis: 'menu'; mod: Mod; saiz: Saiz }
  | { jenis: 'tetapan'; tetapan: Pick<Tetapan, 'notifikasi' | 'munculSendiri'> };
export type AksiPanel = { jenis: 'mod' } | { jenis: 'senarai' } | { jenis: 'tetapan' } | { jenis: 'telefon' } | { jenis: 'ujian' } | { jenis: 'putuskan' } | { jenis: 'bahasa' } | { jenis: 'tutup' } | { jenis: 'saiz'; saiz: Saiz } | { jenis: 'suis'; suis: Suis | 'munculSendiri' };

export interface KeRenderer {
  'avatar:saiz': { Z: number; sf: number }; 'avatar:bingkai': Bingkai;
  'bubble:papar': PaparanBubble; 'panel:papar': { bahasa: Bahasa; data: DataPanel; sf: number };
}
export interface KeUtama {
  'avatar:sedia': Record<string, Uint8Array>; 'avatar:tekan': { x: number; y: number }; 'avatar:lepas': void; 'avatar:kanan': void;
  'bubble:sedia': void; 'bubble:susun': { no: number; susunan: Susunan | null }; 'bubble:klik': string; 'bubble:hamburger': void;
  'panel:sedia': void; 'panel:saiz': { w: number; h: number }; 'panel:aksi': AksiPanel; 'panel:tutup': void;
}
