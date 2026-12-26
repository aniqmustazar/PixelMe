import qrcode from 'qrcode-generator';
/** Baris '1' (gelap) dan '0'. Aras M: masih boleh diimbas kalau skrin berkilat. */
export function qr(teks: string): string[] { const q = qrcode(0, 'M'); q.addData(teks); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.isDark(y, x) ? '1' : '0')).join('')); }
