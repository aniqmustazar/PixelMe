// Izin dan langganan notifikasi. iOS hanya benarkan dalam app Home Screen, selepas user menekan butang.
import type { Langganan } from '../phone/messages.ts';
import { b64, dariB64 } from '../phone/crypto.ts';

export class Notis {
  langganan: Langganan | null = null;
  private daftar: ServiceWorkerRegistration | null = null; private kunci = ''; private sedang = false; private berubah: () => void; private versiBaru: () => void;
  constructor(berubah: () => void, versiBaru: () => void) { this.berubah = berubah; this.versiBaru = versiBaru; }
  get izin(): NotificationPermission | 'tiada' { return this.daftar && 'Notification' in window && 'pushManager' in this.daftar ? Notification.permission : 'tiada'; }

  async mula(guna: boolean): Promise<void> {
    if (!guna || !('serviceWorker' in navigator)) return;
    // Versi baru dah disimpan. Muat semula kalau user tak sedang menaip, supaya app lama tak kekal terbuka.
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', this.versiBaru, { once: true });
    try { this.daftar = await navigator.serviceWorker.register('/sw.js'); const l = await this.daftar.pushManager?.getSubscription(); if (l) this.simpan(l); } catch { /* tiada sokongan: app masih boleh dipakai tanpa notifikasi */ }
  }
  private simpan(l: PushSubscription): void { const k = (n: 'p256dh' | 'auth') => b64(new Uint8Array(l.getKey(n) ?? new ArrayBuffer(0))); this.langganan = { endpoint: l.endpoint, p256dh: k('p256dh'), auth: k('auth') }; }
  async minta(): Promise<void> { if (await Notification.requestPermission() === 'granted') await this.langgan(); this.berubah(); }

  /** Dipanggil pada setiap keadaan baru dari laptop. Kunci laptop bertukar selepas disambung semula, jadi langganan lama dibuang. */
  async semak(kunci: string, perlu: number): Promise<void> {
    const n = navigator as { setAppBadge?: (n: number) => Promise<void> }; n.setAppBadge?.(perlu).catch(() => undefined);
    if (this.kunci === kunci) return; this.kunci = kunci; if (this.izin === 'granted' && await this.langgan()) this.berubah(); // gagal: jangan beritahu laptop, sebab jawapannya memanggil fungsi ini semula tanpa henti
  }
  private async langgan(): Promise<boolean> {
    const k = dariB64(this.kunci); if (!this.daftar || !k || k.length !== 65 || this.sedang) return false; this.sedang = true;
    try {
      await navigator.serviceWorker.ready; const lama = await this.daftar.pushManager.getSubscription(), kunciLama = lama?.options.applicationServerKey;
      if (lama && kunciLama && b64(new Uint8Array(kunciLama)) === this.kunci) this.simpan(lama);
      else { await lama?.unsubscribe(); this.simpan(await this.daftar.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k as Uint8Array<ArrayBuffer> })); }
      return true;
    } catch { this.kunci = ''; return false; /* cuba lagi pada keadaan seterusnya */ } finally { this.sedang = false; }
  }
}
