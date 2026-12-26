// Fasa 10A: user sendiri menekan butang pada sesi AI sebenar, sebelum hook ditulis ke tetapan sebenar. npm run test:hook. Ctrl+C untuk berhenti.
// Skrip ini hanya menyediakan. Ia tak pernah menekan apa-apa.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { akar, DATA, log, PORT } from '../tests/screen/base.mjs';
import { bash, bukaIphone, cdp, mulaSemua, pautanQr } from '../tests/screen/phone-base.mjs';
import { buang, milikJawab, pasang } from '../src/main/hook-files.ts';
const uji = join(akar, 'out/uji-hook'), helper = join(akar, 'helper/bin/pixelme-helper.exe'), tulis = (f, s) => { mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, s); };
/** Hook jawapan sahaja: hook status yang dah dipasang akan ikut PIXELME_DATA ke versi ujian. */
const jawabSahaja = (s) => buang(pasang({}, s, helper, true), (h) => !milikJawab(h));
tulis(join(uji, 'claude/tetapan.json'), JSON.stringify(jawabSahaja('claude'), null, 2)); tulis(join(uji, 'codex/.codex/hooks.json'), JSON.stringify(jawabSahaja('codex'), null, 2));
const cmd = (nama, isi) => tulis(join(uji, `${nama}.cmd`), ['@echo off', `set "PIXELME_DATA=${DATA.replaceAll('/', '\\')}"`, `cd /d "%~dp0${nama}"`, isi, 'pause', ''].join('\r\n'));
// Mod paling ketat untuk sesi ini sahaja, supaya soalan Allow memang keluar.
cmd('claude', 'claude --permission-mode manual --settings tetapan.json'); cmd('codex', 'codex -s read-only -a on-request');
const R = await mulaSemua(8793); let c; const tutup = () => { c?.kill(); try { bash('scripts/stop-dev.sh'); } catch { /* dah berhenti */ } R.tutup(); process.exit(0); }; process.on('SIGINT', tutup);
const pautan = await pautanQr(join(akar, 'out/uji-hook/qr.png')); c = bukaIphone('--nampak'); c.on('exit', tutup); await (await cdp(PORT + 1)).hantar('Page.navigate', { url: pautan });
for (let i = 0; i < 50 && !log().includes('telefon: disambung'); i++) await new Promise((r) => setTimeout(r, 200));
console.log(`Sedia. Klik dua kali:\n  ${join(uji, 'claude.cmd')}\n  ${join(uji, 'codex.cmd')}\nTutup tetingkap telefon untuk berhenti.`);
