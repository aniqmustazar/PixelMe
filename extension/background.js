"use strict";
(() => {
  // src/extension/background.ts
  var PORT = Array.from({ length: 10 }, (_, i) => 47813 + i);
  var pos = (port, laluan, isi) => fetch(`http://127.0.0.1:${port}${laluan}`, {
    method: "POST",
    signal: AbortSignal.timeout(1500),
    credentials: "omit",
    ...isi ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) } : {}
  });
  async function cariPort() {
    for (const p of PORT) try {
      if ((await pos(p, "/hai")).headers.get("X-PixelMe") === "1") {
        await chrome.storage.session.set({ port: p });
        return p;
      }
    } catch {
    }
    return null;
  }
  async function hantar(p) {
    const simpan = (await chrome.storage.session.get("port"))["port"];
    if (typeof simpan === "number") try {
      if ((await pos(simpan, "/peristiwa", p)).headers.get("X-PixelMe") === "1") return;
    } catch {
    }
    const port = await cariPort();
    if (port) await pos(port, "/peristiwa", p);
  }
  var giliran = Promise.resolve();
  var beratur = (f) => giliran = giliran.then(f).catch(() => {
  });
  chrome.runtime.onMessage.addListener((m, pengirim, jawab) => {
    if (m?.pemilih) {
      void fetch(chrome.runtime.getURL("selectors.json")).then((r) => r.json()).then(jawab);
      return true;
    }
    if (typeof m?.tunggu === "number") {
      setTimeout(() => jawab(true), Math.min(m.tunggu, 5e3));
      return true;
    }
    if (!m?.peristiwa) return;
    const p = m.peristiwa, tab = `tab${pengirim.tab?.id}`;
    void beratur(async () => {
      if (p.jenis === "tutup") await chrome.storage.session.remove(tab);
      else await chrome.storage.session.set({ [tab]: { app: p.app, sesi: p.sesi } });
      await hantar(p);
    }).then(() => jawab(true));
    return true;
  });
  chrome.tabs.onRemoved.addListener((id) => void beratur(async () => {
    const k = `tab${id}`, s = (await chrome.storage.session.get(k))[k];
    if (!s) return;
    await chrome.storage.session.remove(k);
    await hantar({ v: 1, ...s, permukaan: "web", jenis: "tutup", masa: Date.now() });
  }));
})();
