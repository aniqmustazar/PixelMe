using System; using System.Collections.Generic; using System.Diagnostics; using System.IO; using System.Text; using System.Threading; using System.Web.Script.Serialization; using System.Windows.Automation;

/// <summary>Baca nama butang app chat desktop melalui UI Automation. Baca sahaja: tiada klik, tiada teks perbualan.</summary>
static class Uia {
  static readonly Condition Butang = new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Button);

  // Dirakam pada 23 Dis 2026: nama butang yang hanya wujud semasa AI menjana.
  static readonly string[,] Isyarat = { { "claude-chat", "Stop response" }, { "chatgpt", "Stop" } };

  /// <summary>Tulis "chat [app] mula|siap|tutup [pid]". Hanya imbas app yang di depan (dan 3 saat selepasnya) atau yang sedang menjana.</summary>
  public static void Pantau(Action<string> tulis) {
    int n = Isyarat.GetLength(0); var menjana = new bool[n]; var tiada = new int[n]; var depan = new int[n]; var nampak = new int[n]; var pid = new uint[n];
    var syarat = new Condition[n]; for (int i = 0; i < n; i++) syarat[i] = new AndCondition(Butang, new PropertyCondition(AutomationElement.NameProperty, Isyarat[i, 1]));
    for (;; Thread.Sleep(1000)) { Sensor.SemakFokus(); for (int i = 0; i < n; i++) try {
      string app = Isyarat[i, 0]; uint p; bool diDepan = Sensor.Depan(app, out p);
      if (diDepan) { depan[i] = 3; if (!menjana[i]) pid[i] = p; } else if (depan[i] > 0) depan[i]--;
      if (!menjana[i] && depan[i] == 0) continue;
      // Chromium membekukan pokok UI Automation bila tetingkapnya terlindung sepenuhnya, jadi status lama dibuang.
      var w = Sensor.Tetingkap(app); w.RemoveAll(delegate(IntPtr h) { return !Sensor.Nampak(h); });
      if (w.Count == 0) { nampak[i] = 0; if (menjana[i]) { menjana[i] = false; tulis("chat " + app + " tutup " + pid[i]); } continue; }
      if (++nampak[i] < 3 && !menjana[i]) continue; // pokok baru dikemas kini selepas tetingkap kelihatan semula
      bool ada = false; foreach (var h in w) if (AutomationElement.FromHandle(h).FindFirst(TreeScope.Descendants, syarat[i]) != null) { ada = true; break; }
      if (ada) { tiada[i] = 0; if (!menjana[i]) { menjana[i] = true; tulis("chat " + app + " mula " + pid[i]); } }
      else if (menjana[i] && ++tiada[i] >= 2) { menjana[i] = false; tulis("chat " + app + " siap " + pid[i]); }
    } catch (ElementNotAvailableException) { } catch (InvalidOperationException) { } catch (System.Runtime.InteropServices.COMException) { } catch (TimeoutException) { } }
  }

  static Dictionary<string, int> Ambil(List<IntPtr> tetingkap) {
    var hasil = new Dictionary<string, int>(); var c = new CacheRequest();
    c.Add(AutomationElement.NameProperty); c.Add(AutomationElement.AutomationIdProperty); c.AutomationElementMode = AutomationElementMode.None;
    foreach (var h in tetingkap) {
      var akar = AutomationElement.FromHandle(h); AutomationElementCollection semua;
      using (c.Activate()) semua = akar.FindAll(TreeScope.Descendants, Butang);
      foreach (AutomationElement e in semua) {
        string n = (e.Cached.Name ?? "").Split(':', '"', '\u201c')[0]; if (n.Length > 40) n = n.Substring(0, 40);
        hasil[n + "|" + e.Cached.AutomationId] = 1;
      }
    }
    return hasil;
  }

  public static void Rakam(string app, int saat, string fail) {
    var log = new List<object>(); var t = Stopwatch.StartNew(); Dictionary<string, int> lama = null; var imbas = new List<long>();
    while (t.Elapsed.TotalSeconds < saat) {
      long a = t.ElapsedMilliseconds;
      try {
        var w = Sensor.Tetingkap(app);
        if (w.Count > 0) {
          var kini = Ambil(w); imbas.Add(t.ElapsedMilliseconds - a);
          if (lama == null) log.Add(new { ms = a, bilanganButang = kini.Count });
          else { foreach (var k in kini.Keys) if (!lama.ContainsKey(k)) log.Add(new { ms = a, tambah = k }); foreach (var k in lama.Keys) if (!kini.ContainsKey(k)) log.Add(new { ms = a, hilang = k }); }
          lama = kini;
        }
      } catch (Exception e) { log.Add(new { ms = a, ralat = e.GetType().Name, di = e.StackTrace.Split((char)10)[0].Trim() }); }
      Thread.Sleep(300);
    }
    File.WriteAllText(fail, new JavaScriptSerializer().Serialize(new { app = app, imbasMs = imbas, log = log }).Replace("},{", "},\n{"), new UTF8Encoding(false));
  }
}
