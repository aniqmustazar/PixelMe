import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(import.meta.dirname, '../../helper'), NET = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319';
mkdirSync(join(dir, 'bin'), { recursive: true });
const rujuk = ['System.Web.Extensions.dll', 'WPF\\UIAutomationClient.dll', 'WPF\\UIAutomationTypes.dll', 'WPF\\WindowsBase.dll'].map((r) => `/r:${NET}\\${r}`);
execFileSync(`${NET}\\csc.exe`, ['/nologo', '/target:winexe', '/optimize+', '/codepage:65001', '/warn:4', `/out:${join(dir, 'bin/pixelme-helper.exe')}`, ...rujuk,
  ...readdirSync(dir).filter((f) => f.endsWith('.cs')).map((f) => join(dir, f))], { stdio: 'inherit' });
execFileSync(`${NET}\\csc.exe`, ['/nologo', '/target:exe', '/codepage:65001', `/out:${join(dir, 'bin/screen-tool.exe')}`, join(dir, 'tests/ScreenTool.cs')], { stdio: 'inherit' });
