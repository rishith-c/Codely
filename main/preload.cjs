'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('codley', {
  fs: {
    list: () => ipcRenderer.invoke('ws:list'),
    read: (rel) => ipcRenderer.invoke('ws:read', rel),
    write: (rel, content) => ipcRenderer.invoke('ws:write', rel, content),
    create: (rel, isDir) => ipcRenderer.invoke('ws:create', rel, isDir),
    remove: (rel) => ipcRenderer.invoke('ws:delete', rel),
    rename: (relOld, relNew) => ipcRenderer.invoke('ws:rename', relOld, relNew),
    exists: (rel) => ipcRenderer.invoke('ws:exists', rel)
  },
  run: {
    file: (rel, stdinText) => ipcRenderer.invoke('run:file', rel, stdinText),
    stop: () => ipcRenderer.invoke('run:stop'),
    onOutput: (cb) => {
      const listener = (_e, payload) => cb(payload);
      ipcRenderer.on('run:output', listener);
      return () => ipcRenderer.removeListener('run:output', listener);
    }
  },
  store: {
    get: (name) => ipcRenderer.invoke('store:get', name),
    set: (name, data) => ipcRenderer.invoke('store:set', name, data)
  },
  ai: {
    ask: (payload) => ipcRenderer.invoke('ai:ask', payload),
    nvidia: (payload) => ipcRenderer.invoke('ai:nvidia', payload),
    tts: (text) => ipcRenderer.invoke('ai:tts', text)
  },
  app: {
    info: () => ipcRenderer.invoke('app:info'),
    openWorkspace: () => ipcRenderer.invoke('shell:openWorkspace'),
    smokeBooted: () => ipcRenderer.send('smoke:booted'),
    isE2E: process.argv.includes('--codley-e2e'),
    e2eDone: (pass, log) => ipcRenderer.send('e2e:done', { pass, log })
  }
});
