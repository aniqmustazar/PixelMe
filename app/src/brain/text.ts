import type { App, IsiBubble, JenisBubble, Permukaan } from '../types.ts';
import { T } from '../language.ts';

export const NAMA_APP: Record<App, string> = { 'claude-code': 'Claude Code', codex: 'Codex', 'claude-chat': 'Claude', chatgpt: 'ChatGPT', vscode: 'VS Code' };

export function potong(s: string, n: number): string {
  const a = [...s.replace(/\s+/g, ' ').trim()];
  return a.length <= n ? a.join('') : a.slice(0, n - 1).join('').trimEnd() + '…';
}

export function tutupRahsia(s: string): string {
  return s
    .replace(/\b(?:sk|pk|rk|ghp|gho|ghu|ghs|github_pat|glpat|xox[abprs]|npm|hf)[-_][\w-]{6,}/g, '•••')
    .replace(/\b(?:AKIA|ASIA)[A-Z0-9]{8,}|\bAIza[\w-]{10,}|\beyJ[\w-]{8,}(?:\.[\w-]*)*/g, '•••')
    .replace(/(:\/\/[^\s:/@]+:)[^\s@]+@/g, '$1•••@')
    .replace(/\b(Bearer|Basic)\s+\S+/gi, '$1 •••')
    .replace(/((?:pass(?:word|wd)?|pwd|token|secret|kata[ _-]?laluan|api[_-]?key|access[_-]?key|private[_-]?key|credential)\w*["']?\s*(?:[=:]\s*|\s+(?=\S*\d)))("[^"]*"?|'[^']*'?|\S+)/gi, '$1•••')
    .replace(/\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Z])(?=[A-Za-z0-9_-]*[a-z])[A-Za-z0-9_-]{32,}\b/g, '•••');
}

/** Ayat pertama jawapan akhir AI, tanpa markdown, blok kod dan URL. */
export function ringkasan(s: string): string {
  const baris = s
    .replace(/```[\s\S]*?(?:```|$)/g, '\n')
    .replace(/!?\[([^\]]*)\]\([^)]*\)?/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .split('\n')
    .map((b) => b.replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+)+/, '').replace(/[*_~]{2,}|`/g, '').replace(/(^|\s)[*_](\S[^*_]*)[*_](?=\W|$)/g, '$1$2').replace(/\s+/g, ' ').trim())
    .find((b) => /[\p{L}\p{N}]/u.test(b) && !b.startsWith('|'));
  if (!baris) return T('Kerja dah selesai.');
  return potong(tutupRahsia(/^.*?[.!?](?=\s|$)/.exec(baris)?.[0] ?? baris), 90);
}

/** Tanda markdown dibuang di luar blok kod. */
const tanpaTanda = (s: string): string => s.split(/^[ \t]*```.*\n?/m).map((x, i) => (i % 2 ? x : x.replace(/^#{1,6}\s+/gm, '').replace(/^(\s*)[-*]\s+/gm, '$1• ').replace(/\*\*|`/g, ''))).join('');
/** Jawapan akhir AI untuk dibaca di telefon, dengan format asalnya. Helper memotong pada 4000 aksara. */
export function jawapanPenuh(s: string): string {
  // Tanda seperti **password:** boleh menyorokkan rahsia daripada tutupRahsia. Kalau hasilnya tak sama dengan teks tanpa tanda, hantar yang tanpa tanda.
  const asal = tutupRahsia(s), biasa = tutupRahsia(tanpaTanda(s)), pilih = tanpaTanda(asal) === biasa ? asal : biasa, terbuka = (pilih.match(/^[ \t]*```/gm)?.length ?? 0) % 2;
  return pilih.replace(/\n{3,}/g, '\n\n').trim() + (s.length >= 3999 ? `${terbuka ? '\n```' : ''}\n\n${T('… Selebihnya di laptop.')}` : '');
}

/** Nama alat yang dikenali pada Claude Code dan Codex. */
export const ALAT = { arahan: /^(bash|powershell|shell|local_shell|shell_command|exec_command|unified_exec)$/i, fail: /^(edit|write|multiedit|notebookedit|apply_patch)$/i, laman: /^web_?fetch$/i };
export function tindakan(kunci: string, teks: string): string {
  const alat = kunci.split(':')[0] ?? '', nama = alat.split('__').at(-1) ?? alat;
  const bersih = tutupRahsia(teks);
  const fail = (p: string) => p.trim().split(/[\\/]/).at(-1) ?? '';
  if (ALAT.arahan.test(alat) && bersih) return potong(`${T('jalankan arahan')}: ${bersih}`, 60);
  if (ALAT.fail.test(alat)) {
    const f = /\*\*\* (?:Add|Update|Delete) File: ([^\n]+)/.exec(teks)?.[1] ?? (alat.toLowerCase() === 'apply_patch' ? '' : teks);
    return f ? potong(`${T('ubah fail')}: ${fail(f)}`, 60) : T('ubah fail');
  }
  if (ALAT.laman.test(alat) && URL.canParse(teks)) return potong(`${T('buka laman')}: ${new URL(teks).hostname}`, 60);
  return nama && nama !== 'web' ? potong(`${T('guna alat')}: ${nama}`, 60) : T('guna satu alat');
}

export const tempat = (app: App, p: Permukaan): string =>
  p === 'terminal' ? 'terminal' : p === 'vscode' ? 'VS Code' : p === 'web' ? 'browser' : app === 'claude-code' || app === 'claude-chat' ? T('app {nama}', { nama: 'Claude' }) : T('app {nama}', { nama: 'ChatGPT' });

export function masa(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60);
  if (s < 60) return `${s} s`;
  return m < 60 ? `${m} min` : T('{j} j {m} min', { j: Math.floor(m / 60), m: m % 60 });
}

export function sebabRalat(jenis: string): string {
  if (/rate_limit|billing|usage|quota/i.test(jenis)) return T('Had penggunaan dah sampai. Cuba lagi nanti.');
  if (/auth|credential|oauth|account/i.test(jenis)) return T('Perlu log masuk semula.');
  if (/server_error|overloaded|unavailable/i.test(jenis)) return T('Pelayan sibuk. Cuba lagi sekejap.');
  return T('Kerja terhenti sebab ralat.');
}

const sambung = (...b: string[]) => b.filter(Boolean).join(' · ');
export function isiBubble(id: string, jenis: JenisBubble, s: { app: App; permukaan: Permukaan; projek: string; tajuk: string }, teks: string, kunci: string, tempoh: number | null): IsiBubble {
  const app = NAMA_APP[s.app], chat = s.app === 'claude-chat' || s.app === 'chatgpt', sumber = sambung(app, s.projek);
  if (jenis === 'siap') return chat
    ? { id, jenis, tajuk: T('Siap!'), isi: s.tajuk ? T('Jawapan untuk "{tajuk}" dah siap.', { tajuk: s.tajuk }) : T('Jawapan dah siap.'), sumber: app }
    : { id, jenis, tajuk: T('Siap!'), isi: ringkasan(teks), sumber: sambung(sumber, tempoh === null ? '' : masa(tempoh)) };
  if (jenis === 'kebenaran') return { id, jenis, tajuk: T('Perlukan kebenaran'), isi: T('{app} nak {buat}', { app, buat: tindakan(kunci, teks) }), sumber: sambung(s.projek, T('luluskan di {tempat}', { tempat: tempat(s.app, s.permukaan) })) };
  if (jenis === 'jawapan') return { id, jenis, tajuk: T('Perlukan jawapan'), isi: kunci.startsWith('ExitPlanMode') ? T('Plan dah siap. Semak dan luluskan.') : teks ? T('{app} tanya: {soalan}', { app, soalan: potong(tutupRahsia(teks), 120) }) : T('{app} tunggu jawapan.', { app }), sumber };
  return { id, jenis, tajuk: T('Ada ralat'), isi: sebabRalat(teks), sumber };
}
