import { settingsManager } from './settings'
import { t } from './translations'

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface Game {
    id: string
    title: string
    coverImageUrl: string
    downloadUrl: string
    size: string
}

class DownloadManager {
    private static instance: DownloadManager

    private constructor() { }

    static getInstance(): DownloadManager {
        if (!DownloadManager.instance) {
            DownloadManager.instance = new DownloadManager()
        }
        return DownloadManager.instance
    }

    async checkInternetSpeed(): Promise<{ speed_mbps: number; pass: boolean }> {
        try {
            const response = await fetch('http://127.0.0.1:5000/api/check_speed')
            const data = await response.json()
            return data
        } catch (error) {
            console.error('Speed test failed:', error)
            return { speed_mbps: 0, pass: false }
        }
    }

    validateInstallPath(): boolean {
        const path = settingsManager.get('game.installPath')
        return !!path && path.length > 0
    }

    async initiateDownload(game: any) {
        // Step 0: Get user tier and show Subscription Review Modal
        const { auth } = await import('./firebase')
        const { getDoc, doc } = await import('firebase/firestore')
        const { db } = await import('./firebase')

        let userTier = 'Free'
        if (auth.currentUser) {
            const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid))
            userTier = userDoc.data()?.tier || 'Free'
        }

        // Subscription Review Modal removed as per user request (UI already filters access)
        // const approved = await this.showSubscriptionReview(game, userTier)
        // if (!approved) return

        // Step 1: Show Loading / Checking Speed Modal
        this.showModal('Checking Connection Speed...', 'loading')

        // Step 2: Check Speed
        const speedResult = await this.checkInternetSpeed()

        if (!speedResult.pass && speedResult.speed_mbps < 1.0) {
            this.showModal('Connection Too Slow!', 'error',
                `Your download speed is ${speedResult.speed_mbps} Mbps. Minimum 1 MB/s required for stable download.`)
            return
        }

        // Step 3: Check Install Path
        if (!this.validateInstallPath()) {
            this.showModal('Missing Install Location', 'error',
                'Please select a Game Install Location in Settings first.',
                [
                    { text: 'Go to Settings', action: () => this.goToSettings() },
                    { text: 'Cancel', action: () => this.closeModal() }
                ]
            )
            return
        }

        // Step 4: Show "Big Card" Download Modal
        this.showBigDownloadCard(game, speedResult.speed_mbps)
    }

    private goToSettings() {
        this.closeModal()
        const settingsTab = document.querySelector('[data-page="settings"]') as HTMLElement
        if (settingsTab) settingsTab.click()

        // Switch to Game tab within settings
        setTimeout(() => {
            const gameTab = document.querySelector('.settings-tab[data-tab="game"]') as HTMLElement
            if (gameTab) gameTab.click()
        }, 100)
    }

    private showModal(title: string, type: 'loading' | 'error' | 'info', message: string = '', actions: { text: string; action: () => void }[] = []) {
        const modalId = 'download-modal'
        let modal = document.getElementById(modalId)
        if (modal) modal.remove()

        modal = document.createElement('div')
        modal.id = modalId
        modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn'

        let content = ''
        if (type === 'loading') {
            content = `
                <div class="bg-nexus-gray/90 border border-white/10 rounded-2xl p-6 flex flex-col items-center gap-4 shadow-2xl backdrop-blur-md transform scale-100 transition-transform">
                    <div class="w-10 h-10 border-4 border-nexus-blue border-t-transparent rounded-full animate-spin"></div>
                    <h3 class="text-sm font-bold text-white tracking-wider">${title.toUpperCase()}</h3>
                </div>
            `
        } else {
            content = `
                <div class="bg-nexus-gray border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl transform scale-100 transition-transform relative overflow-hidden">
                    <div class="absolute inset-0 bg-gradient-to-br from-nexus-blue/10 to-purple-500/10 z-0"></div>
                    <div class="relative z-10">
                        <h3 class="text-xl font-bold ${type === 'error' ? 'text-red-500' : 'text-white'} mb-2">${title}</h3>
                        <p class="text-gray-300 text-sm mb-6 leading-relaxed">${message}</p>
                        <div class="flex gap-3 justify-end">
                            ${actions.length > 0 ? '' : `<button id="modal-close-btn" class="btn-nexus bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 rounded-lg text-sm transition-colors cursor-pointer">Close</button>`}
                        </div>
                    </div>
                </div>
            `
        }

        modal.innerHTML = content
        document.body.appendChild(modal)

        // Attach actions
        if (actions.length > 0) {
            const btnContainer = modal.querySelector('.flex')
            actions.forEach(act => {
                const btn = document.createElement('button')
                btn.className = 'btn-nexus bg-white text-black font-bold px-4 py-1.5 rounded-lg hover:bg-gray-200 transition-colors text-sm cursor-pointer'
                btn.textContent = act.text
                btn.onclick = act.action
                btnContainer?.appendChild(btn)
            })
        } else {
            document.getElementById('modal-close-btn')?.addEventListener('click', () => this.closeModal())
        }
    }

    private showBigDownloadCard(game: Game, speed: number) {
        this.closeModal()
        const modalId = 'big-download-card'
        let modal = document.getElementById(modalId)
        if (modal) modal.remove()

        modal = document.createElement('div')
        modal.id = modalId
        modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn p-4'

        // Compact, centered card with background image
        modal.innerHTML = `
            <div class="relative w-full max-w-2xl rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10 group">
                <!-- Background Image -->
                <div class="absolute inset-0 z-0">
                    <img src="${game.coverImageUrl}" class="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700">
                    <div class="absolute inset-0 bg-gradient-to-t from-nexus-gray via-nexus-gray/80 to-nexus-gray/40"></div>
                </div>

                <!-- Content -->
                <div class="relative z-10 p-8 flex flex-col items-center text-center">
                     <div class="absolute top-4 right-4 flex gap-2">
                         <button id="minimize-big-card" class="text-white/50 hover:text-white transition-colors bg-black/20 hover:bg-black/40 rounded-full p-2 cursor-pointer backdrop-blur-sm">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4"/></svg>
                         </button>
                         <button id="close-big-card" class="text-white/50 hover:text-white transition-colors bg-black/20 hover:bg-black/40 rounded-full p-2 cursor-pointer backdrop-blur-sm">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                         </button>
                     </div>

                     <img src="${game.coverImageUrl}" class="w-24 h-32 rounded-lg shadow-2xl mb-6 object-cover border border-white/20 transform hover:-translate-y-2 transition-transform duration-500">
                     
                     <h1 class="text-3xl font-black text-white mb-2 uppercase tracking-tight drop-shadow-lg">${game.title}</h1>
                     
                     <div class="flex items-center gap-4 text-gray-300 mb-8 font-mono text-xs">
                        <span class="bg-black/40 px-3 py-1 rounded-full border border-white/5 backdrop-blur-sm flex items-center gap-2">
                             <svg class="w-3 h-3 text-nexus-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                             ${speed} Mbps
                        </span>
                        <span class="bg-black/40 px-3 py-1 rounded-full border border-white/5 backdrop-blur-sm flex items-center gap-2">
                             <svg class="w-3 h-3 text-nexus-purple" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"/></svg>
                             ${game.size || 'Unknown Size'}
                        </span>
                     </div>

                     <div class="w-full max-w-sm">
                        <button id="start-download-real" class="w-full group relative px-8 py-4 bg-white text-black font-black text-lg rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-[1.02] transition-all cursor-pointer overflow-hidden">
                            <span class="relative z-10 flex items-center justify-center gap-2">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                                START INSTALLATION
                            </span>
                        </button>

                         <!-- Progress Area (Hidden initially) -->
                         <div id="download-progress-area" class="hidden w-full bg-black/30 backdrop-blur-md rounded-xl p-4 border border-white/5">
                            <div class="flex justify-between text-xs font-bold text-gray-300 mb-2">
                                 <span id="progress-status" class="animate-pulse">Initializing...</span>
                                 <span id="progress-percent">0%</span>
                            </div>
                            <div class="h-2 bg-white/10 rounded-full overflow-hidden mb-4">
                                <div id="progress-bar" class="h-full bg-gradient-to-r from-nexus-blue to-nexus-purple w-0 transition-all duration-300 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                            </div>
                            <div class="flex gap-2">
                                <button id="pause-download-real" class="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-2 rounded-lg text-sm transition-colors border border-white/5 cursor-pointer">
                                    ${t('pause')}
                                </button>
                                <button id="resume-download-real" class="hidden flex-1 bg-nexus-blue/20 hover:bg-nexus-blue/30 text-nexus-blue font-bold py-2 rounded-lg text-sm transition-all border border-nexus-blue/30 cursor-pointer">
                                    ${t('resume')}
                                </button>
                            </div>
                            <p class="text-[10px] text-center text-gray-500 mt-2">Please keep the launcher open.</p>
                         </div>
                     </div>
                </div>
            </div>
        `
        document.body.appendChild(modal)

        // Minimize Logic
        document.getElementById('minimize-big-card')?.addEventListener('click', () => this.minimizeModal(game))

        // Close Logic
        document.getElementById('close-big-card')?.addEventListener('click', () => {
            fetch('http://127.0.0.1:5000/api/download/cancel', { method: 'POST' })
            modal.remove()
        })

        document.getElementById('start-download-real')?.addEventListener('click', () => {
            this.startRealDownload(game)
        })

        document.getElementById('pause-download-real')?.addEventListener('click', () => {
            fetch('http://127.0.0.1:5000/api/download/pause', { method: 'POST' })
        })

        document.getElementById('resume-download-real')?.addEventListener('click', () => {
            fetch('http://127.0.0.1:5000/api/download/resume', { method: 'POST' })
        })
    }

    // Create Mini Widget
    private minimizeModal(game: Game) {
        document.getElementById('big-download-card')?.classList.add('hidden')

        const miniId = 'mini-download-widget'
        if (document.getElementById(miniId)) return

        const mini = document.createElement('div')
        mini.id = miniId
        mini.className = 'fixed bottom-4 right-4 z-[90] bg-nexus-gray/90 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-2xl flex items-center gap-4 w-80 animate-slideUp'
        mini.innerHTML = `
            <img src="${game.coverImageUrl}" class="w-12 h-12 rounded-lg object-cover">
            <div class="flex-1 overflow-hidden">
                <h4 class="text-white font-bold text-sm truncate">${game.title}</h4>
                <div class="h-1.5 bg-white/10 rounded-full mt-1.5 overflow-hidden">
                     <div id="mini-progress-bar" class="h-full bg-nexus-blue w-0"></div>
                </div>
                <div class="flex justify-between text-[10px] text-gray-400 mt-1">
                    <span id="mini-progress-text">0%</span>
                    <span id="mini-status-text">Downloading...</span>
                </div>
            </div>
            <div class="flex flex-col gap-1">
                <button id="restore-big-card" class="text-white hover:text-nexus-blue"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg></button>
                <button id="close-mini-card" class="text-white hover:text-red-500"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
            </div>
        `
        document.body.appendChild(mini)

        // Restore
        document.getElementById('restore-big-card')?.addEventListener('click', () => {
            mini.remove()
            document.getElementById('big-download-card')?.classList.remove('hidden')
        })

        // Close (Cancel)
        document.getElementById('close-mini-card')?.addEventListener('click', () => {
            fetch('http://127.0.0.1:5000/api/download/cancel', { method: 'POST' })
            mini.remove()
            document.getElementById('big-download-card')?.remove()
        })
    }

    private async startRealDownload(game: Game) {
        const btn = document.getElementById('start-download-real')
        const progressArea = document.getElementById('download-progress-area')

        if (btn) btn.style.display = 'none'
        if (progressArea) progressArea.classList.remove('hidden')

        // 1. Start Download via Python API
        try {
            const path = settingsManager.get('game.installPath')
            const response = await fetch('http://127.0.0.1:5000/api/download', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    url: game.downloadUrl,
                    path: path,
                    name: game.title
                })
            })
            const result = await response.json()

            if (result.message === 'Added to queue') {
                this.showModal(t('queue'), 'info', 'Download added to queue and will start automatically.')
                return
            }

            if (result.error) {
                this.showModal('Download Error', 'error', result.error)
                return
            }
        } catch (error) {
            console.error(error)
            this.showModal('Backend Error', 'error', 'Could not connect to Download Server.')
            return
        }

        // 2. Poll for Progress
        const interval = setInterval(async () => {
            try {
                const res = await fetch('http://127.0.0.1:5000/api/download/status')
                const status = await res.json()

                // Update UI (Big Card)
                const bar = document.getElementById('progress-bar')
                const text = document.getElementById('progress-percent')
                const statusText = document.getElementById('progress-status')

                if (bar) bar.style.width = `${status.progress}%`
                if (text) text.innerText = `${status.progress}%`
                if (statusText) statusText.innerText = status.message || capitalize(status.status)

                if (status.status === 'paused') {
                    document.getElementById('pause-download-real')?.classList.add('hidden')
                    document.getElementById('resume-download-real')?.classList.remove('hidden')
                } else if (status.status === 'downloading') {
                    document.getElementById('pause-download-real')?.classList.remove('hidden')
                    document.getElementById('resume-download-real')?.classList.add('hidden')
                }

                // Update UI (Mini Widget)
                const miniBar = document.getElementById('mini-progress-bar')
                const miniText = document.getElementById('mini-progress-text')
                const miniStatus = document.getElementById('mini-status-text')

                if (miniBar) miniBar.style.width = `${status.progress}%`
                if (miniText) miniText.innerText = `${status.progress}%`
                if (miniStatus) miniStatus.innerText = status.message || (status.status === 'paused' ? t('paused') : capitalize(status.status))

                // Completion or Error
                if (status.status === 'complete') {
                    clearInterval(interval)
                    // ... (Completion logic for big card) ...
                    if (statusText) {
                        statusText.innerText = 'Installation Complete!'
                        statusText.classList.add('text-green-500')
                    }
                    if (bar) bar.classList.add('bg-green-500')

                    // Mini Widget Completion
                    if (miniStatus) {
                        miniStatus.innerText = 'Complete!'
                        miniStatus.classList.add('text-green-500')
                    }
                    if (miniBar) miniBar.classList.add('bg-green-500')

                    const electronAPI = (window as any).electronAPI
                    if (electronAPI && electronAPI.showNotification) {
                        electronAPI.showNotification({ title: t('downloadComplete'), body: `${game.title} ${t('gameReady')}` })
                    } else {
                        new Notification(t('downloadComplete'), { body: `${game.title} ${t('gameReady')}` })
                    }
                } else if (status.status === 'error') {
                    clearInterval(interval)
                    // ... (Error logic) ...
                    if (statusText) {
                        statusText.innerText = `Error: ${status.message}`
                        statusText.classList.add('text-red-500')
                    }
                } else if (status.status === 'cancelled') {
                    clearInterval(interval)
                    if (statusText) statusText.innerText = 'Cancelled'
                    if (miniStatus) miniStatus.innerText = 'Cancelled'
                }

            } catch (err) {
                console.error('Polling error', err)
            }
        }, 1000)
    }

    private updateStats(speed: string | number, size: string) {
        const card = document.getElementById('big-download-card')
        if (card) {
            const statsContainer = card.querySelector('.font-mono')
            // The new structure has spans directly inside font-mono or nested?
            // In the new HTML: <div class="... font-mono ..."> <span ...>...</span> <span ...>...</span> </div>
            // So querySelectorAll('span') inside the container should work.
            if (statsContainer) {
                const spans = statsContainer.querySelectorAll('span')
                // spans[0] is Speed, spans[1] is Size.
                // Note: spans[0] content is <svg>... Mbps. We want to update just text? 
                // Updating textContent wipes the SVG. 
                // Let's use lastChild.textContent since text is after SVG.

                if (spans.length >= 2) {
                    if (speed) {
                        const speedTextNode = Array.from(spans[0].childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim().length! > 0)
                        if (speedTextNode) speedTextNode.textContent = ` ${speed} Mbps`
                    }
                    if (size) {
                        const sizeTextNode = Array.from(spans[1].childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim().length! > 0)
                        if (sizeTextNode) sizeTextNode.textContent = ` ${size}`
                    }
                }
            }
        }
    }

    private async showSubscriptionReview(game: any, userTier: string): Promise<boolean> {
        return new Promise((resolve) => {
            const modalId = 'subscription-review-modal'
            let modal = document.getElementById(modalId)
            if (modal) modal.remove()

            // Tier hierarchy
            const getTierValue = (tier: string) => {
                switch (tier.toLowerCase()) {
                    case 'plus': return 3
                    case 'pro': return 2
                    case 'essential': return 1
                    default: return 0
                }
            }

            const userTierVal = getTierValue(userTier)
            const gameTierVal = getTierValue(game.tier || 'Free')
            const isApproved = userTierVal >= gameTierVal

            // Tier badge HTML
            const getTierBadge = (tier: string) => {
                const colors: any = {
                    'Free': 'bg-green-500/20 text-green-400 border-green-500/30',
                    'Essential': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
                    'Pro': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
                    'Plus': 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                }
                return `<span class="inline-flex items-center px-3 py-1.5 rounded-lg ${colors[tier] || colors['Free']} border text-sm font-bold">${tier.toUpperCase()}</span>`
            }

            modal = document.createElement('div')
            modal.id = modalId
            modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fadeIn'
            modal.innerHTML = `
                <div class="bg-nexus-gray/95 border ${isApproved ? 'border-green-500/30' : 'border-red-500/30'} rounded-2xl p-8 max-w-md w-full shadow-2xl backdrop-blur-md transform scale-100 transition-all">
                    <h2 class="text-2xl font-bold text-white mb-6 text-center">Subscription Review</h2>
                    
                    <!-- Game Info -->
                    <div class="flex items-center gap-4 mb-6 bg-black/20 p-4 rounded-xl">
                        <img src="${game.coverImageUrl || game.coverImageBase64}" class="w-20 h-20 rounded-lg object-cover" alt="${game.title}">
                        <div class="flex-1">
                            <h3 class="text-white font-bold text-lg">${game.title}</h3>
                            <p class="text-gray-400 text-sm">${game.size || 'Unknown size'}</p>
                        </div>
                    </div>

                    <!-- Tier Comparison -->
                    <div class="space-y-4 mb-6">
                        <div class="flex justify-between items-center">
                            <span class="text-gray-400 text-sm">Required Tier:</span>
                            ${getTierBadge(game.tier || 'Free')}
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-gray-400 text-sm">Your Plan:</span>
                            ${getTierBadge(userTier)}
                        </div>
                    </div>

                    <!-- Status Indicator -->
                    <div class="flex items-center justify-center gap-3 mb-6 p-4 rounded-xl ${isApproved ? 'bg-green-500/10' : 'bg-red-500/10'}">
                        ${isApproved ? `
                            <svg class="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
                            <span class="text-green-400 font-bold text-lg">Access Granted</span>
                        ` : `
                            <svg class="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12"/></svg>
                            <span class="text-red-400 font-bold text-lg">Access Denied</span>
                        `}
                    </div>

                    ${!isApproved ? `
                        <p class="text-gray-300 text-sm text-center mb-6">
                            You need a <strong>${game.tier}</strong> subscription to download this game.
                        </p>
                    ` : ''}

                    <!-- Action Buttons -->
                    <div class="flex gap-3">
                        ${isApproved ? `
                            <button id="sub-review-continue" class="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                                Continue
                            </button>
                        ` : `
                            <button id="sub-review-upgrade" class="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                                Upgrade Plan
                            </button>
                        `}
                        <button id="sub-review-cancel" class="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                            Cancel
                        </button>
                    </div>
                </div>
            `
            document.body.appendChild(modal)

            // Event Listeners
            document.getElementById('sub-review-continue')?.addEventListener('click', () => {
                modal.remove()
                resolve(true)
            })

            document.getElementById('sub-review-upgrade')?.addEventListener('click', () => {
                modal.remove()
                // Navigate to subscription page
                const subTab = document.querySelector('[data-page="subscription"]') as HTMLElement
                if (subTab) subTab.click()
                resolve(false)
            })

            document.getElementById('sub-review-cancel')?.addEventListener('click', () => {
                modal.remove()
                resolve(false)
            })
        })
    }

    private closeModal() {
        document.getElementById('download-modal')?.remove()
    }
}

export const downloadManager = DownloadManager.getInstance()
