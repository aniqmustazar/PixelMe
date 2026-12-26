"use strict";
(() => {
  // src/extension/signal.ts
  var TAHAN = 1200;
  var TUMBUH = 40;
  var Isyarat = class {
    aktif = false;
    mula = 0;
    kerja = false;
    kad = false;
    asas = Infinity;
    hilang = null;
    laluan = "";
    dihenti = -Infinity;
    /** User tekan Stop atau Esc. */
    henti(t) {
      this.dihenti = t;
    }
    lihat(l) {
      const keluar = [];
      if (!this.aktif) {
        if (!l.henti) return keluar;
        this.aktif = true;
        this.mula = l.t;
        this.kerja = this.kad = false;
        this.asas = Infinity;
        this.hilang = null;
        this.laluan = l.laluan;
        this.dihenti = -Infinity;
        keluar.push("prompt");
      }
      if (l.kad !== this.kad) {
        this.kad = l.kad;
        keluar.push(l.kad ? "perlu_allow" : "dijawab");
        if (!l.kad) this.kerja = true;
      }
      if (l.henti || l.kad) {
        this.hilang = null;
        this.laluan = l.laluan;
        if (!this.kerja && l.t - this.mula >= 1e3) {
          this.asas = Math.min(this.asas, l.panjang);
          if (l.panjang - this.asas >= TUMBUH) {
            this.kerja = true;
            keluar.push("alat");
          }
        }
        return keluar;
      }
      this.hilang ??= l.t;
      if (l.t - this.hilang < TAHAN) return keluar;
      this.aktif = false;
      const pindah = idPerbualan(this.laluan) !== "" && idPerbualan(l.laluan) !== idPerbualan(this.laluan);
      keluar.push(pindah || this.hilang - this.dihenti < 3e3 ? "batal" : "siap");
      return keluar;
    }
  };
  var idPerbualan = (laluan) => laluan.split("/").find((b) => b.length >= 16) ?? "";
  function kenalApp(hos2, laluan, mod) {
    if (hos2 === "claude.ai") return /^\/code(\/|$)/.test(laluan) ? "claude-code" : "claude-chat";
    return mod ? /codex/i.test(mod) ? "codex" : "chatgpt" : /^\/(codex|local)(\/|$)/.test(laluan) ? "codex" : "chatgpt";
  }
  function tajukHalaman(t) {
    const s = t.replace(/\s*[-–|]\s*(Claude|Claude Code|ChatGPT|Codex)$/, "").trim();
    return /^(Claude|Claude Code|ChatGPT|Codex|New (session|chat))?$/i.test(s) ? "" : s.slice(0, 60);
  }

  // src/extension/content.ts
  var hos = location.hostname;
  var isyarat = new Isyarat();
  var sesi = crypto.randomUUID();
  var tamat = false;
  var kirim = async (m) => {
    if (tamat) return void 0;
    try {
      return await chrome.runtime.sendMessage(m);
    } catch {
      tamat = !chrome.runtime?.id;
      return void 0;
    }
  };
  var nampak = (e) => e.getClientRects().length > 0;
  function mula(p) {
    const laman = p[hos], henti = laman.henti.join(","), setuju = new RegExp(p.setuju, "i"), tolak = new RegExp(p.tolak, "i");
    const nama = (b) => (b.getAttribute("aria-label") || b.textContent || "").trim();
    const adaKad = () => [...document.querySelectorAll("button")].some((b) => {
      if (b.closest("nav,aside") || !setuju.test(nama(b)) || !nampak(b)) return false;
      let k = b.parentElement;
      for (let i = 0; k && i < 4; i++, k = k.parentElement) if ([...k.querySelectorAll("button")].some((x) => x !== b && tolak.test(nama(x)))) return true;
      return false;
    });
    const peristiwa = (jenis) => kirim({
      peristiwa: { v: 1, app: kenalApp(hos, location.pathname, laman.mod && document.querySelector(laman.mod)?.getAttribute("aria-label") || ""), permukaan: "web", sesi, jenis, tajuk: tajukHalaman(document.title), kunci: "web", pautan: location.origin + location.pathname, masa: Date.now() }
    });
    let dijadual = false;
    function semak() {
      dijadual = false;
      const h = [...document.querySelectorAll(henti)].some(nampak);
      if (!h && !isyarat.aktif) return;
      const jenis = isyarat.lihat({ henti: h, kad: adaKad(), panjang: [...document.querySelectorAll(laman.jawapan)].at(-1)?.textContent?.length ?? 0, laluan: location.pathname, t: Date.now() });
      for (const j of jenis) void peristiwa(j);
      if (isyarat.aktif && !h) jadual(TAHAN / 3);
    }
    function jadual(ms = 200) {
      if (dijadual || tamat) return;
      dijadual = true;
      if (document.hidden) void kirim({ tunggu: ms }).then((ok) => {
        if (ok) semak();
        else setTimeout(semak, ms);
      });
      else setTimeout(semak, ms);
    }
    new MutationObserver(() => jadual()).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "data-testid", "data-is-streaming"] });
    document.addEventListener("visibilitychange", semak);
    document.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest(henti)) isyarat.henti(Date.now());
    }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") isyarat.henti(Date.now());
    }, true);
    addEventListener("pagehide", () => {
      void peristiwa("tutup");
    });
    const nav = performance.getEntriesByType("navigation")[0];
    const dalaman = document.referrer.startsWith(location.origin);
    if (nav?.type === "navigate" && !dalaman) void peristiwa("buka");
    semak();
  }
  function rakam() {
    const t0 = Date.now(), hasil = [`${hos}${location.pathname.replace(/[\w-]{16,}/g, "ID")}`];
    const ambil = () => new Set([...document.querySelectorAll('button,[role="button"]')].filter((b) => !b.closest("nav,aside")).map((b) => {
      const label = (b.getAttribute("aria-label") ?? "").split(/[:"“]/)[0].slice(0, 40);
      return `${label}|${b.getAttribute("data-testid") ?? ""}${b.hasAttribute("data-composer-primary-action") ? "|utama" : ""}`;
    }));
    let lama = ambil();
    const jam = setInterval(() => {
      const baru = ambil(), t = ((Date.now() - t0) / 1e3).toFixed(1);
      for (const x of baru) if (!lama.has(x)) hasil.push(`${t}s + ${x}`);
      for (const x of lama) if (!baru.has(x)) hasil.push(`${t}s - ${x}`);
      lama = baru;
      if (Date.now() - t0 < 6e4) return;
      clearInterval(jam);
      void chrome.storage.local.set({ rakaman: hasil.slice(0, 500).join("\n") });
    }, 100);
  }
  chrome.runtime.onMessage.addListener((m, _p, jawab) => {
    if (m?.rakam) {
      rakam();
      jawab(true);
    }
  });
  void kirim({ pemilih: true }).then((p) => {
    if (p) mula(p);
  });
})();
