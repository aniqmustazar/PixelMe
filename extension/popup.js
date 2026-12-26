"use strict";
(() => {
  // src/extension/popup.ts
  var $ = (id) => document.getElementById(id);
  var butang = $("rakam");
  var hasil = $("hasil");
  var nota = $("nota");
  var salin = $("salin");
  async function papar() {
    const r = (await chrome.storage.local.get("rakaman"))["rakaman"];
    hasil.hidden = salin.hidden = typeof r !== "string";
    if (typeof r === "string") hasil.value = r;
  }
  butang.onclick = async () => {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      await chrome.tabs.sendMessage(t.id, { rakam: true });
      await chrome.storage.local.remove("rakaman");
      await papar();
      nota.textContent = "Sedang rakam. Hantar satu prompt, kemudian buka semula tetingkap ini selepas 60 saat.";
    } catch {
      nota.textContent = "Buka claude.ai atau chatgpt.com dahulu, muat semula halaman, kemudian cuba lagi.";
    }
  };
  salin.onclick = async () => {
    await navigator.clipboard.writeText(hasil.value);
    nota.textContent = "Dah disalin.";
  };
  void papar();
})();
