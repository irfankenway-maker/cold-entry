const { contextBridge, ipcRenderer } = require('electron');
let last = null, told = () => {}; ipcRenderer.on('update', (_, u) => { last = u; told(u); });
let beat = null, seen = () => {}; ipcRenderer.on('screen', (_, s) => { beat = s; seen(s); });
contextBridge.exposeInMainWorld('deck', { quit: () => ipcRenderer.send('quit'), lock: () => ipcRenderer.send('lock'), restart: () => ipcRenderer.send('restart'), onUpdate: (f) => { told = f; f(last); }, onScreen: (f) => { seen = f; if (beat) f(beat); }, version: process.argv.find((a) => a.startsWith('--game-version='))?.slice(15) || '' });
