import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ikonApp } from './web-icon.mjs';

process.chdir(join(import.meta.dirname, '..'));
const galeri = process.argv.includes('--galeri');
const awam = '../worker/public'; // app web, disiarkan oleh rumah
for (const d of ['dist', awam]) rmSync(d, { recursive: true, force: true }); for (const d of ['dist/ui', awam]) mkdirSync(d, { recursive: true });
// esbuild mengingati folder semasa ia diimport, bukan selepas chdir.
const biasa = { absWorkingDir: process.cwd(), bundle: true, target: 'chrome150', minify: !galeri, legalComments: 'none', logLevel: 'warning' };
await Promise.all([
  build({ ...biasa, entryPoints: ['src/main/main.ts'], outfile: 'dist/main.cjs', platform: 'node', format: 'cjs', target: 'node24', external: ['electron'] }), // node24: kalau tidak, 'node:sqlite' ditulis sebagai 'sqlite' dan app gagal bermula
  build({ ...biasa, entryPoints: ['src/preload.ts'], outfile: 'dist/preload.cjs', platform: 'node', format: 'cjs', external: ['electron'] }),
  build({ ...biasa, entryPoints: ['avatar', 'bubble', 'panel', 'widget', 'picture', ...(galeri ? ['gallery', 'iphone-mockups'] : [])].map((n) => `src/renderer/${n}.ts`), outdir: 'dist/ui', format: 'esm' }),
  build({ ...biasa, minify: true, entryPoints: ['src/renderer/diagram.ts'], outdir: 'dist/ui', format: 'esm' }), // Mermaid: dalam app laptop sahaja, tak pernah ke telefon
  build({ ...biasa, entryPoints: ['src/pwa/app.ts'], outdir: awam, format: 'esm', target: 'safari18' }),
  build({ ...biasa, entryPoints: ['src/scriptable/pixelme.ts'], outfile: `${awam}/pixelme.txt`, format: 'esm', target: 'safari17' }),
  build({ ...biasa, minify: false, entryPoints: ['content', 'background', 'popup'].map((n) => `src/extension/${n}.ts`), outdir: '../extension', format: 'iife', target: 'chrome116' }),
]);
for (const n of ['avatar.html', 'bubble.html', 'panel.html', 'widget.html', 'diagram.html', 'picture.html', 'style.css', ...(galeri ? ['gallery.html', 'iphone-mockups.html'] : [])]) copyFileSync(`src/renderer/${n}`, `dist/ui/${n}`);
for (const d of ['dist/ui', awam]) {
  for (const b of [500, 600, 700]) copyFileSync(`node_modules/@fontsource/poppins/files/poppins-latin-${b}-normal.woff2`, `${d}/poppins-latin-${b}-normal.woff2`);
  copyFileSync('src/phone/phone.css', `${d}/phone.css`); copyFileSync('node_modules/@fontsource/poppins/LICENSE', `${d}/Poppins-LICENSE.txt`);
  cpSync('assets', d, { recursive: true, filter: (f) => !f.endsWith('.ico') });
}
copyFileSync('node_modules/mermaid/LICENSE', 'dist/ui/Mermaid-LICENSE.txt');
writeFileSync('dist/icon.png', ikonApp(192)); // notifikasi Windows
copyFileSync('src/renderer/style.css', `${awam}/style.css`);
for (const n of ['index.html', 'app.css', 'manifest.webmanifest', '_headers']) copyFileSync(`src/pwa/${n}`, `${awam}/${n}`);
for (const n of [180, 192, 512]) writeFileSync(`${awam}/icon${n}.png`, ikonApp(n));
// Terakhir, sebab versinya ialah hash semua fail yang disimpan oleh telefon.
const simpan = readdirSync(awam).filter((f) => f !== '_headers' && !f.endsWith('LICENSE.txt')).sort(), hash = createHash('sha256'); for (const f of simpan) hash.update(f).update(readFileSync(`${awam}/${f}`));
await build({ ...biasa, entryPoints: ['src/pwa/sw.ts'], outdir: awam, format: 'iife', target: 'safari18', define: { VERSI: JSON.stringify(hash.digest('hex').slice(0, 16)), FAIL: JSON.stringify(simpan.map((f) => (f === 'index.html' ? '/' : `/${encodeURIComponent(f)}`))) } });
if (!JSON.parse(readFileSync('package.json', 'utf8')).main) throw new Error('main tiada dalam package.json');
