// Rajah Mermaid daripada jawapan AI, dilukis dalam tetingkap tersembunyi di laptop. Dipanggil oleh LukisRajah dalam src/main/widget-renderer.ts.
// Kod rajah tak dipercayai: halaman ini tiada preload dan tiada rahsia, dan CSP dalam main.ts menghalang rangkaian. Yang keluar hanya gambar.
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true, theme: 'base', look: 'classic', fontFamily: 'Poppins', flowchart: { nodeSpacing: 30, rankSpacing: 40, minNodeWidth: 0 }, sequence: { width: 110, actorMargin: 30 }, pie: { legendPosition: 'bottom' }, // rapat, supaya muat pada telefon
  themeVariables: { fontSize: '16px', primaryColor: '#E6EBF6', primaryTextColor: '#272A3C', primaryBorderColor: '#4460A4', lineColor: '#4D4452', secondaryColor: '#FFF1CC', tertiaryColor: '#F6F8FD', edgeLabelBackground: '#FFFFFF' },
});
(window as unknown as { lukis: unknown }).lukis = async (kod: string): Promise<{ w: number; h: number }> => {
  await Promise.all(['500 16px Poppins', '700 16px Poppins'].map((f) => document.fonts.load(f))); // Mermaid mengukur tulisan semasa melukis
  document.body.innerHTML = (await mermaid.render('rajah', kod)).svg;
  const e = document.querySelector('svg')!, v = e.viewBox.baseVal, w = Math.ceil(v?.width || e.getBoundingClientRect().width), h = Math.ceil(v?.height || e.getBoundingClientRect().height);
  e.style.maxWidth = 'none'; e.style.width = `${w}px`; e.style.height = `${h}px`;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { w, h };
};
