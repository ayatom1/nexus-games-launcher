import { auth, db } from './firebase'
import { User, onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth'
import { doc, onSnapshot, updateDoc } from 'firebase/firestore'
import lottie from 'lottie-web'

export class AuthManager {
    private currentUser: User | null = null
    private avatar: string | null = null
    private listeners: ((user: User | null) => void)[] = []
    private unsubscribeDoc: (() => void) | null = null
    private lockedOverlay: HTMLElement | null = null

    constructor() {
        onAuthStateChanged(auth, (user) => {
            this.currentUser = user

            if (user) {
                document.body.classList.add('logged-in')
                // Subscribe to user doc
                if (this.unsubscribeDoc) this.unsubscribeDoc()

                this.unsubscribeDoc = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
                    if (snap.exists()) {
                        const data = snap.data()

                        // 1. Handle Subscription Expiration (Lazy Check)
                        if (data.tier && data.tier !== 'free' && data.subscriptionExpiresAt) {
                            const expiresAt = data.subscriptionExpiresAt.toDate()
                            if (new Date() > expiresAt) {
                                console.log("Subscription expired. Downgrading to free...")
                                try {
                                    await updateDoc(doc(db, 'users', user.uid), {
                                        tier: 'free',
                                        subscriptionExpiresAt: null
                                    })
                                } catch (e) { console.error("Auto-downgrade failed", e) }
                                return // onSnapshot will trigger again after updateDoc
                            }
                        }

                        // 2. Handle Avatar
                        if (data.avatarBase64) {
                            this.avatar = data.avatarBase64
                            this.notifyListeners()
                        }

                        // 3. Handle Banned Status
                        if (data.banned) {
                            document.body.classList.add('is-banned-mode')
                            this.showLockedOverlay(data)
                        } else {
                            document.body.classList.remove('is-banned-mode')
                            this.handleUnban()
                        }
                    }
                })
            } else {
                document.body.classList.remove('logged-in')
                this.avatar = null
                this.removeLockedOverlay()
                if (this.unsubscribeDoc) {
                    this.unsubscribeDoc()
                    this.unsubscribeDoc = null
                }
            }
            this.notifyListeners()
        })
    }

    private showLockedOverlay(userData: any) {
        if (this.lockedOverlay) return // Already showing

        const overlay = document.createElement('div')
        overlay.id = 'banned-overlay'
        overlay.className = 'fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center animate-fadeIn'
        overlay.innerHTML = `
            <div id="locked-anim" class="w-full max-w-lg h-96"></div>
            <div class="text-center transform translate-y-[-50px]">
                <h1 class="text-5xl font-bold text-red-600 mb-4 drop-shadow-[0_0_15px_rgba(220,38,38,0.5)]">ACCOUNT LOCKED</h1>
                <p class="text-gray-300 text-lg mb-6">Your account has been suspended.</p>
                <p class="text-xl text-white font-bold mb-4">Duration: ${userData.banDuration || 'Permanent'}</p>
                ${userData.bannedAt ? `<p class="text-xs text-gray-500">Suspended on: ${userData.bannedAt.toDate().toLocaleDateString()}</p>` : ''}
            </div>
            <div class="absolute top-0 right-0 p-4 draggable w-full h-8"></div> 
        `
        document.body.appendChild(overlay)
        this.lockedOverlay = overlay

        // Lottie Animation
        const animContainer = document.getElementById('locked-anim')
        if (animContainer) {
            lottie.loadAnimation({
                container: animContainer,
                renderer: 'svg',
                loop: true,
                autoplay: true,
                path: './animations/Locked.json'
            })
        }

        // Auto-remove after 7 seconds
        setTimeout(() => {
            if (this.lockedOverlay) {
                this.lockedOverlay.classList.remove('animate-fadeIn')
                this.lockedOverlay.classList.add('transition-opacity', 'duration-1000', 'opacity-0')
                setTimeout(() => {
                    this.removeLockedOverlay()
                    // Emit event to update UI components (Header, Pages) with duration
                    window.dispatchEvent(new CustomEvent('banned-state-changed', {
                        detail: {
                            banned: true,
                            banDuration: userData.banDuration || 'Permanent',
                            bannedAt: userData.bannedAt ? userData.bannedAt.toDate() : new Date()
                        }
                    }))
                }, 1000)
            }
        }, 7000)
    }

    private removeLockedOverlay() {
        if (this.lockedOverlay) {
            this.lockedOverlay.remove()
            this.lockedOverlay = null
        }
        const existing = document.getElementById('banned-overlay')
        if (existing) existing.remove()
    }

    private handleUnban() {
        this.removeLockedOverlay()
        window.dispatchEvent(new CustomEvent('banned-state-changed', { detail: { banned: false } }))
    }



    public getCurrentUser(): User | null {
        return this.currentUser
    }

    public getAvatar(): string | null {
        return this.avatar
    }

    public getMaskedEmail(): string {
        if (!this.currentUser || !this.currentUser.email) return 'Guest'
        const email = this.currentUser.email
        const [name, domain] = email.split('@')
        const maskedName = name.substring(0, 3) + '*'.repeat(Math.max(0, name.length - 3))
        return `${maskedName}@${domain}`
    }

    public getUsername(): string {
        return this.currentUser?.displayName || 'Player'
    }

    public subscribe(callback: (user: User | null) => void) {
        this.listeners.push(callback)
        callback(this.currentUser)
    }

    public async logout() {
        try {
            await firebaseSignOut(auth)
        } catch (error) {
            console.error('Logout error:', error)
        }
    }

    private notifyListeners() {
        this.listeners.forEach(listener => listener(this.currentUser))
    }
}

export const authManager = new AuthManager()
