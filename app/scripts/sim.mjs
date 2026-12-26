// Simulator: npm run sim -- <senario> [--data=folder]. Hantar peristiwa palsu melalui pelayan sebenar.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const arg = process.argv.slice(2), dir = arg.find((a) => a.startsWith('--data='))?.slice(7) ?? join(process.env.APPDATA, 'PixelMe');
const { port, token } = JSON.parse(readFileSync(join(dir, 'runtime.json'), 'utf8'));
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
export async function hantar(jenis, x = {}) {
  const r = await fetch(`http://127.0.0.1:${port}/peristiwa`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PixelMe-Token': token },
    body: JSON.stringify({ v: 1, app: 'claude-code', permukaan: 'terminal', sesi: 'sim', projek: 'projek-web', jenis, masa: Date.now(), ...x }) });
  if (r.status !== 204) throw new Error(`pelayan jawab ${r.status}`);
}
const kunci = 'Bash:1';
const senario = {
  buka: () => hantar('buka'),
  fikir: () => hantar('prompt', { tajuk: 'Baiki borang log masuk' }),
  kerja: async () => { await senario.fikir(); await jeda(1500); await hantar('alat', { kunci }); },
  siap: () => hantar('siap', { teks: 'Borang log masuk dah dibaiki dan 12 ujian lulus.' }),
  biasa: async () => { await senario.kerja(); await jeda(8000); await hantar('alat_siap', { kunci }); await senario.siap(); },
  allow: async () => { await senario.kerja(); await hantar('perlu_allow', { kunci, teks: 'npm install' }); },
  lulus: () => hantar('alat_siap', { kunci }),
  jawapan: async () => { await senario.fikir(); await hantar('perlu_jawapan', { app: 'codex', sesi: 'sim2', projek: 'portfolio', tajuk: 'Portfolio', kunci: 'request_user_input', teks: 'nak guna tema cerah atau gelap?' }); },
  ralat: () => hantar('ralat', { teks: 'rate_limit' }),
  batal: () => hantar('batal'),
  tiga: async () => {
    await hantar('prompt', { app: 'chatgpt', permukaan: 'web', sesi: 's1', projek: '', tajuk: 'Ringkaskan nota minggu 10' });
    await hantar('prompt', { sesi: 's2', tajuk: 'Baiki borang log masuk' }); await hantar('alat', { sesi: 's2', kunci });
    await hantar('prompt', { app: 'codex', sesi: 's3', tajuk: 'Pasang pakej npm' }); await hantar('perlu_allow', { app: 'codex', sesi: 's3', kunci, teks: 'npm install' });
  },
  bersih: async () => { for (const [app, sesi] of [['claude-code', 'sim'], ['codex', 'sim2'], ['chatgpt', 's1'], ['claude-code', 's2'], ['codex', 's3']]) await hantar('tutup', { app, sesi }); },
};
const nama = arg.filter((a) => !a.startsWith('--'));
if (!nama.length || nama.some((n) => !senario[n])) { console.log(`Senario: ${Object.keys(senario).join(', ')}`); process.exit(1); }
for (const n of nama) { await senario[n](); console.log(`dihantar: ${n}`); }
