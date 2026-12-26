const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const butang = $<HTMLButtonElement>('rakam'), hasil = $<HTMLTextAreaElement>('hasil'), nota = $('nota'), salin = $<HTMLButtonElement>('salin');

async function papar(): Promise<void> {
  const r = (await chrome.storage.local.get('rakaman'))['rakaman'];
  hasil.hidden = salin.hidden = typeof r !== 'string';
  if (typeof r === 'string') hasil.value = r;
}
butang.onclick = async () => {
  const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.tabs.sendMessage(t!.id!, { rakam: true });
    await chrome.storage.local.remove('rakaman'); await papar();
    nota.textContent = 'Sedang rakam. Hantar satu prompt, kemudian buka semula tetingkap ini selepas 60 saat.';
  } catch { nota.textContent = 'Buka claude.ai atau chatgpt.com dahulu, muat semula halaman, kemudian cuba lagi.'; }
};
salin.onclick = async () => { await navigator.clipboard.writeText(hasil.value); nota.textContent = 'Dah disalin.'; };
void papar();
