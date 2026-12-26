using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;

/// <summary>Pokok proses dan laluan .exe, baca sahaja.</summary>
static class ProcessTree {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct Entri { public uint saiz, guna, pid; public IntPtr heap; public uint modul, utas, induk; public int utama; public uint bendera; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string exe; }
  [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr CreateToolhelp32Snapshot(uint f, uint pid);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32FirstW(IntPtr h, ref Entri e);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32NextW(IntPtr h, ref Entri e);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool w, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr h, uint f, StringBuilder s, ref int n);
  [DllImport("kernel32.dll")] static extern bool GetProcessTimes(IntPtr h, out long cipta, out long tamat, out long k, out long u);

  public static string Laluan(uint pid) { long c; return Info(pid, out c); }
  static string Info(uint pid, out long cipta) {
    cipta = 0; IntPtr h = OpenProcess(0x1000, false, pid); if (h == IntPtr.Zero) return "";
    try { long a, b, c; GetProcessTimes(h, out cipta, out a, out b, out c); var s = new StringBuilder(1024); int n = s.Capacity; return QueryFullProcessImageNameW(h, 0, s, ref n) ? s.ToString() : ""; }
    finally { CloseHandle(h); }
  }

  /// <summary>Senarai nenek moyang dari induk ke atas: PID dan laluan penuh.</summary>
  public static List<KeyValuePair<uint, string>> Moyang(uint pid) {
    var induk = new Dictionary<uint, uint>(); var hasil = new List<KeyValuePair<uint, string>>();
    IntPtr s = CreateToolhelp32Snapshot(2, 0); if (s == new IntPtr(-1)) return hasil;
    try { var e = new Entri(); e.saiz = (uint)Marshal.SizeOf(typeof(Entri)); if (Process32FirstW(s, ref e)) do induk[e.pid] = e.induk; while (Process32NextW(s, ref e)); } finally { CloseHandle(s); }
    long anak; Info(pid, out anak); uint p;
    for (int i = 0; i < 20 && induk.TryGetValue(pid, out p) && p != 0; i++) {
      long c; string l = Info(p, out c);
      if (c > anak) break; // PID induk dah diguna semula oleh proses lain
      hasil.Add(new KeyValuePair<uint, string>(p, l)); if (c != 0) anak = c; pid = p;
    }
    return hasil;
  }
}
