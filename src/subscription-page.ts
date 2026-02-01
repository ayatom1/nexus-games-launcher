
import { db, auth } from './firebase'
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { authManager } from './auth-manager'
import lottie from 'lottie-web'

// Shared Tier Icons (Single Source of Truth for this page)
const TIER_ICONS_SVG: Record<string, string> = {
    'Free': `<svg class="w-24 h-24 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
    'Essential': `<svg class="w-24 h-24 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>`,
    'Pro': `<svg class="w-24 h-24 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`,
    'Plus': `<svg class="w-24 h-24 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>`
}


export function createSubscriptionPage(): HTMLElement {
    const page = document.createElement('div')
    page.className = 'p-8 animate-fadeIn h-full overflow-y-auto'
    page.innerHTML = `
      <div class="max-w-6xl mx-auto space-y-12 pb-12">
        
        <!-- Header -->
        <h1 class="text-4xl font-bold gradient-text flex items-center gap-3">
            <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            Subscription Plans
        </h1>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <!-- Left Side: Profile & Redeem -->
            <div class="lg:col-span-1 space-y-8">
                <!-- User Info Card -->
                <div class="glass p-6 rounded-2xl relative overflow-hidden">
                    <div class="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 z-0"></div>
                    <div class="relative z-10 flex flex-col items-center text-center">
                        <div class="w-20 h-20 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 border-2 border-white/20 flex items-center justify-center text-2xl font-bold text-white shadow-xl overflow-hidden mb-4">
                            <img id="sub-user-avatar" class="w-full h-full object-cover hidden" alt="User Avatar">
                            <span id="sub-user-initial">?</span>
                        </div>
                        <h2 id="sub-user-name" class="text-xl font-bold text-white mb-4 truncate w-full">Guest</h2>
                        
                        <div id="sub-user-tier-badge" class="flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-800/50 border border-gray-700 backdrop-blur-md mb-2 w-fit">
                            <span id="current-tier-icon" class="w-5 h-5"></span>
                            <span id="sub-user-tier" class="text-sm font-bold uppercase tracking-wide gradient-text">Free</span>
                        </div>
                        <p id="sub-user-expiry" class="text-[10px] text-gray-500 italic"></p>
                    </div>
                </div>

                <!-- Redeem Code Card -->
                <div class="glass p-6 rounded-2xl border border-nexus-blue/30 relative group">
                    <h3 class="text-xs font-black text-nexus-blue uppercase tracking-widest mb-4">Redeem Subscription</h3>
                    <div class="space-y-4">
                        <div class="relative">
                            <input type="text" id="redeem-input" class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-sm uppercase placeholder:text-gray-600 focus:border-nexus-blue outline-none transition-all" placeholder="XXXX-XXXX-XXXX-XXXX">
                        </div>
                        <button id="activate-code-btn" class="w-full bg-nexus-blue text-white py-3 rounded-xl font-black text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-nexus-blue/20 cursor-pointer">
                            ACTIVATE CODE
                        </button>
                    </div>
                </div>
            </div>

            <!-- Right Side: Plans Grid -->
            <div class="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                 <!-- Essential -->
                <div class="glass rounded-2xl p-6 relative overflow-hidden group hover:bg-white/5 transition-colors border border-blue-500/30">
                    <div class="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors"></div>
                    <div class="relative z-10 flex flex-col items-center text-center h-full">
                        <div class="w-24 h-24 mb-4 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)] transform group-hover:rotate-6 transition-transform">
                            ${TIER_ICONS_SVG['Essential']}
                        </div>
                        <h3 class="text-xl font-bold text-blue-400 mb-1">Essential</h3>
                        <p class="text-[10px] text-gray-400 mb-4 h-8">Unlock standard access games.</p>
                        <div class="text-2xl font-bold text-white mb-6">$4.99<span class="text-xs text-gray-500 font-normal">/mo</span></div>
                        <button class="upgrade-btn w-full mt-auto py-2 rounded-xl text-sm font-bold transition-all transform hover:scale-105 bg-blue-600 hover:bg-blue-500 text-white" data-tier="Essential">Purchase</button>
                    </div>
                </div>

                <!-- Pro -->
                <div class="glass rounded-2xl p-6 relative overflow-hidden group hover:bg-white/5 transition-colors border border-yellow-500/30">
                    <div class="absolute inset-0 bg-yellow-500/5 group-hover:bg-yellow-500/10 transition-colors"></div>
                    <div class="relative z-10 flex flex-col items-center text-center h-full">
                        <div class="absolute top-0 right-0 bg-yellow-500 text-black text-[8px] font-black px-2 py-0.5 rounded-bl-lg">POPULAR</div>
                        <div class="w-24 h-24 mb-4 drop-shadow-[0_0_15px_rgba(234,179,8,0.5)] transform group-hover:rotate-6 transition-transform">
                            ${TIER_ICONS_SVG['Pro']}
                        </div>
                        <h3 class="text-xl font-bold text-yellow-400 mb-1">Pro</h3>
                        <p class="text-[10px] text-gray-400 mb-4 h-8">Unlock Pro tier games & faster speeds.</p>
                        <div class="text-2xl font-bold text-white mb-6">$9.99<span class="text-xs text-gray-500 font-normal">/mo</span></div>
                        <button class="upgrade-btn w-full mt-auto py-2 rounded-xl text-sm font-bold transition-all transform hover:scale-105 bg-gradient-to-r from-yellow-600 to-orange-600 text-white" data-tier="Pro">Purchase</button>
                    </div>
                </div>

                <!-- Plus -->
                <div class="glass rounded-2xl p-6 relative overflow-hidden group hover:bg-white/5 transition-colors border border-purple-500/30">
                    <div class="absolute inset-0 bg-purple-500/5 group-hover:bg-purple-500/10 transition-colors"></div>
                    <div class="relative z-10 flex flex-col items-center text-center h-full">
                        <div class="w-24 h-24 mb-4 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)] transform group-hover:rotate-6 transition-transform">
                            ${TIER_ICONS_SVG['Plus']}
                        </div>
                        <h3 class="text-xl font-bold text-purple-400 mb-1">Plus</h3>
                        <p class="text-[10px] text-gray-400 mb-4 h-8">Ultimate access to all games.</p>
                        <div class="text-2xl font-bold text-white mb-6">$14.99<span class="text-xs text-gray-500 font-normal">/mo</span></div>
                        <button class="upgrade-btn w-full mt-auto py-2 rounded-xl text-sm font-bold transition-all transform hover:scale-105 bg-purple-600 hover:bg-purple-500 text-white" data-tier="Plus">Purchase</button>
                    </div>
                </div>
            </div>
        </div>

      </div>

      <!-- REDEEM ANIMATION OVERLAY -->
      <div id="redeem-animation-overlay" class="hidden fixed inset-0 z-[300] bg-black/90 backdrop-blur-md flex items-center justify-center">
        <div class="flex flex-col items-center gap-6 max-w-sm text-center p-8">
            <div id="lottie-container" class="w-48 h-48"></div>
            <h2 id="redeem-msg" class="text-2xl font-black text-white uppercase tracking-tight">Activating...</h2>
            <p id="redeem-submsg" class="text-gray-400 text-sm">Please wait while we process your request.</p>
            <button id="close-redeem-overlay" class="hidden btn-nexus bg-white/10 hover:bg-white/20 text-white px-8 py-3 rounded-xl font-bold mt-4">BACK TO STORE</button>
        </div>
      </div>
    `
    return page
}

export function initializeSubscriptionPage() {
    const nameEl = document.getElementById('sub-user-name')
    const tierEl = document.getElementById('sub-user-tier')
    const expiryEl = document.getElementById('sub-user-expiry')
    const initialEl = document.getElementById('sub-user-initial')
    const avatarImg = document.getElementById('sub-user-avatar') as HTMLImageElement
    const tierIconEl = document.getElementById('current-tier-icon')
    const badgeContainer = document.getElementById('sub-user-tier-badge')

    // Redeem UI
    const redeemBtn = document.getElementById('activate-code-btn')
    const redeemInput = document.getElementById('redeem-input') as HTMLInputElement
    const overlay = document.getElementById('redeem-animation-overlay')
    const lottieContainer = document.getElementById('lottie-container')
    const redeemMsg = document.getElementById('redeem-msg')
    const redeemSubMsg = document.getElementById('redeem-submsg')
    const closeBtn = document.getElementById('close-redeem-overlay')

    let animation: any = null

    const showRedeemStatus = (type: 'loading' | 'success' | 'error', msg: string, submsg: string) => {
        overlay?.classList.remove('hidden')
        if (redeemMsg) redeemMsg.innerText = msg
        if (redeemSubMsg) redeemSubMsg.innerText = submsg

        if (animation) animation.destroy()

        let path = './animations/Clock_loop.json'
        if (type === 'success') path = './animations/success-check.json'
        if (type === 'error') path = './animations/Error.json'

        animation = lottie.loadAnimation({
            container: lottieContainer!,
            renderer: 'svg',
            loop: type === 'loading',
            autoplay: true,
            path: path
        })

        if (type !== 'loading') {
            closeBtn?.classList.remove('hidden')
        } else {
            closeBtn?.classList.add('hidden')
        }
    }

    closeBtn?.addEventListener('click', () => {
        overlay?.classList.add('hidden')
        window.location.reload() // Refresh to show new tier
    })

    redeemBtn?.addEventListener('click', async () => {
        const code = redeemInput.value.trim().toUpperCase()
        if (!code) return

        const user = auth.currentUser
        if (!user) return alert("Please login first")

        showRedeemStatus('loading', 'Checking Code...', 'Verifying with server...')

        // Artificial Delay for "Prestige" (10-14 seconds)
        const delay = Math.floor(Math.random() * (14000 - 10000 + 1) + 10000)
        await new Promise(resolve => setTimeout(resolve, delay))

        try {
            const codeRef = doc(db, 'codes', code)
            const codeSnap = await getDoc(codeRef)

            if (!codeSnap.exists()) {
                showRedeemStatus('error', 'Invalid Code', 'The code you entered does not exist.')
                return
            }

            const codeData = codeSnap.data()
            const usedBy = codeData.usedBy || []

            // 1. Check Use Limit
            if (usedBy.length >= (codeData.maxUsers || 1)) {
                showRedeemStatus('error', 'Code Full', 'This code has reached its maximum usage limit.')
                return
            }

            // 2. Check if this user already used it
            if (usedBy.includes(user.uid)) {
                showRedeemStatus('error', 'Already Used', 'You have already redeemed this code.')
                return
            }

            // Valid! Activate.
            const durationDays = codeData.durationDays || 30
            const expiryDate = new Date()
            expiryDate.setDate(expiryDate.getDate() + durationDays)

            // Update user
            await updateDoc(doc(db, 'users', user.uid), {
                tier: codeData.tier,
                subscriptionExpiresAt: expiryDate
            })

            // Update code usage
            await updateDoc(codeRef, {
                usedBy: arrayUnion(user.uid)
            })

            showRedeemStatus('success', 'Activation Success!', `Your ${codeData.tier} tier is active for ${durationDays} days.`)

        } catch (err) {
            console.error(err)
            showRedeemStatus('error', 'Server Error', 'Failed to process request.')
        }
    })

    // Profile Logic
    onAuthStateChanged(auth, async (user) => {
        const avatar = authManager.getAvatar()
        updateUserInfo(user, avatar)

        if (user) {
            const userDoc = await getDoc(doc(db, 'users', user.uid))
            const userData = userDoc.data()
            const currentTier = userData?.tier || 'free'

            updateTierUI(currentTier)
            updateButtons(currentTier)

            if (userData?.subscriptionExpiresAt) {
                const date = userData.subscriptionExpiresAt.toDate()
                if (expiryEl) expiryEl.innerText = `Expires: ${date.toLocaleDateString()}`
            }
        } else {
            updateTierUI('free')
        }
    })

    function updateUserInfo(user: any, avatar: string | null) {
        if (!user) {
            if (nameEl) nameEl.textContent = 'Guest'
            if (initialEl) { initialEl.textContent = '?'; initialEl.classList.remove('hidden') }
            if (avatarImg) { avatarImg.src = ''; avatarImg.classList.add('hidden') }
            return
        }
        if (nameEl) nameEl.textContent = user.displayName || user.email
        if (avatar && avatarImg) {
            avatarImg.src = avatar
            avatarImg.classList.remove('hidden')
            if (initialEl) initialEl.classList.add('hidden')
        } else {
            if (avatarImg) { avatarImg.src = ''; avatarImg.classList.add('hidden') }
            if (initialEl) {
                initialEl.textContent = (user.displayName || user.email || '?')[0].toUpperCase()
                initialEl.classList.remove('hidden')
            }
        }
    }

    function updateTierUI(tier: string) {
        const displayTier = tier.charAt(0).toUpperCase() + tier.slice(1).toLowerCase()
        if (tierEl) tierEl.textContent = displayTier
        if (tierIconEl) {
            tierIconEl.innerHTML = TIER_ICONS_SVG[displayTier] || TIER_ICONS_SVG['Free']
            const svg = tierIconEl.querySelector('svg')
            if (svg) svg.setAttribute('class', 'w-full h-full')
        }
        if (badgeContainer) {
            badgeContainer.className = `flex items-center gap-2 px-4 py-1.5 rounded-full backdrop-blur-md transition-all border ${getTierBorderColor(displayTier)} ${getTierBgColor(displayTier)}`
        }
    }

    document.querySelectorAll('.upgrade-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const tier = (e.currentTarget as HTMLElement).dataset.tier!
            if (!auth.currentUser) return alert('Please login to upgrade.')

            // Temporary "Coming Soon" Message
            alert(`🚧 Payment System Under Development 🚧\n\nWe are currently integrating a secure payment gateway for the ${tier} Plan.\n\nPlease check back soon!`)

            // OLD LOGIC (Disabled)
            /*
            if (confirm(`Upgrade to ${tier} Plan?`)) {
                await updateDoc(doc(db, 'users', auth.currentUser.uid), { tier: tier.toLowerCase() })
                window.location.reload()
            }
            */
        })
    })
}

function getTierBorderColor(tier: string) {
    if (tier === 'Essential') return 'border-blue-500/50'
    if (tier === 'Pro') return 'border-yellow-500/50'
    if (tier === 'Plus') return 'border-purple-500/50'
    return 'border-green-500/50'
}

function getTierBgColor(tier: string) {
    if (tier === 'Essential') return 'bg-blue-500/10'
    if (tier === 'Pro') return 'bg-yellow-500/10'
    if (tier === 'Plus') return 'bg-purple-500/10'
    return 'bg-green-500/10'
}

function updateButtons(currentTier: string) {
    document.querySelectorAll('.upgrade-btn').forEach(btn => {
        const target = btn as HTMLButtonElement
        const btnTier = target.dataset.tier!.toLowerCase()
        const tiers = ['free', 'essential', 'pro', 'plus']
        const currentIdx = tiers.indexOf(currentTier.toLowerCase())
        const btnIdx = tiers.indexOf(btnTier)

        if (currentIdx >= btnIdx) {
            target.textContent = 'Current Plan'
            target.disabled = true
            target.classList.add('opacity-50', 'cursor-not-allowed')
        } else {
            target.textContent = 'Purchase'
            target.disabled = false
            target.classList.remove('opacity-50', 'cursor-not-allowed')
        }
    })
}
