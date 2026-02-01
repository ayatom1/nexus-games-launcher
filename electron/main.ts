import { app, BrowserWindow, ipcMain, shell, Notification } from 'electron'
import path from 'path'
import { spawn, ChildProcess } from 'child_process'

let mainWindow: BrowserWindow | null = null

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        frame: false,
        transparent: true,
        backgroundColor: '#00000000',
        icon: path.join(__dirname, '../public/logo.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    })

    // Handle new windows (Popups & External Links)
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        // External links (Discord, etc.) open in default browser
        if (url.includes('discord.gg') || url.includes('discord.com') || url.includes('twitter.com') || url.includes('x.com')) {
            shell.openExternal(url)
            return { action: 'deny' }
        }

        // Auth Popups (Google, etc.) - customized appearance
        return {
            action: 'allow',
            overrideBrowserWindowOptions: {
                autoHideMenuBar: true, // Hides File/Edit menu
                width: 500,
                height: 600,
                center: true,
                frame: true, // Keep standard frame for security/close button
                alwaysOnTop: true
            }
        }
    })

    // Load the app
    if (process.env.VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
        mainWindow.webContents.openDevTools()
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
    }

    mainWindow.on('closed', () => {
        mainWindow = null
    })
}

// Window control handlers
ipcMain.on('window-minimize', () => {
    if (mainWindow) {
        mainWindow.minimize()
    }
})

ipcMain.on('window-maximize', () => {
    if (mainWindow) {
        if (mainWindow.isMaximized()) {
            mainWindow.unmaximize()
        } else {
            mainWindow.maximize()
        }
    }
})

ipcMain.on('window-close', () => {
    if (mainWindow) {
        mainWindow.close()
    }
})

// Folder Selection
import { dialog } from 'electron'

ipcMain.handle('select-directory', async () => {
    if (!mainWindow) return null
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory']
    })
    if (result.canceled) {
        return null
    } else {
        return result.filePaths[0]
    }
})

// Auto-start and Notifications
ipcMain.on('set-autostart', (event, autoStart: boolean) => {
    app.setLoginItemSettings({
        openAtLogin: autoStart,
        path: app.getPath('exe'),
    })
})

ipcMain.on('show-notification', (event, { title, body }) => {
    if (Notification.isSupported()) {
        new Notification({ title, body, icon: path.join(__dirname, '../public/logo.png') }).show()
    }
})

ipcMain.on('restart-app', () => {
    app.relaunch()
    app.exit()
})

import { exec } from 'child_process'
ipcMain.on('install-update', (event, filePath) => {
    // Launch the downloaded installer and quit
    exec(`"${filePath}"`, (err) => {
        if (!err) {
            app.quit()
        }
    })
})

app.whenReady().then(() => {
    createWindow()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})

// Python Server Handling

let pythonProcess: ChildProcess | null = null

function startPythonServer() {
    const pythonScript = path.join(__dirname, '../python/server.py')
    // Check if python or python3 is available. Ideally bundle a portable python.
    // For development, assuming 'python' is in PATH.
    console.log('Starting Python server at:', pythonScript)

    pythonProcess = spawn('python', [pythonScript])

    pythonProcess.stdout?.on('data', (data) => {
        console.log(`Python: ${data}`)
    })

    pythonProcess.stderr?.on('data', (data) => {
        console.error(`Python Error: ${data}`)
    })

    pythonProcess.on('close', (code) => {
        console.log(`Python process exited with code ${code}`)
    })
}

// Start Python on Ready
app.whenReady().then(() => {
    startPythonServer()
})

// Kill Python on Exit
app.on('will-quit', () => {
    if (pythonProcess) {
        pythonProcess.kill()
        pythonProcess = null
    }
})
