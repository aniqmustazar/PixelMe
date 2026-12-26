using System; using System.Threading;

static class Program {
  [MTAThread]
  static int Main(string[] a) {
    AppDomain.CurrentDomain.UnhandledException += delegate { Environment.Exit(0); };
    string mod = a.Length > 0 ? a[0] : "";
    if (mod == "--hook") {
      // Kalau stdin tak ditutup atau apa-apa tersangkut, jangan tahan AI.
      var t = new Timer(delegate { Environment.Exit(0); }, null, 4000, Timeout.Infinite);
      try { Hook.Jalan(a.Length > 1 ? a[1] : "claude"); } catch { }
      GC.KeepAlive(t); return 0;
    }
    // Tiada had masa di sini: PixelMe yang melepaskan, dan `timeout` hook ialah had terakhir.
    if (mod == "--jawab") { try { return Hook.Jawab(a.Length > 1 ? a[1] : "claude"); } catch { return 0; } }
    if (mod == "--sensor" && a.Length > 1) { Sensor.Jalan(int.Parse(a[1])); return 0; }
    if (mod == "--rakam" && a.Length > 3) { Uia.Rakam(a[1], int.Parse(a[2]), a[3]); return 0; }
    return 0;
  }
}
