import type { DataSprite, Keadaan, Langkah, Mod, NamaAnimasi } from '../types.ts';

type Bahagian = 'mula' | 'gelung' | 'tamat' | 'sekali';
interface Main { nama: NamaAnimasi; bahagian: Bahagian }
const AKSI: NamaAnimasi[] = ['jam', 'minum', 'kerepek'];
const MIN_PAPAR = 1200, TUKAR_KERJA = 6000, SELA_JAM = 12_000;

/** Tentukan frame yang patut dipapar. Semua masa datang dari pemanggil, jadi boleh diuji. */
export class Pemain {
  mod: Mod = 'solo';
  private M: DataSprite; private rawak: () => number;
  private sasaran: Keadaan = 'RELAKS'; private papar: Keadaan = 'RELAKS'; private selesai = false; private sejak = -Infinity;
  private giliran: Main[] = []; private kini: Main = { nama: 'berdiri', bahagian: 'gelung' };
  private i = 0; private mulaLangkah = 0; private mulaFasa = 0; private hadBerdiri = 0;
  private beg: NamaAnimasi[] = []; private akhirAksi: NamaAnimasi | null = null; private sambung: Main | null = null;

  constructor(M: DataSprite, kini: number, rawak: () => number = Math.random) {
    this.M = M; this.rawak = rawak; this.mulaLangkah = kini; this.mulaBerdiri(kini);
  }

  get frame(): { mod: Mod; nama: NamaAnimasi; frame: number } {
    return { mod: this.mod, nama: this.kini.nama, frame: this.langkah()[this.i]![0] };
  }
  get melambai(): boolean { return this.sambung !== null; }

  setKeadaan(k: Keadaan, selesai: boolean): void { this.sasaran = k; this.selesai = selesai; }

  tukarMod(kini: number): void {
    this.mod = this.mod === 'solo' ? 'couple' : 'solo';
    const m = this.sambung ?? this.kini; this.sambung = null; this.mulakan(m, kini);
  }
  lambai(kini: number): void {
    this.sambung ??= this.kini; this.mulakan({ nama: 'lambai', bahagian: 'sekali' }, kini);
  }

  /** Majukan sampai `kini`. Pulangkan masa perubahan seterusnya. */
  detik(kini: number): number {
    if (kini - this.mulaLangkah > 5000) this.mulaLangkah = kini - 1; // laptop baru bangun dari sleep
    if (this.sasaran !== this.papar && !this.sambung) {
      const bebas = this.papar === 'FIKIR' || this.papar === 'KERJA' ? this.sejak + MIN_PAPAR : kini;
      if (kini >= bebas) this.tukarKeadaan(kini);
    }
    let l = this.langkah()[this.i]!;
    while (kini >= this.mulaLangkah + l[1]) {
      this.mulaLangkah += l[1];
      if (++this.i >= this.langkah().length) this.seterusnya(this.mulaLangkah);
      l = this.langkah()[this.i]!;
    }
    const habis = this.mulaLangkah + l[1];
    return this.sasaran !== this.papar && !this.sambung ? Math.min(habis, Math.max(kini + 1, this.sejak + MIN_PAPAR)) : habis;
  }

  private langkah(): Langkah[] { return this.M.animasi[this.mod][this.kini.nama][this.kini.bahagian]!; }
  private mulakan(m: Main, kini: number): void {
    // Solo dan couple tak semestinya ada bahagian yang sama (contohnya `mula` pada taip).
    this.kini = this.M.animasi[this.mod][m.nama][m.bahagian] ? m : { nama: m.nama, bahagian: 'gelung' };
    this.i = 0; this.mulaLangkah = kini;
  }
  private masuk(nama: NamaAnimasi): Main { return { nama, bahagian: this.M.animasi[this.mod][nama].mula ? 'mula' : 'gelung' }; }

  private tukarKeadaan(kini: number): void {
    const dari = this.papar;
    this.papar = this.sasaran; this.sejak = kini; this.giliran = [];
    if (this.papar === 'FIKIR') return this.mulakan(this.masuk('fikir'), kini);
    if (this.papar === 'KERJA') {
      if (dari !== 'FIKIR') return this.mulaKerja('tulis', kini);
      this.giliran = [this.masuk('tulis')]; return this.mulakan({ nama: 'fikir', bahagian: 'tamat' }, kini);
    }
    if (this.papar === 'RELAKS' && this.selesai && (dari === 'KERJA' || dari === 'FIKIR') && this.M.animasi[this.mod][this.kini.nama].tamat) {
      this.giliran = [{ nama: 'berdiri', bahagian: 'gelung' }];
      if (this.kini.bahagian !== 'tamat') this.mulakan({ nama: this.kini.nama, bahagian: 'tamat' }, kini);
      return;
    }
    this.mulaBerdiri(kini);
  }
  private mulaKerja(nama: NamaAnimasi, kini: number): void { this.mulaFasa = kini; this.mulakan(this.masuk(nama), kini); }
  private mulaBerdiri(kini: number): void {
    this.mulaFasa = kini; this.hadBerdiri = this.papar === 'PERLU' ? SELA_JAM - this.M.animasi[this.mod].jam.sekali!.reduce((n, l) => n + l[1], 0) : 8000 + this.rawak() * 8000;
    this.mulakan({ nama: 'berdiri', bahagian: 'gelung' }, kini);
  }

  private seterusnya(kini: number): void {
    if (this.sambung) {
      const m = this.sambung; this.sambung = null;
      return this.mulakan(m.bahagian === 'mula' ? { ...m, bahagian: 'gelung' } : m, kini);
    }
    const g = this.giliran.shift();
    if (g?.nama === 'berdiri') return this.mulaBerdiri(kini);
    if (g) return this.mulaKerja(g.nama, kini);
    if (this.papar === 'FIKIR') return this.mulakan({ nama: 'fikir', bahagian: 'gelung' }, kini);
    if (this.papar === 'KERJA') {
      const nama = this.kini.nama === 'taip' ? 'taip' : 'tulis';
      if (this.kini.bahagian === 'gelung' && kini - this.mulaFasa >= TUKAR_KERJA) return this.mulaKerja(nama === 'tulis' ? 'taip' : 'tulis', kini);
      return this.mulakan({ nama, bahagian: 'gelung' }, kini);
    }
    if (this.kini.nama !== 'berdiri') return this.mulaBerdiri(kini);
    if (kini - this.mulaFasa < this.hadBerdiri) return this.mulakan(this.kini, kini);
    this.mulakan({ nama: this.papar === 'PERLU' ? 'jam' : this.aksi(), bahagian: 'sekali' }, kini);
  }
  private aksi(): NamaAnimasi {
    if (!this.beg.length) {
      this.beg = [...AKSI];
      for (let i = this.beg.length - 1; i > 0; i--) { const j = Math.floor(this.rawak() * (i + 1)); [this.beg[i], this.beg[j]] = [this.beg[j]!, this.beg[i]!]; }
      if (this.beg.at(-1) === this.akhirAksi) this.beg.unshift(this.beg.pop()!);
    }
    return this.akhirAksi = this.beg.pop()!;
  }
}
