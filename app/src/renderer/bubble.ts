import { hantar, Papan, sediaFon, terima } from './base.ts';
import { lukisBubble, saizBubble } from './draw-bubble.ts';
import { susunBubble } from '../layout.ts';
import { setBahasa } from '../language.ts';

const papan = new Papan(document.body);
await sediaFon();
terima('bubble:papar', ({ bahasa, no, bubble, butang, jumlah, G }) => {
  setBahasa(bahasa);
  const ukuran = bubble && saizBubble(bubble, G.sf), s = susunBubble(G, ukuran, butang);
  if (!s) papan.kosong();
  else {
    const siap = papan.mula(s.tetingkap.w, s.tetingkap.h, G.sf);
    lukisBubble(papan, s, bubble, ukuran, jumlah, { bubble: () => hantar('bubble:klik', bubble!.id), hamburger: () => hantar('bubble:hamburger'), sesi: () => hantar('bubble:sesi'), izin: (i) => hantar('bubble:izin', i) });
    siap();
  }
  hantar('bubble:susun', { no, susunan: s });
});
hantar('bubble:sedia');
