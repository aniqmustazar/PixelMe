// Alat ujian sahaja, tak dimasukkan dalam app. Semua koordinat dalam piksel skrin sebenar.
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices; using System.Text; using System.Threading;
// Latar satu warna yang menerima klik tanpa mengambil fokus. Menutup kandungan skrin user semasa tangkapan.
class Latar : System.Windows.Forms.Form {
  static readonly bool aktif = Environment.GetEnvironmentVariable("LATAR_AKTIF") == "1"; // boleh ambil fokus bila diklik, untuk uji klik di luar panel
  public Latar(Color c) { BackColor = c; FormBorderStyle = System.Windows.Forms.FormBorderStyle.None; ShowInTaskbar = false; StartPosition = System.Windows.Forms.FormStartPosition.Manual; }
  protected override bool ShowWithoutActivation { get { return true; } }
  protected override System.Windows.Forms.CreateParams CreateParams { get { var p = base.CreateParams; p.ExStyle |= aktif ? 0x88 : 0x08000088; return p; } }
  protected override void WndProc(ref System.Windows.Forms.Message m) { if (m.Msg == 0x21 && !aktif) { m.Result = new IntPtr(3); return; } base.WndProc(ref m); }
  protected override void OnMouseDown(System.Windows.Forms.MouseEventArgs e) { Console.WriteLine("klik " + e.Button); }
}
static class Alat {
  [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(P p);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool EnumWindows(E e, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int t, uint f);
  [DllImport("kernel32.dll")] static extern bool FreeConsole();
  [DllImport("kernel32.dll")] static extern bool AttachConsole(uint pid);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateFile(string n, uint a, uint s, IntPtr p, uint c, uint f, IntPtr t);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool WriteConsoleInputW(IntPtr h, Rekod[] r, uint n, out uint w);
  [DllImport("kernel32.dll")] static extern bool GetConsoleScreenBufferInfo(IntPtr h, out Tampan b);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool ReadConsoleOutputCharacterW(IntPtr h, [Out] char[] s, uint n, int k, out uint w);
  [StructLayout(LayoutKind.Explicit, CharSet = CharSet.Unicode)] struct Rekod { [FieldOffset(0)] public ushort jenis; [FieldOffset(4)] public int turun; [FieldOffset(8)] public ushort ulang; [FieldOffset(10)] public ushort vk; [FieldOffset(12)] public ushort imbas; [FieldOffset(14)] public char c; [FieldOffset(16)] public uint kawal; }
  [StructLayout(LayoutKind.Sequential)] struct Tampan { public short lebar, tinggi, kx, ky; public ushort sifat; public short kl, kt, kr, kb, ml, mt; }
  static void Sambung(string pid) { FreeConsole(); if (!AttachConsole(uint.Parse(pid))) { Console.Error.WriteLine("konsol tak dapat disambung"); Environment.Exit(2); } }
  static void Kunci(IntPtr h, ushort vk, char c) { var r = new Rekod[2]; for (int i = 0; i < 2; i++) { r[i].jenis = 1; r[i].turun = 1 - i; r[i].ulang = 1; r[i].vk = vk; r[i].c = c; } uint w; WriteConsoleInputW(h, r, 2, out w); }
  [StructLayout(LayoutKind.Explicit, Size = 40)] struct Masuk { [FieldOffset(0)] public uint jenis; [FieldOffset(8)] public ushort vk; [FieldOffset(10)] public ushort imbas; [FieldOffset(12)] public uint bendera; }
  [DllImport("user32.dll")] static extern uint SendInput(uint n, Masuk[] m, int saiz);
  delegate bool E(IntPtr h, IntPtr l);
  struct P { public int x, y; } struct R { public int l, t, r, b; }
  static string Siapa(IntPtr h) { uint pid; GetWindowThreadProcessId(h, out pid); var s = new StringBuilder(200); GetClassName(h, s, 200); string n = "?"; try { n = System.Diagnostics.Process.GetProcessById((int)pid).ProcessName; } catch { } return n + " pid=" + pid + " kelas=" + s; }
  static P jangka; static bool ada;
  static void Pergi(int x, int y) { SetCursorPos(x, y); GetCursorPos(out jangka); ada = true; }
  // Kod keluar 3: user menggerakkan tetikus semasa ujian, jadi langkah ini tak sah.
  static void Semak() { P p; GetCursorPos(out p); if (ada && (Math.Abs(p.x - jangka.x) > 2 || Math.Abs(p.y - jangka.y) > 2)) { mouse_event(4, 0, 0, 0, UIntPtr.Zero); Environment.Exit(3); } }
  static void Tekan(uint f) { Semak(); mouse_event(f, 0, 0, 0, UIntPtr.Zero); }
  static int I(string s) { return int.Parse(s); }
  static int Main(string[] a) {
    SetProcessDpiAwarenessContext(new IntPtr(-4)); P asal; GetCursorPos(out asal);
    for (int i = 0; i < a.Length; i++) switch (a[i]) {
      case "tangkap": { int x = I(a[++i]), y = I(a[++i]), w = I(a[++i]), h = I(a[++i]); using (var b = new Bitmap(w, h, PixelFormat.Format24bppRgb)) { using (var g = Graphics.FromImage(b)) g.CopyFromScreen(x, y, 0, 0, new Size(w, h), CopyPixelOperation.SourceCopy); b.Save(a[++i], ImageFormat.Png); } break; }
      case "gerak": Pergi(I(a[++i]), I(a[++i])); break;
      case "luncur": { P p; GetCursorPos(out p); int x = I(a[++i]), y = I(a[++i]); for (int k = 1; k <= 20; k++) { Semak(); Pergi(p.x + (x - p.x) * k / 20, p.y + (y - p.y) * k / 20); Thread.Sleep(12); } break; }
      case "tekan": Tekan(2); break; case "lepas": Tekan(4); break;
      case "klik": Tekan(2); Thread.Sleep(20); Tekan(4); break;
      case "kanan": Tekan(8); Thread.Sleep(20); Tekan(16); break;
      case "tunggu": Thread.Sleep(I(a[++i])); break;
      case "kekunci": { var k = Array.ConvertAll(a[++i].Split('+'), delegate(string s) { return Convert.ToByte(s, 16); }); foreach (var c in k) keybd_event(c, 0, 0, UIntPtr.Zero); Thread.Sleep(30); Array.Reverse(k); foreach (var c in k) keybd_event(c, 0, 2, UIntPtr.Zero); break; }
      case "konsol": { Sambung(a[++i]); IntPtr h = CreateFile("CONIN$", 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero); foreach (string t in a[++i].Split('|')) { if (t == "ENTER") Kunci(h, 13, '\r'); else if (t == "ESC") Kunci(h, 27, (char)27); else if (t == "BAWAH") Kunci(h, 40, (char)0); else foreach (char c in t) { Kunci(h, 0, c); Thread.Sleep(4); } Thread.Sleep(150); } break; }
      case "skrin": { Sambung(a[++i]); IntPtr h = CreateFile("CONOUT$", 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero); Tampan b; GetConsoleScreenBufferInfo(h, out b); var o = new StringBuilder(); for (short y = b.kt; y <= b.kb; y++) { var s = new char[b.lebar]; uint n; ReadConsoleOutputCharacterW(h, s, (uint)b.lebar, (y << 16), out n); string r = new string(s, 0, (int)n).TrimEnd(); if (r != "") o.AppendLine(r); } var w = new System.IO.StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)); w.Write(o); w.Flush(); break; }
      case "taip": { string n = a[++i], teks = a[++i]; foreach (char c in teks) { if (!Siapa(GetForegroundWindow()).StartsWith(n + " ", StringComparison.OrdinalIgnoreCase)) { Console.Error.WriteLine("tetingkap depan bertukar"); return 3; } var k = new Masuk[2]; for (int j = 0; j < 2; j++) { k[j].jenis = 1; if (c == '\n') k[j].vk = 13; else { k[j].imbas = c; k[j].bendera = 4; } if (j == 1) k[j].bendera |= 2; } SendInput(2, k, Marshal.SizeOf(typeof(Masuk))); Thread.Sleep(15); } break; }
      case "skala": Console.WriteLine(Skala.Tukar(I(a[++i]))); break;
      case "pulang": SetCursorPos(asal.x, asal.y); break;
      case "bawah": { P p; GetCursorPos(out p); Console.WriteLine("bawah kursor: " + Siapa(GetAncestor(WindowFromPoint(p), 2))); break; }
      case "depan": Console.WriteLine("depan: " + Siapa(GetForegroundWindow())); break;
      case "senarai": { string n = a[++i]; EnumWindows(delegate(IntPtr h, IntPtr l) { if (IsWindowVisible(h) && Siapa(h).StartsWith(n, StringComparison.OrdinalIgnoreCase)) { R r; GetWindowRect(h, out r); Console.WriteLine(h + " " + Siapa(h) + " " + r.l + "," + r.t + " " + (r.r - r.l) + "x" + (r.b - r.t) + " ex=" + GetWindowLong(h, -20).ToString("X")); } return true; }, IntPtr.Zero); break; }
      case "wmtutup": PostMessage(new IntPtr(long.Parse(a[++i])), 0x112, new IntPtr(0xF060), IntPtr.Zero); break;
      case "desktop": { var t = Type.GetTypeFromProgID("Shell.Application"); t.InvokeMember("ToggleDesktop", System.Reflection.BindingFlags.InvokeMethod, null, Activator.CreateInstance(t), null); break; }
      case "latar": { var f = new Latar(ColorTranslator.FromHtml(a[++i])); int x = I(a[++i]), y = I(a[++i]), w = I(a[++i]), h = I(a[++i]), ms = I(a[++i]); f.Show(); SetWindowPos(f.Handle, new IntPtr(-1), x, y, w, h, 0x10); SetWindowPos(f.Handle, new IntPtr(long.Parse(a[++i])), 0, 0, 0, 0, 0x13); Console.WriteLine("sedia"); var t = new System.Windows.Forms.Timer(); t.Interval = ms; t.Tick += delegate { System.Windows.Forms.Application.Exit(); }; t.Start(); System.Windows.Forms.Application.Run(); break; }
      default: Console.Error.WriteLine("tak kenal: " + a[i]); return 1;
    }
    return 0;
  }
}
// Tukar skala monitor pertama (sama seperti Settings > Display > Scale). Cetak skala lama.
static class Skala {
  [StructLayout(LayoutKind.Sequential)] struct Id { public uint l; public int h; }
  [StructLayout(LayoutKind.Sequential, Size = 72)] struct Laluan { public Id adaptor; public uint sumber; }
  [StructLayout(LayoutKind.Sequential, Size = 64)] struct Mod { public uint x; }
  [StructLayout(LayoutKind.Sequential)] struct Baca { public int jenis, saiz; public Id adaptor; public uint id; public int min, kini, maks; }
  [StructLayout(LayoutKind.Sequential)] struct Tulis { public int jenis, saiz; public Id adaptor; public uint id; public int nilai; }
  [DllImport("user32.dll")] static extern int GetDisplayConfigBufferSizes(uint f, out uint p, out uint m);
  [DllImport("user32.dll")] static extern int QueryDisplayConfig(uint f, ref uint p, [Out] Laluan[] l, ref uint m, [Out] Mod[] n, IntPtr t);
  [DllImport("user32.dll")] static extern int DisplayConfigGetDeviceInfo(ref Baca b);
  [DllImport("user32.dll")] static extern int DisplayConfigSetDeviceInfo(ref Tulis t);
  static readonly int[] S = { 100, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450, 500 };
  public static int Tukar(int peratus) {
    uint p, m; GetDisplayConfigBufferSizes(2, out p, out m); var l = new Laluan[p]; var n = new Mod[m]; QueryDisplayConfig(2, ref p, l, ref m, n, IntPtr.Zero);
    var b = new Baca { jenis = -3, saiz = Marshal.SizeOf(typeof(Baca)), adaptor = l[0].adaptor, id = l[0].sumber }; if (DisplayConfigGetDeviceInfo(ref b) != 0) return -1;
    int lama = S[b.kini - b.min]; if (peratus == 0) return lama;
    var t = new Tulis { jenis = -4, saiz = Marshal.SizeOf(typeof(Tulis)), adaptor = b.adaptor, id = b.id, nilai = Array.IndexOf(S, peratus) + b.min }; return DisplayConfigSetDeviceInfo(ref t) == 0 ? lama : -1;
  }
}
