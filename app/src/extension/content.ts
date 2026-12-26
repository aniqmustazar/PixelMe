import { Isyarat, kenalApp, tajukHalaman, TAHAN } from './signal.ts';

interface Laman { henti: string[]; jawapan: string; mod?: string }
type Pemilih = Record<'claude.ai' | 'chatgpt.com', Laman> & { setuju: string; tolak: string };

const hos = location.hostname as 'claude.ai' | 'chatgpt.com';
const isyarat = new Isyarat();
const sesi = crypto.randomUUID();
let tamat = false;
const kirim = async (m: unknown): Promise<unknown> => {
  if (tamat) return undefined;
  try { return await chrome.runtime.sendMessage(m); } catch { tamat = !chrome.runtime?.id; return undefined; } // extension dimuat semula: skrip lama berhenti
};
const nampak = (e: Element) => e.getClientRects().length > 0;

function mula(p: Pemilih): void {
  const laman = p[hos], henti = laman.henti.join(','), setuju = new RegExp(p.setuju, 'i'), tolak = new RegExp(p.tolak, 'i');
  const nama = (b: Element) => (b.getAttribute('aria-label') || b.textContent || '').trim();
  /** Kad kebenaran: butang setuju dan butang tolak dalam kumpulan yang sama. */
  const adaKad = () => [...document.querySelectorAll('button')].some((b) => {
    if (b.closest('nav,aside') || !setuju.test(nama(b)) || !nampak(b)) return false;
    let k = b.parentElement;
    for (let i = 0; k && i < 4; i++, k = k.parentElement) if ([...k.querySelectorAll('button')].some((x) => x !== b && tolak.test(nama(x)))) return true;
    return false;
  });
  const peristiwa = (jenis: string) => kirim({
    peristiwa: { v: 1, app: kenalApp(hos, location.pathname, (laman.mod && document.querySelector(laman.mod)?.getAttribute('aria-label')) || ''), permukaan: 'web', sesi, jenis, tajuk: tajukHalaman(document.title), kunci: 'web', pautan: location.origin + location.pathname, masa: Date.now() },
  });

  let dijadual = false;
  function semak(): void {
    dijadual = false;
    const h = [...document.querySelectorAll(henti)].some(nampak);
    if (!h && !isyarat.aktif) return;
    const jenis = isyarat.lihat({ henti: h, kad: adaKad(), panjang: [...document.querySelectorAll(laman.jawapan)].at(-1)?.textContent?.length ?? 0, laluan: location.pathname, t: Date.now() });
    for (const j of jenis) void peristiwa(j);
    if (isyarat.aktif && !h) jadual(TAHAN / 3);
  }
  function jadual(ms = 200): void {
    if (dijadual || tamat) return;
    dijadual = true;
    // Chrome lambatkan setTimeout dalam tab belakang sampai seminit. Balasan service worker tak dilambatkan.
    if (document.hidden) void kirim({ tunggu: ms }).then((ok) => { if (ok) semak(); else setTimeout(semak, ms); }); else setTimeout(semak, ms);
  }
  new MutationObserver(() => jadual()).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'data-testid', 'data-is-streaming'] });
  document.addEventListener('visibilitychange', semak);
  document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest(henti)) isyarat.henti(Date.now()); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') isyarat.henti(Date.now()); }, true);
  addEventListener('pagehide', () => { void peristiwa('tutup'); });

  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const dalaman = document.referrer.startsWith(location.origin);
  if (nav?.type === 'navigate' && !dalaman) void peristiwa('buka');
  semak();
}

/** Mod rakam: nama butang yang muncul dan hilang. Isi perbualan tak disentuh. */
function rakam(): void {
  const t0 = Date.now(), hasil: string[] = [`${hos}${location.pathname.replace(/[\w-]{16,}/g, 'ID')}`];
  const ambil = () => new Set([...document.querySelectorAll('button,[role="button"]')].filter((b) => !b.closest('nav,aside')).map((b) => {
    const label = (b.getAttribute('aria-label') ?? '').split(/[:"“]/)[0]!.slice(0, 40);
    return `${label}|${b.getAttribute('data-testid') ?? ''}${b.hasAttribute('data-composer-primary-action') ? '|utama' : ''}`;
  }));
  let lama = ambil();
  const jam = setInterval(() => {
    const baru = ambil(), t = ((Date.now() - t0) / 1000).toFixed(1);
    for (const x of baru) if (!lama.has(x)) hasil.push(`${t}s + ${x}`);
    for (const x of lama) if (!baru.has(x)) hasil.push(`${t}s - ${x}`);
    lama = baru;
    if (Date.now() - t0 < 60_000) return;
    clearInterval(jam); void chrome.storage.local.set({ rakaman: hasil.slice(0, 500).join('\n') });
  }, 100);
}
chrome.runtime.onMessage.addListener((m, _p, jawab) => { if (m?.rakam) { rakam(); jawab(true); } });

void kirim({ pemilih: true }).then((p) => { if (p) mula(p as Pemilih); });
