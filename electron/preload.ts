import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
    minimize: () => ipcRenderer.send('window-minimize'),
    maximize: () => ipcRenderer.send('window-maximize'),
    close: () => ipcRenderer.send('window-close'),
    selectDirectory: () => ipcRenderer.invoke('select-directory'),
    setAutostart: (enabled: boolean) => ipcRenderer.send('set-autostart', enabled),
    showNotification: (payload: { title: string; body: string }) => ipcRenderer.send('show-notification', payload),
    restartApp: () => ipcRenderer.send('restart-app'),
    installUpdate: (filePath: string) => ipcRenderer.send('install-update', filePath),
})
