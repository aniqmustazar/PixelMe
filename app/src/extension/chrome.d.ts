/** Bahagian API Chrome yang kita guna sahaja. */
interface PengirimMesej { tab?: { id?: number } }
interface Simpanan { get(k: string): Promise<Record<string, unknown>>; set(o: Record<string, unknown>): Promise<void>; remove(k: string): Promise<void> }
declare const chrome: {
  runtime: {
    id?: string;
    sendMessage(m: unknown): Promise<unknown>; getURL(f: string): string;
    onMessage: { addListener(f: (m: any, p: PengirimMesej, jawab: (r?: unknown) => void) => boolean | void): void };
  };
  storage: { session: Simpanan; local: Simpanan };
  tabs: { query(q: { active: boolean; currentWindow: boolean }): Promise<{ id?: number }[]>; sendMessage(id: number, m: unknown): Promise<unknown>; onRemoved: { addListener(f: (id: number) => void): void } };
};
