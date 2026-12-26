import { contextBridge, ipcRenderer } from 'electron';

const sah = (s: string) => /^(avatar|bubble|panel):[a-z]+$/.test(s);
contextBridge.exposeInMainWorld('pixelme', {
  hantar: (saluran: string, data?: unknown) => { if (sah(saluran)) ipcRenderer.send(saluran, data); },
  terima: (saluran: string, fn: (data: never) => void) => { if (sah(saluran)) ipcRenderer.on(saluran, (_e, d: unknown) => fn(d as never)); },
});
