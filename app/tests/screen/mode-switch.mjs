// Tukar mod 20 kali: tetingkap avatar mesti kekal di piksel yang sama.
import { halaman, jeda, semak, tamat, tetingkap } from './base.mjs';
const js = await halaman('avatar'), kini = () => tetingkap().filter((t) => t.w === 840).map((t) => `${t.x},${t.y}`).join();
const mula = kini(); let sama = true;
for (let i = 0; i < 20; i++) { await js("pixelme.hantar('panel:aksi',{jenis:'mod'});1"); await jeda(60); if (kini() !== mula) sama = false; }
semak('tukar mod 20 kali: tetingkap tak beranjak', sama, mula);
tamat();
