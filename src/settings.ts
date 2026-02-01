// Settings Manager
export class SettingsManager {
    private settings: {
        player: {
            username: string
            level: number
            avatar: string
        }
        launcher: {
            autoStart: boolean
            minimizeToTray: boolean
            notifications: boolean
            autoUpdate: boolean
            language: string
            theme: string
        }
        game: {
            installPath: string
            maxDownloadSpeed: number
            autoLaunch: boolean
            overlayEnabled: boolean
        }
        privacy: {
            showOnlineStatus: boolean
            allowFriendRequests: boolean
            shareGameActivity: boolean
        }
    }

    constructor() {
        // Load settings from localStorage or use defaults
        const saved = localStorage.getItem('nexus-settings')
        this.settings = saved ? JSON.parse(saved) : this.getDefaultSettings()
    }

    private getDefaultSettings() {
        return {
            player: {
                username: 'Player',
                level: 42,
                avatar: 'N'
            },
            launcher: {
                autoStart: false,
                minimizeToTray: true,
                notifications: true,
                autoUpdate: true,
                language: 'en',
                theme: 'black'
            },
            game: {
                installPath: 'C:\\Games\\Nexus',
                maxDownloadSpeed: 0, // 0 = unlimited
                autoLaunch: false,
                overlayEnabled: true
            },
            privacy: {
                showOnlineStatus: true,
                allowFriendRequests: true,
                shareGameActivity: true
            }
        }
    }

    get(key: string) {
        const keys = key.split('.')
        let value: any = this.settings
        for (const k of keys) {
            value = value[k]
        }
        return value
    }

    set(key: string, value: any) {
        const keys = key.split('.')
        let obj: any = this.settings
        for (let i = 0; i < keys.length - 1; i++) {
            obj = obj[keys[i]]
        }
        obj[keys[keys.length - 1]] = value
        this.save()

        // Handle direct system integrations
        if (key === 'launcher.autoStart') {
            const electronAPI = (window as any).electronAPI
            if (electronAPI && electronAPI.setAutostart) {
                electronAPI.setAutostart(value)
            }
        }
    }

    save() {
        localStorage.setItem('nexus-settings', JSON.stringify(this.settings))
        // Dispatch event for UI updates
        window.dispatchEvent(new CustomEvent('settings-changed', { detail: this.settings }))
    }

    getAll() {
        return this.settings
    }

    reset() {
        this.settings = this.getDefaultSettings()
        this.save()
    }
}

export const settingsManager = new SettingsManager()
