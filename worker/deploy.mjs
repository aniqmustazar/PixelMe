// Pasang rumah dalam akaun Cloudflare user. Jalankan hanya selepas user kata ok: node deploy.mjs masuk | pasang | keluar | buang
import { spawnSync } from 'node:child_process';
import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { persekitaran, wrangler } from './local.mjs';
const dir = import.meta.dirname, failNama = join(dir, '../out/worker-name.txt'), langkah = process.argv[2];
/** `papar`: tunjuk terus, untuk log masuk. Kalau tidak, output dipulangkan supaya emel akaun tak tercetak. */
function w(hujah, { papar = false, input } = {}) {
  const { CI, ...env } = persekitaran, r = spawnSync(process.execPath, [wrangler, ...hujah], { cwd: dir, env: papar ? env : { ...env, CI }, encoding: 'utf8', input, stdio: papar ? 'inherit' : 'pipe' });
  if (r.status !== 0) { if (!papar) console.error(`${r.stdout}${r.stderr}`.replace(/[\w.+-]+@[\w.-]+/g, '(emel)')); console.error(`Gagal: wrangler ${hujah[0]}`); process.exit(1); } return r.stdout ?? '';
}
function nama() { if (!existsSync(failNama)) { mkdirSync(join(failNama, '..'), { recursive: true }); writeFileSync(failNama, `pixelme-${Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[randomInt(36)]).join('')}`); } return readFileSync(failNama, 'utf8').trim(); }
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
const soket = (alamat, rahsia) => new Promise((ok) => { const s = new WebSocket(`${alamat.replace('http', 'ws')}/api/ws`, ['pixelme', `laptop.${rahsia}`]); s.onopen = () => s.send('{"t":"token","hash":[]}'); s.onmessage = (e) => { ok(JSON.parse(e.data).t); s.close(); }; s.onclose = (e) => ok(e.code); s.onerror = () => undefined; setTimeout(() => ok('senyap'), 8000); });

if (langkah === 'masuk') w(['login', '--scopes', 'account:read', 'user:read', 'workers:write', 'workers_scripts:write'], { papar: true });
else if (langkah === 'keluar') w(['logout'], { papar: true });
else if (langkah === 'buang') { w(['delete', '--name', nama(), '--force']); console.log('Rumah dibuang.'); }
else if (langkah === 'pasang') {
  const bina = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: join(dir, '../app'), stdio: 'inherit' }); if (bina.status !== 0) process.exit(1);
  const alamat = /https:\/\/[\w-]+\.[\w-]+\.workers\.dev/.exec(w(['deploy', '--name', nama()]))?.[0]; if (!alamat) throw new Error('alamat tiada dalam jawapan wrangler');
  const rahsia = randomBytes(32).toString('base64url'); w(['secret', 'put', 'RAHSIA_LAPTOP', '--name', nama()], { input: rahsia });
  // Durable Object yang bermula sebelum rahsia sampai menyimpan env lama selagi ada permintaan. Jadi diam dahulu, jangan ketuk berulang kali.
  let masuk; for (const saat of [20, 20, 30, 40]) { await jeda(saat * 1000); masuk = await soket(alamat, rahsia); if (masuk === 'token_ok' || masuk === 'telefon') break; }
  const laman = await fetch(alamat), semak = { 'laptop boleh masuk': masuk === 'token_ok' || masuk === 'telefon', 'rahsia salah ditolak': await soket(alamat, randomBytes(32).toString('base64url')) === 4401, 'tanpa token ditolak': (await fetch(`${alamat}/api/widget?k=kecil`)).status === 401, 'app web ada': laman.status === 200 && /default-src 'none'/.test(laman.headers.get('content-security-policy') ?? '') };
  for (const [n, ok] of Object.entries(semak)) console.log(ok ? 'LULUS' : 'GAGAL', n); if (Object.values(semak).includes(false)) process.exit(1);
  const data = join(process.env.APPDATA, 'PixelMe'); mkdirSync(data, { recursive: true }); writeFileSync(join(data, 'rumah.json'), JSON.stringify({ alamat, rahsia })); // PixelMe pindahkan ke simpanan bersulit dan padam fail ini
  console.log('Rumah siap. Buka semula PixelMe, klik kanan avatar, Sambung telefon.');
} else { console.log('Guna: node deploy.mjs masuk | pasang | keluar | buang'); process.exit(1); }
