using System; using System.IO; using System.Media;

/// <summary>Dua bunyi pendek yang dikira terus, tanpa fail bunyi.</summary>
static class Bunyi {
  static readonly double[][] Siap = { new[] { 659.25, .11 }, new[] { 783.99, .11 }, new[] { 1046.5, .45 } }, Perlu = { new[] { 880, .16 }, new[] { 880, .16 }, new[] { 659.25, .4 } };
  static SoundPlayer kini; // elak dikutip GC semasa berbunyi
  public static void Mula(string nama) { try { kini = new SoundPlayer(new MemoryStream(Wav(nama == "siap" ? Siap : Perlu))); kini.Play(); } catch { } }

  static byte[] Wav(double[][] nota) {
    const int R = 44100; var isi = new MemoryStream(); var b = new BinaryWriter(isi);
    foreach (var n in nota) for (int i = 0; i < (int)(R * n[1]); i++) { double t = (double)i / R; b.Write((short)(32767 * .32 * 2 / Math.PI * Math.Asin(Math.Sin(2 * Math.PI * n[0] * t)) * Math.Min(1, i / 220.0) * Math.Exp(-7 * t))); }
    var w = new MemoryStream(); var k = new BinaryWriter(w); Action<string> s = delegate(string x) { foreach (char c in x) k.Write((byte)c); };
    s("RIFF"); k.Write(36 + (int)isi.Length); s("WAVEfmt "); k.Write(16); k.Write((short)1); k.Write((short)1); k.Write(R); k.Write(R * 2); k.Write((short)2); k.Write((short)16); s("data"); k.Write((int)isi.Length); isi.WriteTo(w); return w.ToArray();
  }
}
