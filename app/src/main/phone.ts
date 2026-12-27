// Cantum semua bahagian telefon: rahsia, sambungan ke rumah, kad, jawapan dan notifikasi. Tiada Electron di sini, jadi boleh diuji.
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { App, Mod, Notifikasi, Peristiwa } from '../types.ts';
import type { Otak, Rekod } from '../brain/brain.ts';
import { jawapanPenuh, NAMA_APP, potong, tempat, tutupRahsia } from '../brain/text.ts';
import { semakKeLaptop, type Balasan, type JenisKad, type KadTelefon, type KeTelefon, type Langganan, type MesejHasil, type MesejJawab, type MesejRajah, type MesejWidget, type SaizWidget, type SesiTelefon } from '../phone/messages.ts';
import type { DataWidget } from '../phone/widget.ts';
import { buka, idBaru, kunci, rahsiaBaru, rahsiaSah, token, tutup } from '../phone/crypto.ts';
import { Jambatan } from './bridge.ts';
import { tulisAtom } from './settings.ts';
import { T, type PilihanBahasa } from '../language.ts';
import { langgananSah, tolak, vapidBaru, type HasilTolak, type KunciVapid } from './web-push.ts';
import { butiran, dahDijawab, jenisKad, soalan, type Permintaan, type Tunggu } from './pending-requests.ts';

const QR_SAH = 10 * 60_000, HAD_BALASAN = 10, PERLU: ReadonlySet<JenisKad> = new Set(['kebenaran', 'jawapan', 'plan']);
interface Simpanan { alamat: string; rahsiaLaptop: string; rahsia: string | null; vapid: KunciVapid; langganan: Langganan | null; dilihat: number; /** Token lama di rumah belum dipadam. */ bersihkan: boolean }
type Hasil = Pick<MesejRajah, 'png' | 'w' | 'h'>;
export interface OpsyenTelefon {
  dir: string; sulit: { tutup(s: string): string; buka(s: string): string };
  otak: Otak; tunggu: Tunggu; mod: () => Mod; notifikasi: () => Notifikasi; terima: (p: Peristiwa) => void;
  lukis: (k: SaizWidget, d: DataWidget) => Promise<Pick<MesejWidget, 'png' | 'putus' | 'kotak'>>; rajah: (kod: string) => Promise<Hasil>; gambar: (jalan: string, folder: string) => Promise<Hasil>;
  bahasa: { baca: () => PilihanBahasa; tukar: (b: PilihanBahasa) => void };
  berubah: () => void; log: (s: string) => void; ambil?: typeof fetch;
}
export type PaparanTelefon = { cara: 'tiada' } | { cara: 'qr'; pautan: string } | { cara: 'disambung'; dilihat: number; adaNotis: boolean };

export class Telefon {
  private s: Simpanan | null = null; private jambatan: Jambatan | null = null; private bilangan = 0;
  private pasangan: { sementara: string; kekal: string; tamat: number } | null = null;
  private id = new Map<string, { id: string; masa: number }>(); private dihantar = new Set<string>(); private kunciAkhir = ''; private masaAkhir = 0;
  /** Jawapan AI bagi setiap sesi yang masih terbuka, lama ke baru. Dalam ingatan sahaja, tak pernah ditulis ke cakera. */
  private balasan = new Map<string, { id: string; senarai: (Balasan & { folder: string })[] }>();
  private o: OpsyenTelefon; private fail: string;
  constructor(o: OpsyenTelefon) { this.o = o; this.fail = join(o.dir, 'telefon.json'); }

  mula(): void {
    try { this.s = JSON.parse(this.o.sulit.buka((JSON.parse(readFileSync(this.fail, 'utf8')) as { data: string }).data)) as Simpanan; } catch { /* belum disambung, atau fail dari laptop lain */ }
    this.ambilRumah(); this.aturSambungan();
  }
  /** `rumah.json` ditulis oleh worker/deploy.mjs. Rahsianya dipindah ke simpanan bersulit dan fail itu dipadam. */
  private ambilRumah(): void {
    const f = join(this.o.dir, 'rumah.json'); let j: { alamat?: unknown; rahsia?: unknown };
    try { j = JSON.parse(readFileSync(f, 'utf8')) as typeof j; } catch { return; }
    if (typeof j.alamat === 'string' && /^(https:\/\/[\w.-]+|http:\/\/127\.0\.0\.1:\d+)$/.test(j.alamat) && rahsiaSah(j.rahsia)) {
      const sama = this.s?.alamat === j.alamat;
      this.s = { alamat: j.alamat, rahsiaLaptop: j.rahsia, rahsia: sama ? this.s!.rahsia : null, vapid: sama ? this.s!.vapid : vapidBaru(), langganan: sama ? this.s!.langganan : null, dilihat: sama ? this.s!.dilihat : 0, bersihkan: false };
      if (!this.simpan()) return; // fail itu satu-satunya salinan rahsia, jadi kekalkan sampai simpanan bersulit berjaya
    }
    rmSync(f, { force: true });
  }
  private simpan(): boolean {
    try { tulisAtom(this.fail, { v: 1, data: this.o.sulit.tutup(JSON.stringify(this.s)) }); return true; } catch (e) { this.o.log(`telefon: simpanan gagal ${(e as NodeJS.ErrnoException).code ?? ''}`); return false; }
  }

  // ---------- Sambungan ----------
  get disambung(): boolean { return !!this.s?.rahsia; }
  get paparan(): PaparanTelefon {
    if (!this.s) return { cara: 'tiada' };
    if (this.pasangan) return { cara: 'qr', pautan: `${this.s.alamat}/#${this.pasangan.sementara}` };
    return this.s.rahsia ? { cara: 'disambung', dilihat: this.bilangan ? Date.now() : this.s.dilihat, adaNotis: !!this.s.langganan } : { cara: 'tiada' };
  }
  /** Mulakan QR baru kalau belum disambung. */
  sediaQr(): void {
    if (!this.s || this.s.rahsia || (this.pasangan && this.pasangan.tamat > Date.now())) return;
    this.pasangan = { sementara: rahsiaBaru(), kekal: rahsiaBaru(), tamat: Date.now() + QR_SAH }; this.aturSambungan();
  }
  putuskan(): void {
    if (!this.s) return;
    Object.assign(this.s, { rahsia: null, langganan: null, vapid: vapidBaru(), dilihat: 0, bersihkan: true });
    this.pasangan = null; this.balasan.clear(); this.dihantar.clear(); this.id.clear(); this.simpan(); this.o.tunggu.lepaskan(); this.aturSambungan(); this.o.log('telefon: diputuskan'); this.o.berubah();
  }
  segera(): void { this.jambatan?.segera(); }
  henti(): void { this.jambatan?.henti(); }
  private rahsiaSah(): string[] { return [this.s?.rahsia, this.pasangan?.sementara, this.pasangan?.kekal].filter((x) => typeof x === 'string'); }
  private aturSambungan(): void {
    if (!this.s) return;
    this.jambatan ??= new Jambatan({ alamat: this.s.alamat, rahsia: this.s.rahsiaLaptop, pada: (m) => this.dariRumah(m), tukar: (ada) => { this.o.log(`telefon: rumah ${ada ? 'disambung' : 'terputus'}`); if (ada) this.hantarToken(); else this.bilangan = 0; this.o.berubah(); } });
    if (this.rahsiaSah().length || this.s.bersihkan) { this.jambatan.mula(); this.hantarToken(); } else this.jambatan.henti();
  }
  private hantarToken(): void { this.jambatan?.hantar({ t: 'token', hash: this.rahsiaSah().map((r) => createHash('sha256').update(token(r)).digest('hex')) }); }

  private dariRumah(m: Record<string, unknown>): void {
    if (m['t'] === 'token_ok') { if (m['n'] === 0 && this.s?.bersihkan) { this.s.bersihkan = false; this.simpan(); this.aturSambungan(); } }
    else if (m['t'] === 'telefon') { this.bilangan = Number(m['n']) || 0; this.o.berubah(); }
    else if (m['t'] === 'sulit') this.dariTelefon(m['d']);
    else if (m['t'] === 'jawab') { const r = this.s?.rahsia, j = r ? semakKeLaptop(buka(m['d'], kunci(r, 'ke-laptop'))) : null; this.jambatan?.hantar({ t: 'balas', no: m['no'], d: r && j?.t === 'jawab' ? tutup(this.jawab(j), kunci(r, 'ke-telefon')) : null }); }
    else if (m['t'] === 'widget') void this.widget(m['k'] as SaizWidget).catch(() => { this.o.log('telefon: widget gagal'); return null; }).then((d) => this.jambatan?.hantar({ t: 'balas', no: m['no'], d }));
  }
  private dariTelefon(d: unknown): void {
    const p = this.pasangan, cuba = (r: string | null | undefined) => (r ? semakKeLaptop(buka(d, kunci(r, 'ke-laptop'))) : null);
    let m = cuba(this.s!.rahsia);
    if (!m && p && p.tamat > Date.now()) {
      if (cuba(p.sementara)?.t === 'hai') return void this.hantar({ v: 1, t: 'rahsia', masa: Date.now(), rahsia: p.kekal }, p.sementara);
      // Mesej pertama dengan rahsia kekal membuktikan telefon dah menyimpannya. QR terus mati.
      if ((m = cuba(p.kekal))) { this.s!.rahsia = p.kekal; this.pasangan = null; this.s!.bersihkan = false; this.simpan(); this.hantarToken(); this.o.log('telefon: disambung'); }
    }
    if (!m) return;
    this.s!.dilihat = Date.now();
    if (m.t === 'hai') { if (m.langganan && langgananSah(m.langganan)) this.s!.langganan = m.langganan; this.simpan(); }
    if (m.t === 'baca') { const x = [...this.balasan.values()].find((b) => b.id === m.id); return this.hantar({ v: 1, t: 'balasan', masa: Date.now(), id: m.id, senarai: (x?.senarai ?? []).map(({ masa, teks }) => ({ masa, teks })) }); }
    if (m.t === 'rajah' || m.t === 'gambar') { const { id, t } = m; return void (m.t === 'rajah' ? this.o.rajah(m.kod) : this.gambar(m.sesi, m.jalan)).catch(() => { this.o.log(`telefon: ${t} gagal`); return { png: '', w: 0, h: 0 }; }).then((g) => this.hantar({ v: 1, t: 'rajah', masa: Date.now(), id, ...g })); }
    if (m.t === 'jawab') this.hantar(this.jawab(m)); else this.kunciAkhir = '';
    if (m.t === 'bahasa') this.o.bahasa.tukar(m.bahasa);
    this.kemaskini(Date.now()); this.o.berubah();
  }
  private hantar(m: KeTelefon, r = this.s?.rahsia): void { if (r) this.jambatan?.hantar({ t: 'sulit', d: tutup(m, kunci(r, 'ke-telefon')) }); }

  /** Hanya gambar yang disebut dalam jawapan sesi itu. Telefon tak boleh meminta fail lain dari laptop. */
  private async gambar(sesi: string, jalan: string): Promise<Hasil> {
    const b = [...this.balasan.values()].find((x) => x.id === sesi)?.senarai.findLast((x) => x.teks.includes(jalan)); if (!b) throw new Error('tak disebut'); return this.o.gambar(jalan, b.folder);
  }

  // ---------- Sesi ----------
  private simpananSesi(sesi: string): { id: string; senarai: (Balasan & { folder: string })[] } { let x = this.balasan.get(sesi); if (!x) this.balasan.set(sesi, x = { id: idBaru(), senarai: [] }); return x; }
  /** Dipanggil untuk setiap hook jawapan, sebelum ia ditahan atau dilepaskan. */
  catat(p: Permintaan): void {
    const teks = p.peristiwa === 'Stop' && this.disambung ? jawapanPenuh(p.teks) : ''; if (!teks) return;
    const { senarai } = this.simpananSesi(`${p.app}:${p.sesi}`); senarai.push({ masa: p.masa, teks, folder: p.folder }); if (senarai.length > HAD_BALASAN) senarai.shift();
  }
  private sesi(kini: number): SesiTelefon[] {
    const terbuka = this.o.otak.terbuka().filter((s) => s.app === 'claude-code' || s.app === 'codex'), ada = new Set(this.o.otak.terbuka(true).map((s) => s.sesi)); for (const p of this.o.tunggu.semua()) ada.add(`${p[1].app}:${p[1].sesi}`);
    // Jawapan boleh sampai sesaat sebelum peristiwa status sesi yang sama.
    for (const [k, x] of this.balasan) if (!ada.has(k) && kini - (x.senarai.at(-1)?.masa ?? 0) > 60_000) this.balasan.delete(k);
    return terbuka.slice(0, 20).map((s) => { const x = this.simpananSesi(s.sesi); return { id: x.id, app: s.app, tempat: tempat(s.app, s.permukaan), projek: s.projek, tajuk: s.tajuk, k: s.k, akhir: x.senarai.at(-1)?.masa ?? 0 }; });
  }

  // ---------- Kad ----------
  kad(kini: number): { kad: KadTelefon; sesi: string; tahan: string | null }[] {
    // Permintaan boleh ditahan untuk butang di laptop sahaja, jadi suis "Jawab dari telefon" disemak di sini juga.
    const tahan = new Map(this.o.notifikasi().jawabTelefon ? this.o.tunggu.semua() : []), guna = new Set<string>(), hasil: { kad: KadTelefon; sesi: string; tahan: string | null; susun: number }[] = [];
    const cari = (r: Rekod) => { for (const [id, p] of tahan) if (`${p.app}:${p.sesi}` === r.sesi && (r.jenis === 'siap' ? p.peristiwa === 'Stop' : (r.jenis === 'kebenaran' || r.jenis === 'jawapan') && p.kunci === r.kunci)) return id; return null; };
    const tambah = (r: Rekod, tid: string | null) => {
      const p = tid ? tahan.get(tid)! : null, jenis = p ? jenisKad(p)! : r.kunci === 'ExitPlanMode' ? 'plan' : r.jenis, perlu = PERLU.has(jenis);
      const kunciId = `${r.sesi}|${perlu ? r.kunci : jenis === 'kerja' || jenis === 'fikir' ? 'kerja' : jenis}`, lama = this.id.get(kunciId);
      // Claude boleh siap sekali lagi tanpa prompt atau alat (kerja latar tamat). Itu kad baru, jadi ia dapat notifikasi sendiri.
      const id = lama && !((jenis === 'siap' || jenis === 'ralat') && r.masa - lama.masa > 5000) ? lama.id : idBaru(); if (id !== lama?.id) this.id.set(kunciId, { id, masa: r.masa }); guna.add(kunciId);
      const q = p ? soalan(p).map((s) => ({ ...s, teks: potong(tutupRahsia(s.teks), 400), pilihan: s.pilihan.map((x) => ({ label: tutupRahsia(x.label), huraian: potong(tutupRahsia(x.huraian), 200) })) })) : [];
      const b = p && (jenis === 'kebenaran' || jenis === 'plan') ? butiran(p) : { isi: r.isi, arahan: '', penuh: false }, web = r.permukaan === 'web', simpanan = this.balasan.get(r.sesi), akhir = simpanan?.senarai.at(-1),
        jawapan = jenis === 'siap' && akhir && akhir.masa >= r.masa - (r.tempoh ?? 10_000) ? akhir.teks : ''; // hanya jawapan bagi prompt yang sama
      hasil.push({ sesi: r.sesi, tahan: tid, susun: perlu ? 0 : jenis === 'ralat' ? 1 : jenis === 'siap' ? (r.kunci === 'lama' ? 4 : 2) : 3, kad: {
        id, sesi: simpanan?.id ?? '', jenis, app: r.app, tempat: tempat(r.app, r.permukaan), projek: r.projek, sejak: r.masa, tempoh: r.tempoh, ...b, jawapan: jawapan === r.isi ? '' : jawapan, soalan: q,
        tajuk: T(jenis === 'kebenaran' ? 'Perlukan kebenaran' : perlu ? 'Perlukan jawapan' : jenis === 'siap' ? 'Siap!' : jenis === 'ralat' ? 'Ada ralat' : jenis === 'fikir' ? 'Sedang fikir' : 'Sedang buat'),
        boleh: p ? 'jawab' : web && r.pautan && (perlu || jenis === 'siap') ? 'buka' : perlu ? 'laptop' : 'tiada', pautan: r.pautan,
      } });
    };
    const rekod = this.o.otak.rekod(kini);
    for (const r of rekod) { const t = cari(r); tambah(r, t); if (t) tahan.delete(t); }
    // Permintaan yang sampai sebelum peristiwa status, atau sesi Siap yang bubblenya dah ditutup di laptop.
    for (const [tid, p] of [...tahan]) {
      const sesi = `${p.app}:${p.sesi}`; if (p.peristiwa === 'Stop' && rekod.some((r) => r.sesi === sesi)) { tahan.delete(tid); continue; }
      tambah(dariPermintaan(p, sesi, kini), tid);
    }
    for (const k of this.id.keys()) if (!guna.has(k)) this.id.delete(k);
    return hasil.sort((a, b) => a.susun - b.susun || b.kad.sejak - a.kad.sejak).slice(0, 20);
  }

  private jawab(m: MesejJawab): MesejHasil {
    const balas = (sebab: MesejHasil['sebab']): MesejHasil => { this.o.log(`telefon: jawab ${m.buat} ${sebab}`); return { v: 1, t: 'hasil', masa: Date.now(), id: m.id, sebab }; };
    const x = this.kad(Date.now()).find((k) => k.kad.id === m.id);
    if (!x) return balas('dah_dijawab');
    if (!x.tahan) return balas('laptop');
    const { sebab, p } = this.o.tunggu.jawab(x.tahan, m);
    if (sebab !== 'dihantar' || !p) return balas(sebab);
    // Id mati di sini juga, supaya mesej yang dirakam tak boleh menjawab permintaan serupa kemudian.
    for (const [k, x] of this.id) if (x.id === m.id) this.id.delete(k);
    this.o.terima(dahDijawab(p));
    return balas('dihantar');
  }

  /** Dipanggil setiap saat dan selepas setiap peristiwa. */
  kemaskini(kini: number): void {
    if (this.pasangan && this.pasangan.tamat <= kini) { this.pasangan = null; this.aturSambungan(); this.hantarToken(); this.o.berubah(); }
    if (!this.s?.rahsia) return;
    const sesi = this.sesi(kini), semua = this.kad(kini), kad = semua.map((x) => x.kad); this.semakNotis(kad);
    if (!this.bilangan) return;
    const senarai = this.o.otak.senarai(kini), mod = this.o.mod(), k = this.o.otak.keadaan(), bahasa = this.o.bahasa.baca();
    const kunciBaru = JSON.stringify([bahasa, mod, k, kad, sesi, senarai.jumlah, senarai.baris.map((b) => [b.ikon, b.tajuk])]);
    if (kunciBaru === this.kunciAkhir && kini - this.masaAkhir < 10_000) return; // teks masa berubah setiap saat: cukup sekali setiap 10 saat
    this.kunciAkhir = kunciBaru; this.masaAkhir = kini;
    this.hantar({ v: 1, t: 'keadaan', masa: kini, mod, k, kad, senarai, kunciPush: this.s.vapid.awam, sesi, bahasa });
  }

  // ---------- Notifikasi ----------
  /** Terus dihantar sebaik kad itu muncul, sekali sahaja, walaupun user sedang guna laptop. */
  private semakNotis(kad: KadTelefon[]): void {
    const n = this.o.notifikasi(), l = this.s!.langganan, ada = new Set(kad.map((k) => k.id));
    for (const id of this.dihantar) if (!ada.has(id)) this.dihantar.delete(id);
    for (const k of kad) {
      const perlu = PERLU.has(k.jenis), jenis = k.jenis === 'plan' ? 'jawapan' : k.jenis;
      if (this.dihantar.has(k.id) || jenis === 'kerja' || jenis === 'fikir') continue;
      this.dihantar.add(k.id);
      if (!l || !n.semua || !n.telefon || !n[jenis] || !(k.app === 'vscode' || n[k.app])) continue;
      const isi = [k.arahan ? `${k.isi} ${potong(k.arahan, 160)}` : k.isi, [perlu || k.jenis === 'ralat' ? '' : NAMA_APP[k.app], k.projek, k.tempat].filter(Boolean).join(' · ')].join('\n');
      void this.tolak({ tajuk: k.tajuk, isi, id: k.id, perlu, lencana: kad.filter((x) => PERLU.has(x.jenis)).length }).then((h) => { if (h === 'putus') this.dihantar.delete(k.id); }); // tiada internet: cuba lagi selagi kad itu masih ada
    }
  }
  private async tolak(n: { tajuk: string; isi: string; id: string; perlu: boolean; lencana: number }): Promise<HasilTolak> {
    const s = this.s, l = s?.langganan; if (!s || !l) return 'gagal';
    const h = await tolak(l, { tajuk: n.tajuk, isi: n.isi, pautan: n.id ? `${s.alamat}/?i=${n.id}` : `${s.alamat}/`, lencana: n.lencana, ttl: n.perlu ? 43_200 : 14_400 }, { vapid: s.vapid, sub: s.alamat, ...(this.o.ambil ? { ambil: this.o.ambil } : {}) });
    this.o.log(`telefon: notifikasi ${h}`);
    if (h === 'mati' && s.langganan === l) { s.langganan = null; this.simpan(); this.o.berubah(); }
    return h;
  }
  async ujian(): Promise<boolean> { return await this.tolak({ tajuk: 'PixelMe', isi: T('Sambungan berjaya.'), id: '', perlu: false, lencana: 0 }) === 'ok'; }

  private async widget(k: SaizWidget): Promise<string | null> {
    const r = this.s?.rahsia; if (!r) return null;
    const kini = Date.now(), kad = this.kad(kini)[0]?.kad ?? null; this.s!.dilihat = kini;
    const w = await this.o.lukis(k, { bahasa: this.o.bahasa.baca().kod, mod: this.o.mod(), k: this.o.otak.keadaan(), kad, senarai: this.o.otak.senarai(kini), masa: kini });
    return tutup({ v: 1, t: 'widget', masa: kini, ...w, kerja: this.o.otak.keadaan() !== 'RELAKS' } satisfies MesejWidget, kunci(r, 'ke-telefon'));
  }

  /** Laptop perlu kekal berjaga: guna pengecas, selagi ada sesi. Guna bateri, hanya semasa AI bekerja atau menunggu. */
  perluJaga(bateri: boolean): boolean { return this.disambung && (bateri ? this.o.otak.keadaan() !== 'RELAKS' : this.o.otak.adaSesi()); }
}

function dariPermintaan(p: Permintaan, sesi: string, kini: number): Rekod {
  const siap = p.peristiwa === 'Stop', app: App = p.app, asas = { sesi, app, permukaan: p.permukaan, projek: p.projek, tajuk: '', pautan: '', masa: Math.min(p.masa, kini), tempoh: null };
  return siap ? { ...asas, jenis: 'siap', kunci: 'lama', isi: T('Kerja dah selesai.') } : { ...asas, jenis: jenisKad(p) === 'kebenaran' ? 'kebenaran' : 'jawapan', kunci: p.kunci, isi: T('{app} tunggu jawapan.', { app: NAMA_APP[app] }) };
}
