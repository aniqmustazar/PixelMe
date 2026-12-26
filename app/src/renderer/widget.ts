// Gambar widget iPhone, dilukis dalam tetingkap tersembunyi di laptop. Dipanggil oleh src/main/widget-renderer.ts.
import M from '../../data/sprite.json';
import TEL from '../../data/phone.json';
import type { DataSprite } from '../types.ts';
import type { Helaian } from '../phone/draw.ts';
import type { KotakWidget, SaizWidget } from '../phone/messages.ts';
import { isiPutus, isiWidget, lukisWidget, type DataWidget } from '../phone/widget.ts';
import { setBahasa } from '../language.ts';
import { Papan, sediaFon } from './base.ts';

const p = new Papan(document.body);
const sedia = Promise.all([sediaFon(), ...Object.entries((M as unknown as DataSprite).helaian).map(async ([id, x]) => [id, await createImageBitmap(await (await fetch(encodeURIComponent(x.fail))).blob())] as const)]).then(([, ...h]) => Object.fromEntries(h) as Helaian);
(window as unknown as { lukis: unknown }).lukis = async (k: SaizWidget, d: DataWidget, putus: boolean): Promise<KotakWidget[]> => {
  setBahasa(d.bahasa); const h = await sedia, [w, t] = TEL.widget[k] as [number, number], siap = p.mula(w, t, devicePixelRatio), isi = putus ? isiPutus(d.mod, d.masa) : isiWidget(p, d, k);
  const kotak = lukisWidget(p, h, k, isi, d.senarai); siap();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return kotak.map((b) => ({ ...b, id: isi.id ?? '' }));
};
