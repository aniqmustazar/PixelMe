// Bahasa antara muka. Teks Melayu dalam kod ialah kuncinya, dan `EN` memberi teks English (UK). Jenis `Teks` memastikan setiap kunci ada terjemahan.
export type Bahasa = 'ms' | 'en';
/** `pada`: bila ia dipilih. Yang terbaru dipakai bila laptop dan telefon berbeza, jadi pilihan semasa terputus pun tak hilang. */
export interface PilihanBahasa { kod: Bahasa; pada: number }
export const LALAI: PilihanBahasa = { kod: 'ms', pada: 0 };
export function semakBahasa(j: unknown): PilihanBahasa | null {
  const { kod, pada } = (j ?? {}) as Partial<Record<keyof PilihanBahasa, unknown>>;
  return (kod === 'ms' || kod === 'en') && Number.isInteger(pada) && (pada as number) >= 0 && (pada as number) < 1e14 ? { kod, pada: pada as number } : null;
}
/** Bahasa yang satu lagi. Sentiasa lebih baru daripada `p`, walaupun jam telefon mendahului jam laptop. */
export const bahasaLain = (p: PilihanBahasa): PilihanBahasa => ({ kod: p.kod === 'en' ? 'ms' : 'en', pada: Math.max(Date.now(), p.pada + 1) });

let kini: Bahasa = 'ms';
export const bahasa = (): Bahasa => kini;
export function setBahasa(b: Bahasa): void { kini = b; if (typeof document !== 'undefined') document.documentElement.lang = b === 'en' ? 'en-GB' : 'ms'; }
/** Teks dalam bahasa semasa. Panggil semasa melukis atau menghantar, jangan simpan hasilnya. */
export function T(ms: Teks, isi?: Record<string, string | number>): string {
  const s = kini === 'en' ? EN[ms] : ms; return isi ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(isi[k])) : s;
}

export type Teks = keyof typeof EN;
export const EN = {
  // Masa dan tempat
  '{j} j {m} min': '{j} h {m} min', 'baru saja': 'just now', '{masa} lalu': '{masa} ago', sekarang: 'now', 'app {nama}': '{nama} app',
  // Keadaan
  'Siap!': 'Done!', 'Perlukan kebenaran': 'Permission needed', 'Perlukan jawapan': 'Answer needed', 'Ada ralat': 'Error', 'Sedang fikir': 'Thinking', 'Sedang buat': 'Working',
  'tunggu kebenaran': 'waiting for permission', 'tunggu jawapan': 'waiting for an answer', 'sedang fikir': 'thinking', 'sedang buat': 'working', 'belum siap': 'not done', 'kerja latar': 'background work', 'menunggu prompt': 'waiting for a prompt',
  // Isi kad dan bubble
  '{app} nak {buat}': '{app} wants to {buat}', 'jalankan arahan': 'run a command', 'ubah fail': 'edit a file', 'buka laman': 'open a page', 'guna alat': 'use a tool', 'guna alat {nama}': 'use the tool {nama}', 'guna satu alat': 'use a tool',
  'Kerja dah selesai.': 'The work is finished.', '… Selebihnya di laptop.': '… The rest is on the laptop.', 'Jawapan untuk "{tajuk}" dah siap.': 'The answer to "{tajuk}" is ready.', 'Jawapan dah siap.': 'The answer is ready.',
  'luluskan di {tempat}': 'approve in {tempat}', 'Plan dah siap. Semak dan luluskan.': 'The plan is ready. Review and approve it.', '{app} tanya: {soalan}': '{app} asks: {soalan}', '{app} tunggu jawapan.': '{app} is waiting for an answer.',
  'Had penggunaan dah sampai. Cuba lagi nanti.': 'Usage limit reached. Try again later.', 'Perlu log masuk semula.': 'You need to sign in again.', 'Pelayan sibuk. Cuba lagi sekejap.': 'The server is busy. Try again shortly.', 'Kerja terhenti sebab ralat.': 'The work stopped because of an error.',
  // Senarai
  Tugas: 'Task', 'Senarai tugas': 'Task list', 'Senarai tugas, {n} belum selesai': 'Task list, {n} unfinished', 'Belum selesai': 'Unfinished', '{n} belum selesai': '{n} unfinished', '{n} tugas': '{n} tasks', '1 tugas': '1 task', 'dan {n} lagi': 'and {n} more',
  'Tiada tugas': 'No tasks', 'Tiada tugas tertunggak.': 'No unfinished tasks.', 'Hantar prompt baru bila-bila masa.': 'Send a new prompt any time.',
  // Menu dan tetapan di laptop
  'Tukar ke mod couple': 'Switch to couple mode', 'Tukar ke mod solo': 'Switch to solo mode', 'Tetapan notifikasi': 'Notification settings', 'Saiz avatar': 'Avatar size', 'Saiz {nama}': 'Size {nama}', Kecil: 'Small', Sederhana: 'Medium', Besar: 'Large', Bahasa: 'Language', 'Bahasa Inggeris': 'English', 'Tutup PixelMe': 'Close PixelMe',
  Notifikasi: 'Notifications', 'Beritahu saya bila': 'Tell me when', 'Tugas siap': 'Task done', Daripada: 'From', Telefon: 'Phone', Laptop: 'Laptop', Bunyi: 'Sound', 'Beritahu walaupun ditutup': 'Notify even when closed', 'Hantar ke telefon': 'Send to phone', 'Jawab dari telefon': 'Answer from phone', 'Lain-lain': 'Other', 'Muncul sendiri bila buka app AI': 'Appear when an AI app opens',
  'Buka: {tajuk}': 'Open: {tajuk}', 'Claude Code': 'Claude Code', Codex: 'Codex', 'Claude chat': 'Claude chat', ChatGPT: 'ChatGPT', // nama app: sama dalam kedua-dua bahasa
  // Sambungan telefon di laptop
  'Sambung telefon': 'Connect phone', 'Rumah belum dipasang.': 'The relay is not set up.', 'Minta Claude Code pasang dahulu.': 'Ask Claude Code to set it up first.', 'iPhone disambung': 'iPhone connected', 'Hantar ujian': 'Send test', Putuskan: 'Disconnect', 'Menunggu telefon': 'Waiting for the phone',
  '1. Imbas dengan kamera iPhone.': '1. Scan with the iPhone camera.', '2. Kongsi, Add to Home Screen.': '2. Share, Add to Home Screen.', '3. Buka PixelMe di telefon.': '3. Open PixelMe on the phone.',
  'Notifikasi belum dihidupkan.': 'Notifications are not on yet.', 'Kali terakhir dilihat: {masa}': 'Last seen: {masa}', 'Dihantar. Tengok telefon.': 'Sent. Check your phone.', 'Tak dapat dihantar.': 'Could not be sent.', 'Sambungan berjaya.': 'The connection works.',
  // App telefon
  Disambung: 'Connected', Terputus: 'Offline', 'Sesi Aktif': 'Session Active', Benarkan: 'Allow', Tak: 'Deny', Buka: 'Open', Hantar: 'Send', 'Tutup: {tajuk}': 'Close: {tajuk}', 'Selesai menaip': 'Done typing', 'Memuatkan…': 'Loading…',
  'Menghantar…': 'Sending…', 'Dihantar.': 'Sent.', 'Laptop terputus. Jawapan belum dihantar.': 'Laptop offline. Your answer was not sent.', 'Jawapan tak diterima. Cuba lagi.': 'Answer not accepted. Try again.', 'Jawab di laptop.': 'Answer on the laptop.', 'Dah dijawab di laptop.': 'Already answered on the laptop.',
  'Tatal sampai habis untuk benarkan.': 'Scroll to the end to allow this.', 'Sebahagian ditutup, jadi benarkan hanya di laptop.': 'Part of this is hidden, so you can only allow it on the laptop.', 'Tolak dan tulis sebab atau soalan': 'Deny and write a reason or question', 'Tulis di sini': 'Write here',
  'Soalan {i} daripada {n}': 'Question {i} of {n}', 'Atau tulis jawapan sendiri': 'Or write your own answer', 'Tulis jawapan': 'Write an answer', 'Nak betulkan atau tambah apa-apa?': 'Anything to fix or add?', 'Hantar ke {app}': 'Send to {app}', 'Buka di {app}': 'Open in {app}',
  'Tiada sesi Claude Code atau Codex yang terbuka.': 'No Claude Code or Codex session is open.', 'Tiada sesi AI yang terbuka.': 'No AI session is open.', rehat: 'idle', 'Pergi ke {tajuk}': 'Go to {tajuk}', 'Baca skrin penuh': 'Read full screen', 'Ketik sesi untuk baca jawapan AI.': 'Tap a session to read the AI answers.', 'dan {n} sesi lama lagi': 'and {n} older', 'Lebih lama': 'Older', 'Lebih baru': 'Newer', 'Balas {app}': 'Reply to {app}', 'Buka permintaan AI': 'Open the AI request',
  'Belum ada jawapan. Jawapan disimpan di sini setiap kali AI siap.': 'No answers yet. Answers are kept here each time the AI finishes.', 'Jawapan {i} daripada {n}': 'Answer {i} of {n}',
  'Laptop terputus': 'Laptop offline', 'Laptop terputus.': 'Laptop offline.', 'Kali terakhir disambung {jam}.': 'Last connected at {jam}.', 'Hidupkan laptop dan buka PixelMe.': 'Turn on the laptop and open PixelMe.',
  'Rajah ini tak dapat dilukis. Ini kodnya:': 'This diagram could not be drawn. Here is its code:', Rajah: 'Diagram', Gambar: 'Image', '{nama} tak dapat dibuka.': '{nama} could not be opened.',
  // Persediaan telefon
  'Di laptop: klik kanan avatar, tekan Sambung telefon, dan imbas QR dengan kamera iPhone.': 'On the laptop: right-click the avatar, choose Connect phone, and scan the QR code with the iPhone camera.',
  'Tambah ke Home Screen': 'Add to Home Screen', 'Supaya notifikasi boleh masuk.': 'So that notifications can arrive.', 'Tekan ⋯, kemudian Share.': 'Tap ⋯, then Share.', 'Pilih Add to Home Screen.': 'Choose Add to Home Screen.', 'Buka PixelMe dari Home Screen.': 'Open PixelMe from the Home Screen.', 'Salin kod sambungan': 'Copy connection code', 'Dah disalin': 'Copied',
  'Sambungan tamat': 'Connection ended', 'Buka app PixelMe dan sambung semula.': 'Open the PixelMe app and connect again.', 'Imbas QR baru di laptop, atau tampal kod sambungan di sini.': 'Scan a new QR code on the laptop, or paste the connection code here.', 'Kod itu tak lengkap.': 'That code is incomplete.', 'Tampal kod': 'Paste code',
  'Hidupkan notifikasi': 'Turn on notifications', 'PixelMe beritahu bila AI siap, atau bila AI perlukan anda.': 'PixelMe tells you when the AI is done, or when it needs you.', 'Notifikasi ditutup': 'Notifications are off', 'Hidupkan dalam Settings, Notifications, PixelMe.': 'Turn them on in Settings, Notifications, PixelMe.', Faham: 'Got it',
  'Pasang widget': 'Install the widget', 'Pasang app percuma Scriptable dari App Store.': 'Install the free Scriptable app from the App Store.', 'Tekan Salin skrip. Dalam Scriptable, tekan +, dan tampal.': 'Tap Copy script. In Scriptable, tap + and paste.', 'Tukar nama skrip itu kepada PixelMe.': 'Rename the script to PixelMe.', 'Balik ke sini dan tekan Sambung.': 'Come back here and tap Connect.',
  'Salin skrip': 'Copy script', 'Salin kod': 'Copy code', Sambung: 'Connect', 'Tak terbuka? Salin kod, buka skrip itu.': 'Did not open? Copy the code, then open the script.', 'Tak jadi? Nama skrip mesti PixelMe.': 'Not working? The script must be named PixelMe.', 'Dah disalin. Buka skrip itu sekarang.': 'Copied. Open the script now.',
  // Widget
  'Perlu izin': 'Permission', 'Ada soalan': 'Question', 'Ada plan': 'Plan ready', Relaks: 'Relaxed', 'Dikemas kini {jam}': 'Updated {jam}', 'sejak {jam}': 'since {jam}', 'ketik untuk jawab': 'tap to answer', 'ketik untuk buka': 'tap to open',
};
