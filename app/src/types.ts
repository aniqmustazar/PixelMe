import type { PilihanBahasa } from './language.ts';

export type Mod = 'solo' | 'couple';
export type NamaAnimasi = 'berdiri' | 'jam' | 'minum' | 'kerepek' | 'lambai' | 'fikir' | 'tulis' | 'taip';
export type Saiz = 'K' | 'S' | 'B';
export type Langkah = [frame: number, ms: number];
export interface Animasi {
  helaian: string; baris: number; frame: number; sauhX: number;
  mula?: Langkah[]; gelung?: Langkah[]; tamat?: Langkah[]; sekali?: Langkah[];
}
export interface DataSprite {
  skalaEksport: number; tinggiSel: number;
  tetingkap: { lebar: number; tinggi: number; sauhX: number; kepalaAtasY: number; lantaiY: number };
  warnaBayangLantai: string;
  helaian: Record<string, { fail: string; saizPx: number[]; lebarSel: number; lajur: number; baris: number }>;
  animasi: Record<Mod, Record<NamaAnimasi, Animasi>>;
}

export const APP = ['claude-code', 'codex', 'claude-chat', 'chatgpt', 'vscode'] as const;
export type App = (typeof APP)[number];
export const PERMUKAAN = ['terminal', 'vscode', 'desktop', 'web'] as const;
export type Permukaan = (typeof PERMUKAAN)[number];
export const JENIS = ['buka', 'prompt', 'alat', 'alat_siap', 'perlu_allow', 'perlu_jawapan', 'dijawab', 'tugas_cipta', 'tugas_siap', 'siap', 'ralat', 'batal', 'tutup'] as const;
export type Jenis = (typeof JENIS)[number];
export interface Peristiwa {
  v: 1; app: App; permukaan: Permukaan; sesi: string; jenis: Jenis;
  tajuk?: string; teks?: string; projek?: string; kunci?: string; pid?: number; masa: number;
  /** Datang daripada subagen, jadi ia tak menghidupkan semula sesi yang dah siap. */
  agen?: boolean;
  /** `permukaan` hanya tekaan. Tekaan semasa user menghantar prompt dikekalkan. */
  teka?: boolean;
  /** Hanya pada `buka`: sesi lama yang dibuka semula, jadi ia bukan sesi kosong. */
  sambung?: boolean;
  /** Dijalankan oleh extension Claude dalam VS Code, bukan dalam terminalnya. Hanya sesi ini ada dalam rekod tab VS Code. */
  tab?: boolean;
  /** Hanya pada `siap`: kerja latar yang masih jalan. */
  latar?: string[];
  /** Hanya web: alamat perbualan, tanpa query. */
  pautan?: string;
}

export type Keadaan = 'PERLU' | 'KERJA' | 'FIKIR' | 'RELAKS';
export type JenisBubble = 'siap' | 'kebenaran' | 'jawapan' | 'ralat';
export interface IsiBubble { id: string; jenis: JenisBubble; tajuk: string; isi: string; sumber: string }
/** `izin`: id permintaan yang boleh dijawab dengan Benarkan atau Tak. */
export interface PaparBubble extends IsiBubble { mini: boolean; izin?: string }
export interface BarisSenarai { ikon: 'fikir' | 'kerja' | 'kebenaran' | 'jawapan'; tajuk: string; keterangan: string }
/** Satu baris panel Sesi Aktif. `izin`: permintaan yang boleh dijawab terus, dengan arahan penuhnya. */
export interface BarisSesi { sesi: string; ikon: JenisBubble | 'fikir' | 'kerja'; tajuk: string; keterangan: string; izin?: { id: string; arahan: string } }
export interface Senarai { jumlah: number; baris: BarisSenarai[] }

export const SUIS = ['semua', 'siap', 'kebenaran', 'jawapan', 'ralat', 'claude-code', 'codex', 'claude-chat', 'chatgpt', 'bunyi', 'walauTutup', 'telefon', 'jawabTelefon'] as const;
export type Suis = (typeof SUIS)[number];
export type Notifikasi = Record<Suis, boolean>;
export interface Tetapan { bahasa: PilihanBahasa; saiz: Saiz; kedudukan: { x: number; y: number } | null; munculSendiri: boolean; notifikasi: Notifikasi }
export interface Kotak { x: number; y: number; w: number; h: number }
