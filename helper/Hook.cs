using System; using System.Collections; using System.Collections.Generic; using System.Diagnostics; using System.IO; using System.Net.Sockets;
using System.Security.Cryptography; using System.Text; using System.Text.RegularExpressions; using System.Threading; using System.Web.Script.Serialization;

/// <summary>Tukar satu peristiwa hook kepada bentuk PixelMe. Jalan tak pernah mencetak. Jawab hanya mencetak apa yang user sendiri tekan atau tulis.</summary>
static class Hook {
  static readonly DateTime Epoch = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);
  static string S(IDictionary<string, object> d, string k) { object v; return d != null && d.TryGetValue(k, out v) ? v as string ?? "" : ""; }
  static IDictionary<string, object> D(IDictionary<string, object> d, string k) { object v; return d != null && d.TryGetValue(k, out v) ? v as IDictionary<string, object> : null; }
  static string Potong(string s, int n) { s = s.Trim(); if (s.Length <= n) return s; if (char.IsHighSurrogate(s[n - 1])) n--; return s.Substring(0, n); }

  public static string DirData() { string d = Environment.GetEnvironmentVariable("PIXELME_DATA"); return string.IsNullOrEmpty(d) ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "PixelMe") : d; }

  public static void Jalan(string sumber) {
    DateTime mula; try { mula = Process.GetCurrentProcess().StartTime.ToUniversalTime(); } catch { mula = DateTime.UtcNow; }
    var j = Serializer(); var o = Baca(j); if (o == null) return;
    var p = Tukar(o, sumber); if (p == null) return;
    Asas(p, o, sumber, mula);
    if (!Hantar(j.Serialize(p)) && (string)p["jenis"] == "buka") Hidupkan(j);
  }

  static JavaScriptSerializer Serializer() { var j = new JavaScriptSerializer(); j.MaxJsonLength = int.MaxValue; j.RecursionLimit = 1000; return j; }
  static IDictionary<string, object> Baca(JavaScriptSerializer j) {
    string teks; using (var r = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false))) teks = r.ReadToEnd();
    return j.DeserializeObject(teks.TrimStart('\uFEFF')) as IDictionary<string, object>;
  }
  static void Asas(Dictionary<string, object> p, IDictionary<string, object> o, string sumber, DateTime mula) {
    p["v"] = 1; p["app"] = sumber == "codex" ? "codex" : "claude-code"; p["sesi"] = S(o, "session_id"); p["masa"] = (long)(mula - Epoch).TotalMilliseconds;
    // Folder asal projek. `cwd` bertukar bila AI masuk ke folder lain, jadi nama projek dan carian tetingkap akan tersasar.
    string akar = sumber == "claude" ? Environment.GetEnvironmentVariable("CLAUDE_PROJECT_DIR") : null, cwd = (string.IsNullOrEmpty(akar) ? S(o, "cwd") : akar).TrimEnd('\\', '/'); if (cwd != "") p["projek"] = Potong(cwd.Substring(cwd.LastIndexOfAny(new[] { '\\', '/' }) + 1), 100);
    if (S(o, "agent_id") != "") p["agen"] = true;
    uint pid; bool teka, tab; p["permukaan"] = Permukaan(sumber, out pid, out teka, out tab); if (tab) p["tab"] = true; if (teka) p["teka"] = true; else if (pid != 0) p["pid"] = pid;
  }

  /// <summary>Hook jawapan: tahan sampai PixelMe membalas. Exit code 0 tanpa output, kecuali user benar-benar menjawab dari telefon atau menekan butang di laptop.</summary>
  public static int Jawab(string sumber) {
    var mula = DateTime.UtcNow; var j = Serializer(); var o = Baca(j); if (o == null) return 0;
    string e = S(o, "hook_event_name"), alat = S(o, "tool_name"); if (e != "PermissionRequest" && e != "Stop" && e != "PreToolUse") return 0;
    var masuk = D(o, "tool_input"); var p = new Dictionary<string, object>(); Asas(p, o, sumber, mula);
    p["peristiwa"] = e; p["alat"] = alat; p["kunci"] = Kunci(alat, masuk); p["input"] = masuk ?? new Dictionary<string, object>(); p["teks"] = Potong(S(o, "last_assistant_message"), 4000);
    if (e == "Stop") p["folder"] = Potong(S(o, "cwd"), 1000); // untuk mencari gambar yang disebut dalam jawapan
    byte[] isi; int kod = Minta("/tunggu", j.Serialize(p), Timeout.Infinite, out isi); if ((kod != 200 && kod != 202) || isi.Length == 0) return 0;
    using (var s = kod == 200 ? Console.OpenStandardOutput() : Console.OpenStandardError()) { s.Write(isi, 0, isi.Length); s.Flush(); }
    return kod == 200 ? 0 : 2;
  }

  /// <summary>Konteks yang ditambah oleh app pada prompt. User tak menaipnya, jadi ia bukan tajuk.</summary>
  static readonly Regex Konteks = new Regex(@"<(ide_\w+|browser_instruction|system-reminder)>[\s\S]*?</\1>");
  static bool Tanya(string alat) { return alat == "AskUserQuestion" || alat == "ExitPlanMode" || alat == "request_user_input"; }
  // Input AskUserQuestion berubah selepas dijawab, jadi hash tak boleh dipakai untuk alat ini.
  static string Kunci(string alat, IDictionary<string, object> masuk) { return Potong(Tanya(alat) ? alat : alat + ":" + Cincang(masuk), 200); }
  static Dictionary<string, object> Tukar(IDictionary<string, object> o, string sumber) {
    var p = new Dictionary<string, object>(); string alat = S(o, "tool_name"); var masuk = D(o, "tool_input");
    bool tanya = Tanya(alat); if (alat != "") p["kunci"] = Kunci(alat, masuk);
    switch (S(o, "hook_event_name")) {
      case "SessionStart": { string s = S(o, "source"); if (s != "startup" && s != "resume") return null; p["jenis"] = "buka"; if (s == "resume") p["sambung"] = true; Isi(p, "tajuk", S(o, "session_title"), 60); return p; }
      case "UserPromptSubmit": { p["jenis"] = "prompt"; string t = S(o, "session_title"); Isi(p, "tajuk", t != "" ? t : Potong(Regex.Replace(Konteks.Replace(S(o, "prompt"), " "), @"\s+", " ").Trim(), 40), 60); return p; }
      case "PreToolUse": p["jenis"] = tanya ? "perlu_jawapan" : "alat"; if (tanya) Isi(p, "teks", Soalan(masuk), 160); return p;
      case "PostToolUse": case "PostToolUseFailure": p["jenis"] = "alat_siap"; return p;
      case "PermissionRequest": p["jenis"] = tanya ? "perlu_jawapan" : "perlu_allow"; Isi(p, "teks", tanya ? Soalan(masuk) : Ringkas(masuk), 160); return p;
      case "PermissionDenied": p["jenis"] = "dijawab"; return p;
      case "Elicitation": p["jenis"] = "perlu_jawapan"; p["kunci"] = "Elicitation:" + S(o, "mcp_server_name"); Isi(p, "teks", S(o, "message"), 160); return p;
      case "ElicitationResult": p["jenis"] = "dijawab"; p["kunci"] = "Elicitation:" + S(o, "mcp_server_name"); return p;
      case "Notification": { string t = S(o, "notification_type"); if (t == "permission_prompt") p["jenis"] = "perlu_allow"; else if (t == "elicitation_dialog" || t == "agent_needs_input") p["jenis"] = "perlu_jawapan"; else return null; p["kunci"] = "Notification"; return p; }
      case "TaskCreated": p["jenis"] = "tugas_cipta"; p["kunci"] = S(o, "task_id"); Isi(p, "tajuk", S(o, "task_subject"), 60); return p;
      case "TaskCompleted": p["jenis"] = "tugas_siap"; p["kunci"] = S(o, "task_id"); return p;
      case "Stop": p["jenis"] = "siap"; Isi(p, "teks", Regex.Replace(Regex.Replace(S(o, "last_assistant_message"), "```[\\s\\S]*?(```|$)", "\n"), @"https?://\S+", ""), 160); p["latar"] = Latar(o); return p;
      case "StopFailure": p["jenis"] = "ralat"; Isi(p, "teks", S(o, "error"), 160); return p;
      case "Interrupt": p["jenis"] = "batal"; return p;
      case "SessionEnd": p["jenis"] = "tutup"; return p;
    }
    return null;
  }
  static void Isi(Dictionary<string, object> p, string k, string v, int n) { v = Potong(v, n); if (v != "") p[k] = v; }

  static string Soalan(IDictionary<string, object> m) {
    object q; if (m == null || !m.TryGetValue("questions", out q)) return "";
    var a = q as object[]; return a != null && a.Length > 0 ? S(a[0] as IDictionary<string, object>, "question") : "";
  }
  static string Ringkas(IDictionary<string, object> m) {
    foreach (string k in new[] { "command", "cmd", "file_path", "notebook_path", "path", "url", "input" }) {
      object v; if (m == null || !m.TryGetValue(k, out v)) continue;
      var a = v as object[]; string s = a != null ? string.Join(" ", Array.ConvertAll(a, delegate(object x) { return Convert.ToString(x); })) : v as string;
      if (!string.IsNullOrEmpty(s)) return s;
    }
    return "";
  }
  static List<string> Latar(IDictionary<string, object> o) {
    var h = new List<string>(); object v; var a = o.TryGetValue("background_tasks", out v) ? v as object[] : null;
    if (a != null) foreach (object x in a) {
      var d = x as IDictionary<string, object>; string st = S(d, "status");
      if (d == null || st == "completed" || st == "failed" || st == "killed" || st == "stopped") continue;
      string t = S(d, "description"); if (t == "") t = S(d, "command"); h.Add(Potong(t == "" ? "Kerja latar" : t, 160));
    }
    return h;
  }

  /// <summary>Hash input alat dengan kunci tersusun, supaya susunan medan tak mengubah hasil.</summary>
  static string Cincang(object v) {
    var b = new StringBuilder(); Tulis(b, v);
    using (var h = new SHA256Managed()) return BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(b.ToString())), 0, 8).Replace("-", "").ToLowerInvariant();
  }
  static void Tulis(StringBuilder b, object v) {
    var d = v as IDictionary<string, object>; var a = v as object[];
    if (d != null) { var k = new List<string>(d.Keys); k.Sort(StringComparer.Ordinal); b.Append('{'); foreach (string x in k) { b.Append(x).Append('\u0001'); Tulis(b, d[x]); b.Append('\u0002'); } b.Append('}'); }
    else if (a != null) { b.Append('['); foreach (object x in a) { Tulis(b, x); b.Append('\u0002'); } b.Append(']'); }
    else b.Append(Convert.ToString(v, System.Globalization.CultureInfo.InvariantCulture));
  }

  /// <summary>`tab`: claude.exe dijalankan terus oleh VS Code, iaitu oleh extension. Dalam terminal VS Code, induknya ialah shell.</summary>
  static string Permukaan(string sumber, out uint pid, out bool teka, out bool tab) {
    pid = 0; teka = tab = false; uint sebelum = 0; string hasil = "terminal", nama = sumber == "codex" ? "codex.exe" : "claude.exe";
    foreach (var m in ProcessTree.Moyang((uint)Process.GetCurrentProcess().Id)) {
      string l = m.Value.ToLowerInvariant(), exe = l.Substring(l.LastIndexOf('\\') + 1);
      bool desktop = l.Contains("\\windowsapps\\") || l.Contains("\\anthropicclaude\\");
      if (pid == 0 && exe == nama && !(sumber == "claude" && desktop)) pid = m.Key;
      if (desktop && (exe == "claude.exe" || exe == "chatgpt.exe" || exe == "codex.exe")) return "desktop";
      if (exe == "code.exe" && sumber == "claude" && pid != 0 && sebelum == pid) tab = true;
      sebelum = m.Key;
      if (exe == "code.exe" || l.Contains("\\.vscode\\extensions\\")) hasil = "vscode";
      if (l.Contains("\\app-server-daemon\\")) { pid = 0; break; }
    }
    // Codex 0.180 ke atas kongsi satu proses latar antara terminal, VS Code dan app, dan rantai prosesnya terputus. Teka dari tetingkap yang di depan.
    if (sumber == "codex" && pid == 0) { teka = true; string d = Sensor.AppDepan(); hasil = d == "chatgpt" ? "desktop" : d == "vscode" ? "vscode" : "terminal"; }
    return hasil;
  }

  static bool Hantar(string json) { byte[] isi; return Minta("/peristiwa", json, 150, out isi) == 204; }
  /// <summary>POST ke PixelMe. Had sambung sentiasa 150 ms. Pulangkan 0 kalau PixelMe tiada, mati di tengah jalan, atau jawapannya tak lengkap.</summary>
  static int Minta(string laluan, string json, int hadBaca, out byte[] badan) {
    badan = new byte[0];
    try {
      var r = new JavaScriptSerializer().DeserializeObject(File.ReadAllText(Path.Combine(DirData(), "runtime.json"))) as IDictionary<string, object>;
      int port = Convert.ToInt32(r["port"]); Process.GetProcessById(Convert.ToInt32(r["pid"])).Dispose();
      byte[] isi = Encoding.UTF8.GetBytes(json), kepala = Encoding.ASCII.GetBytes("POST " + laluan + " HTTP/1.1\r\nHost: 127.0.0.1:" + port + "\r\nX-PixelMe-Token: " + r["token"] + "\r\nContent-Type: application/json\r\nContent-Length: " + isi.Length + "\r\nConnection: close\r\n\r\n");
      using (var c = new TcpClient()) {
        var t = c.BeginConnect("127.0.0.1", port, null, null); if (!t.AsyncWaitHandle.WaitOne(150)) return 0;
        c.EndConnect(t); c.SendTimeout = hadBaca == 150 ? 150 : 5000; c.ReceiveTimeout = hadBaca == 150 ? 150 : 0; c.NoDelay = true;
        var s = c.GetStream(); var semua = new byte[kepala.Length + isi.Length]; kepala.CopyTo(semua, 0); isi.CopyTo(semua, kepala.Length); s.Write(semua, 0, semua.Length);
        var semuanya = new MemoryStream(); var b = new byte[8192]; int n, akhir = -1; string k = "";
        while (akhir < 0 && semuanya.Length < 65536 && (n = s.Read(b, 0, b.Length)) > 0) { semuanya.Write(b, 0, n); k = Encoding.ASCII.GetString(semuanya.ToArray()); akhir = k.IndexOf("\r\n\r\n", StringComparison.Ordinal); }
        var m = Regex.Match(k, @"^HTTP/1\.1 (\d{3})"); if (akhir < 0 || !m.Success || k.IndexOf("X-PixelMe: 1", 0, akhir, StringComparison.OrdinalIgnoreCase) < 0) return 0;
        var l = Regex.Match(k.Substring(0, akhir), @"Content-Length: (\d+)", RegexOptions.IgnoreCase); int perlu = l.Success ? int.Parse(l.Groups[1].Value) : 0;
        while (semuanya.Length < akhir + 4 + perlu && (n = s.Read(b, 0, b.Length)) > 0) semuanya.Write(b, 0, n);
        if (semuanya.Length < akhir + 4 + perlu) return 0;
        badan = new byte[perlu]; Array.Copy(semuanya.ToArray(), akhir + 4, badan, 0, perlu); return int.Parse(m.Groups[1].Value);
      }
    } catch { return 0; }
  }

  /// <summary>Sesi AI bermula tetapi PixelMe tak jalan: hidupkan, kalau suis auto-muncul ON.</summary>
  static void Hidupkan(JavaScriptSerializer j) {
    string exe = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "PixelMe.exe")); if (!File.Exists(exe)) return;
    try { var t = j.DeserializeObject(File.ReadAllText(Path.Combine(DirData(), "tetapan.json"))) as IDictionary<string, object>; object v; if (t != null && t.TryGetValue("munculSendiri", out v) && false.Equals(v)) return; } catch { }
    var s = new ProcessStartInfo(exe); s.UseShellExecute = true; s.WorkingDirectory = Path.GetDirectoryName(exe); Process.Start(s);
  }
}
