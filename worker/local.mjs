// Jalankan rumah di laptop sahaja (127.0.0.1), tanpa akaun Cloudflare. Pulangkan { alamat, rahsia, tutup }.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
const dir = import.meta.dirname, keluar = join(dir, '../out/wrangler');
export const persekitaran = { ...process.env, WRANGLER_SEND_METRICS: 'false', XDG_CONFIG_HOME: keluar, WRANGLER_LOG_PATH: join(keluar, 'log'), WRANGLER_REGISTRY_PATH: join(keluar, 'daftar'), CI: '1' };
export const wrangler = join(dir, 'node_modules/wrangler/bin/wrangler.js');
export async function mulaTempatan(port = 8787, { rahsia = randomBytes(32).toString('base64url'), kekal = false } = {}) {
  const simpan = join(keluar, `data-${port}`); if (!kekal) rmSync(simpan, { recursive: true, force: true }); mkdirSync(simpan, { recursive: true });
  const c = spawn(process.execPath, [wrangler, 'dev', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(port + 1000), '--persist-to', simpan, '--var', `RAHSIA_LAPTOP:${rahsia}`], { cwd: dir, env: persekitaran, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; c.stdout.on('data', (d) => { log += d; }); c.stderr.on('data', (d) => { log += d; });
  const alamat = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) { try { if ((await fetch(`${alamat}/api/widget`)).status === 401) break; } catch { /* belum hidup */ } if (i > 150 || c.exitCode !== null) throw new Error(`rumah tak hidup:\n${log}`); await new Promise((r) => setTimeout(r, 200)); }
  // workerd ialah anak kepada wrangler, jadi hentikan pokok proses ini sahaja.
  return { alamat, rahsia, log: () => log, tutup: () => { try { execFileSync('taskkill', ['/F', '/T', '/PID', String(c.pid)], { stdio: 'ignore' }); } catch { /* dah mati */ } } };
}
if (process.argv[1] === import.meta.filename) { const r = await mulaTempatan(Number(process.argv[2] ?? 8787), { kekal: true }); console.log(r.alamat); process.on('SIGINT', () => { r.tutup(); process.exit(0); }); }
