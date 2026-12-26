// Kecilkan fail gambar untuk telefon, dalam tetingkap tersembunyi yang bersandbox. Dipanggil oleh LukisGambar dalam src/main/widget-renderer.ts.
// Gambar dilukis semula, jadi metadata seperti lokasi GPS tak ikut keluar. SVG dalam <img> tak menjalankan skrip atau mengambil fail lain.
const HAD_SISI = 2400;
(window as unknown as { lukis: unknown }).lukis = async (url: string, had: number): Promise<{ png: string; w: number; h: number }> => {
  const e = new Image(); e.src = url; await e.decode(); const w = e.naturalWidth, h = e.naturalHeight; if (!w || !h) throw new Error('tiada saiz');
  const k = document.createElement('canvas'), c = k.getContext('2d')!;
  // PNG dahulu, sebab tulisan dalam tangkapan skrin kekal tajam. Kalau terlalu besar JPEG, kemudian kecilkan. SVG boleh dibesarkan untuk skrin 3x.
  for (let s = Math.min(url.startsWith('data:image/svg') ? 3 : 1, HAD_SISI / Math.max(w, h)); s > 0.02; s *= 0.75) {
    k.width = Math.max(1, Math.round(w * s)); k.height = Math.max(1, Math.round(h * s)); c.imageSmoothingQuality = 'high'; c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, k.width, k.height); c.drawImage(e, 0, 0, k.width, k.height);
    for (const jenis of ['image/png', 'image/jpeg']) { const png = k.toDataURL(jenis, 0.85).split(',')[1]!; if (png.length <= had) return { png, w, h }; }
  }
  throw new Error('terlalu besar');
};
