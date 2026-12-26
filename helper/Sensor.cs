using System; using System.Collections.Generic; using System.Diagnostics; using System.Runtime.InteropServices; using System.Text; using System.Text.RegularExpressions; using System.Threading;

/// <summary>Beritahu PixelMe bila tetingkap app AI baru muncul dan bila tetingkap depan bertukar. Tajuk tetingkap tak pernah dihantar.</summary>
static class Sensor {
  delegate void Peristiwa(IntPtr h, uint e, IntPtr w, int o, int c, uint t, uint m);
  delegate bool Imbas(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] struct Mesej { public IntPtr h; public uint m; public IntPtr w, l; public uint t; public int x, y; }
  [StructLayout(LayoutKind.Sequential)] struct Segi { public int l, t, r, b; }
  [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint a, uint b, IntPtr m, Peristiwa p, uint pid, uint tid, uint f);
  [DllImport("user32.dll")] static extern int GetMessage(out Mesej m, IntPtr h, uint a, uint b);
  [DllImport("user32.dll")] static extern bool EnumWindows(Imbas f, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Segi r);
  [StructLayout(LayoutKind.Sequential)] struct Titik { public int x, y; }
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Titik t);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr h, StringBuilder s, int n);

  static readonly Dictionary<IntPtr, string> kenal = new Dictionary<IntPtr, string>();
  static readonly Dictionary<uint, string> laluan = new Dictionary<uint, string>();
  static Peristiwa simpan; // elak dikutip GC

  static void Tulis(string s) { lock (kenal) try { Console.Out.Write(s + "\n"); Console.Out.Flush(); } catch { Environment.Exit(0); } }

  public static string AppDariLaluan(string l, string tajuk) {
    l = l.ToLowerInvariant();
    if (l.EndsWith("\\claude.exe") && (l.Contains("\\anthropicpbc.claude_") || l.Contains("\\anthropicclaude\\"))) return "claude-chat";
    if ((l.EndsWith("\\chatgpt.exe") || l.EndsWith("\\codex.exe")) && l.Contains("\\windowsapps\\openai.")) return "chatgpt";
    if (l.EndsWith("\\code.exe") && l.Contains("vs code")) return "vscode";
    if (l.EndsWith("\\chrome.exe") || l.EndsWith("\\msedge.exe")) {
      if (Regex.IsMatch(tajuk, @"(^|[-–|] )Claude( Code)?( [-–] |$)")) return "claude-chat";
      if (Regex.IsMatch(tajuk, @"(^|[-–|] )(ChatGPT|Codex)( [-–] |$)")) return "chatgpt";
    }
    return null;
  }
  static string App(IntPtr h) {
    if (h == IntPtr.Zero || !IsWindowVisible(h) || GetAncestor(h, 2) != h || (GetWindowLong(h, -20) & 0x80) != 0) return null;
    string l = Exe(h);
    if (!Regex.IsMatch(l, @"\\(claude|chatgpt|codex|code|chrome|msedge)\.exe$", RegexOptions.IgnoreCase)) return null;
    Segi r; if (!IsIconic(h) && (!GetWindowRect(h, out r) || r.r - r.l < 200 || r.b - r.t < 150)) return null;
    var s = new StringBuilder(512); GetWindowTextW(h, s, 512); return s.Length == 0 ? null : AppDariLaluan(l, s.ToString());
  }
  /// <summary>Tetingkap app desktop itu (bukan browser) yang tak diminimumkan.</summary>
  public static List<IntPtr> Tetingkap(string app) {
    var w = new List<IntPtr>(); EnumWindows(delegate(IntPtr h, IntPtr l) { if (!IsIconic(h) && App(h) == app && !Browser(h)) w.Add(h); return true; }, IntPtr.Zero); return w;
  }
  /// <summary>Sekurang-kurangnya satu daripada 25 titik tetingkap itu tak dilindungi tetingkap lain.</summary>
  public static bool Nampak(IntPtr h) {
    Segi r; if (!GetWindowRect(h, out r)) return false;
    for (int i = 1; i <= 25; i++) { var t = new Titik { x = r.l + (r.r - r.l) * (1 + 2 * (i % 5)) / 10, y = r.t + (r.b - r.t) * (1 + 2 * (i / 5 % 5)) / 10 }; if (GetAncestor(WindowFromPoint(t), 2) == h) return true; }
    return false;
  }
  public static bool Depan(string app, out uint pid) { IntPtr h = GetForegroundWindow(); GetWindowThreadProcessId(h, out pid); return App(h) == app && !Browser(h); }
  public static string AppDepan() { IntPtr h = GetForegroundWindow(); return Browser(h) ? null : App(h); }
  static bool Browser(IntPtr h) { return Regex.IsMatch(Exe(h), @"\\(chrome|msedge)\.exe$", RegexOptions.IgnoreCase); }
  static string Exe(IntPtr h) {
    uint pid; string l; GetWindowThreadProcessId(h, out pid);
    lock (laluan) { if (!laluan.TryGetValue(pid, out l)) { if (laluan.Count > 500) laluan.Clear(); laluan[pid] = l = ProcessTree.Laluan(pid); } }
    return l;
  }
  static void Kenali(IntPtr h, string jenis) {
    string lama, a = App(h); kenal.TryGetValue(h, out lama);
    if (a == null || a == lama) return;
    kenal[h] = a; Tulis(jenis + " " + a);
  }
  static string fokus = "";
  /// <summary>Lapor siapa di depan. Dipanggil juga setiap saat, sebab Windows kadang tak hantar peristiwa bila fokus direbut balik.</summary>
  public static void Fokus(IntPtr h, bool paksa) {
    var s = new StringBuilder(64); GetClassNameW(h, s, 64); string n = s.ToString(); uint pid; GetWindowThreadProcessId(h, out pid);
    n = pid == induk ? "pixelme" : n == "Progman" || n == "WorkerW" ? "desktop" : "app";
    n += " " + h; lock (kenal) { if (!paksa && n == fokus) return; fokus = n; Tulis("depan " + n); }
  }
  public static void SemakFokus() { IntPtr h = GetForegroundWindow(); if (h != IntPtr.Zero) Fokus(h, false); }
  static void Pada(IntPtr k, uint e, IntPtr h, int o, int c, uint t, uint m) {
    if (o != 0 || c != 0 || h == IntPtr.Zero) return;
    if (e == 0x8001 || e == 0x8003) { kenal.Remove(h); return; }
    if (e == 3) { Fokus(h, true); lock (laluan) laluan.Clear(); }
    Kenali(h, "baru");
  }

  static uint induk;
  public static void Jalan(int pid) {
    induk = (uint)pid;
    var p = Process.GetProcessById(pid);
    var t = new Thread(delegate() { p.WaitForExit(); Environment.Exit(0); }); t.IsBackground = true; t.Start();
    simpan = Pada;
    SetWinEventHook(3, 3, IntPtr.Zero, simpan, 0, 0, 2);            // tetingkap depan
    SetWinEventHook(0x8001, 0x8003, IntPtr.Zero, simpan, 0, 0, 2);  // musnah, papar, sorok
    SetWinEventHook(0x800C, 0x800C, IntPtr.Zero, simpan, 0, 0, 2);  // tajuk bertukar
    EnumWindows(delegate(IntPtr h, IntPtr l) { Kenali(h, "ada"); return true; }, IntPtr.Zero);
    var u = new Thread(delegate() { try { Uia.Pantau(Tulis); } catch { } }); u.IsBackground = true; u.Start();
    var d = new Thread(delegate() { try { Tingkap.Dengar(Tulis); } catch { } }); d.IsBackground = true; d.Start();
    Mesej m; while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) { }
  }
}
