import { zUI } from '../../data/drawing.js';
import { hantar, Papan, sediaFon, terima } from './base.ts';
import { lukisPanel, saizPanel } from './draw-panel.ts';

const papan = new Papan(document.body);
await sediaFon();
terima('panel:papar', ({ data, sf }) => {
  const { w, h } = saizPanel(data), u = zUI(sf) / sf, siap = papan.mula(w * u, h * u, sf);
  lukisPanel(papan, data, (a) => hantar('panel:aksi', a)); siap();
  hantar('panel:saiz', { w, h });
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') hantar('panel:tutup'); });
hantar('panel:sedia');
