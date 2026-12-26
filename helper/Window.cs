using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Runtime.InteropServices; using System.Text; using System.Text.RegularExpressions; using System.Threading; using System.Web.Script.Serialization; using System.Windows.Automation;

/// <summary>Terima arahan PixelMe melalui stdin: cari tetingkap satu sesi, naikkan ia ke depan, atau mainkan bunyi. Tajuk tetingkap hanya dibaca di sini, tak pernah dihantar atau dilog.</summary>
static class Tingkap {
  delegate bool Imbas(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential, Size = 40)] struct Masuk { public uint jenis; }
  [DllImport("user32.dll")] static extern bool EnumWindows(Imbas f, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern uint SendInput(uint n, Masuk[] m, int saiz);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr h, StringBuilder s, int n);
  [DllImport("kernel32.dll")] static extern bool AttachConsole(uint pid);
  [DllImport("kernel32.dll")] static extern bool FreeConsole();
  [DllImport("kernel32.dll")] static extern IntPtr GetConsoleWindow();
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern uint GetConsoleTitleW(StringBuilder s, uint n);

  static string Teks(IDictionary<string, object> o, string k) { object v; return o.TryGetValue(k, out v) ? Convert.ToString(v) : ""; }
  static string Tajuk(IntPtr h) { var s = new StringBuilder(512); GetWindowTextW(h, s, 512); return s.ToString(); }
  static uint Pid(IntPtr h) { uint p; GetWindowThreadProcessId(h, out p); return p; }
  static bool Utama(IntPtr h) { return h != IntPtr.Zero && IsWindowVisible(h) && GetAncestor(h, 2) == h && GetWindow(h, 4) == IntPtr.Zero && (GetWindowLong(h, -20) & 0x80) == 0 && Tajuk(h) != ""; }
  /// <summary>Tetingkap utama yang memenuhi syarat, yang paling depan dahulu.</summary>
  static List<IntPtr> Semua(Predicate<IntPtr> syarat) { var w = new List<IntPtr>(); EnumWindows(delegate(IntPtr h, IntPtr l) { if (Utama(h) && syarat(h)) w.Add(h); return true; }, IntPtr.Zero); return w; }

  public static void Dengar(Action<string> tulis) {
    var r = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false)); string baris;
    while ((baris = r.ReadLine()) != null) {
      var o = new JavaScriptSerializer().DeserializeObject(baris) as IDictionary<string, object>; if (o == null) continue;
      if (Teks(o, "buat") == "bunyi") { Bunyi.Mula(Teks(o, "nama")); continue; }
      var t = new Thread(delegate() { IntPtr h = IntPtr.Zero; bool tepat = false; try { h = Cari(o, Teks(o, "buat") == "buka", out tepat); } catch { } tulis("balas " + Teks(o, "no") + " " + h + " " + (tepat ? 1 : 0)); }); t.IsBackground = true; t.Start();
    }
  }

  /// <summary>`tepat`: hanya satu tetingkap yang sepadan, dan ia benar-benar di depan kalau diminta naik.</summary>
  static IntPtr Cari(IDictionary<string, object> o, bool buka, out bool tepat) {
    string app = Teks(o, "app"), di = Teks(o, "permukaan"), projek = Teks(o, "projek"), tajuk = Teks(o, "tajuk").TrimEnd('…').Trim(), tab = ""; uint pid; uint.TryParse(Teks(o, "pid"), out pid); tepat = false;
    if (di == "web") {
      var b = tajuk == "" ? new List<IntPtr>() : Semua(delegate(IntPtr x) { return Regex.IsMatch(ProcessTree.Laluan(Pid(x)), @"\\(chrome|msedge)\.exe$", RegexOptions.IgnoreCase); });
      foreach (var x in b) if (Tajuk(x).IndexOf(tajuk, StringComparison.OrdinalIgnoreCase) >= 0) { tepat = !buka || Depankan(x); return x; }
      foreach (var x in b) if (PilihTab(x, tajuk, buka)) { tepat = !buka || Depankan(x); return x; }
      return IntPtr.Zero;
    }
    var w = pid == 0 ? new List<IntPtr>() : Konsol(pid, out tab);
    if (w.Count == 0 && pid != 0) {
      var rantai = new List<uint> { pid }; foreach (var m in ProcessTree.Moyang(pid)) { if (m.Value.EndsWith("\\explorer.exe", StringComparison.OrdinalIgnoreCase)) break; rantai.Add(m.Key); }
      foreach (uint p in rantai) { w = Semua(delegate(IntPtr x) { return Pid(x) == p; }); if (w.Count > 0) break; }
    }
    // Codex kini berkongsi satu proses latar, jadi tiada PID untuk diikut. Cari ikut jenis app.
    if (w.Count == 0) w = Semua(delegate(IntPtr x) {
      if (di != "terminal") return Sensor.AppDariLaluan(ProcessTree.Laluan(Pid(x)), "") == (di == "vscode" ? "vscode" : app == "claude-code" || app == "claude-chat" ? "claude-chat" : "chatgpt");
      var s = new StringBuilder(64); GetClassNameW(x, s, 64); return s.ToString() == "CASCADIA_HOSTING_WINDOW_CLASS" || s.ToString() == "ConsoleWindowClass"; });
    if (w.Count == 0) return IntPtr.Zero;
    // Tajuk VS Code: fail - folder - Visual Studio Code. Nama folder yang tepat didahulukan.
    IntPtr h = w[0]; tepat = w.Count == 1;
    if (!tepat && projek != "") foreach (string corak in new[] { "(^| - )" + Regex.Escape(projek) + "( \\(Workspace\\))?( - |$)", Regex.Escape(projek) }) {
      var padan = w.FindAll(delegate(IntPtr x) { return Regex.IsMatch(Tajuk(x), corak, RegexOptions.IgnoreCase); }); if (padan.Count == 0) continue;
      h = padan[0]; tepat = padan.Count == 1; break;
    }
    if (buka) { if (tab != "" && Tajuk(h) != tab) PilihTab(h, tab, true); if (!Depankan(h)) tepat = false; }
    return h;
  }

  static readonly object kunciKonsol = new object();
  /// <summary>Tetingkap terminal bagi proses konsol. Dalam Windows Terminal, tajuk konsol ialah nama tabnya.</summary>
  static List<IntPtr> Konsol(uint pid, out string tab) {
    var w = new List<IntPtr>(); tab = "";
    lock (kunciKonsol) {
      if (!AttachConsole(pid)) return w;
      try { IntPtr h = GetAncestor(GetConsoleWindow(), 3); var s = new StringBuilder(512); GetConsoleTitleW(s, 512); if (Utama(h)) { w.Add(h); tab = s.ToString(); } } finally { FreeConsole(); }
    }
    return w;
  }

  /// <summary>Cari tab ikut nama. Isi halaman web tak dibaca.</summary>
  static bool PilihTab(IntPtr h, string nama, bool pilih) {
    try {
      var giliran = new Queue<AutomationElement>(); giliran.Enqueue(AutomationElement.FromHandle(h)); var j = TreeWalker.ControlViewWalker;
      for (int i = 0; i < 2000 && giliran.Count > 0; i++) {
        var e = giliran.Dequeue(); var t = e.Current.ControlType; if (t == ControlType.Document) continue;
        if (t == ControlType.TabItem) { if (!e.Current.Name.StartsWith(nama, StringComparison.OrdinalIgnoreCase)) continue; if (pilih) ((SelectionItemPattern)e.GetCurrentPattern(SelectionItemPattern.Pattern)).Select(); return true; }
        for (var a = j.GetFirstChild(e); a != null; a = j.GetNextSibling(a)) giliran.Enqueue(a);
      }
    } catch (ElementNotAvailableException) { } catch (InvalidOperationException) { } catch (COMException) { } catch (TimeoutException) { }
    return false;
  }

  static bool Depankan(IntPtr h) {
    if (IsIconic(h)) ShowWindow(h, 9);
    // Windows hanya benarkan proses yang menghantar input terakhir. Input tetikus kosong ini tak menggerakkan apa-apa.
    SendInput(1, new Masuk[1], 40); SetForegroundWindow(h);
    for (int i = 0; i < 15; i++) { if (GetForegroundWindow() == h) return true; Thread.Sleep(20); }
    return false;
  }
}
