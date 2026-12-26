import { zUI } from '../../data/drawing.js';
import { hantar, Papan, sediaFon, terima } from './base.ts';
import { lukisPanel, saizPanel } from './draw-panel.ts';
import { setBahasa } from '../language.ts';

const papan = new Papan(document.body);
await sediaFon();
terima('panel:papar', ({ bahasa, data, sf }) => {
  setBahasa(bahasa);
  const { w, h } = saizPanel(data, sf), u = zUI(sf) / sf, siap = papan.mula(w * u, h * u, sf);
  lukisPanel(papan, data, (a) => hantar('panel:aksi', a)); siap();
  hantar('panel:saiz', { w, h });
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') hantar('panel:tutup'); });
hantar('panel:sedia');
