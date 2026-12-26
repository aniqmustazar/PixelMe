// Simpan fail app dalam telefon supaya ia terbuka tanpa menunggu internet, dan papar notifikasi pada iOS yang belum kenal Declarative Web Push. iOS 18.4 ke atas memaparnya sendiri tanpa kod ini.
interface Acara extends Event { waitUntil(p: Promise<unknown>): void }
/** Diisi oleh scripts/build.mjs. Versi ialah hash semua fail itu, jadi setiap binaan baru dimuat turun sekali, lengkap. */
declare const VERSI: string, FAIL: string[];
interface Klien { focused: boolean; focus(): Promise<Klien>; navigate(u: string): Promise<Klien | null> }
const sw = self as unknown as {
  addEventListener(n: 'install' | 'activate', f: (e: Acara) => void): void; addEventListener(n: 'fetch', f: (e: Event & { request: Request; respondWith(r: Promise<Response>): void }) => void): void;
  addEventListener(n: 'push', f: (e: Acara & { data: { json(): unknown } | null }) => void): void; addEventListener(n: 'notificationclick', f: (e: Acara & { notification: Notification }) => void): void;
  registration: ServiceWorkerRegistration; location: Location; skipWaiting(): Promise<void>; clients: { claim(): Promise<void>; matchAll(o: object): Promise<Klien[]>; openWindow(u: string): Promise<unknown> };
};
sw.addEventListener('install', (e) => e.waitUntil(caches.open(VERSI).then((c) => c.addAll(FAIL.map((f) => new Request(f, { cache: 'reload' })))).then(() => sw.skipWaiting())));
sw.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x)))).then(() => sw.clients.claim())));
sw.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== sw.location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(caches.open(VERSI).then((c) => c.match(u.pathname)).then((r) => r ?? fetch(q))); // laluan sahaja: `?i=` dan `#rahsia` tak pernah disimpan
});
sw.addEventListener('push', (e) => {
  const n = ((e.data?.json() ?? {}) as { notification?: { title?: string; body?: string; navigate?: string; tag?: string } }).notification ?? {};
  e.waitUntil(sw.registration.showNotification(n.title ?? 'PixelMe', { body: n.body ?? '', tag: n.tag ?? '', icon: '/icon192.png', data: n.navigate ?? '/' }));
});
sw.addEventListener('notificationclick', (e) => {
  e.notification.close(); const u = new URL(String(e.notification.data), sw.location.origin);
  if (u.origin !== sw.location.origin) return;
  e.waitUntil(sw.clients.matchAll({ type: 'window' }).then(async ([k]) => (k ? (await k.navigate(u.href))?.focus() : sw.clients.openWindow(u.href))));
});
