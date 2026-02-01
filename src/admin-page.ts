import { db } from './firebase'
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDoc } from 'firebase/firestore'

export function createAdminPage(): HTMLElement {
    const page = document.createElement('div')
    page.className = 'p-8 animate-fadeIn text-white h-full overflow-y-auto'
    page.innerHTML = `
      <div class="max-w-7xl mx-auto">
        <div class="flex justify-between items-center mb-8">
            <h1 class="text-4xl font-bold gradient-text">Admin Dashboard</h1>
            
            <div class="flex gap-4 bg-nexus-gray-light/30 p-2 rounded-2xl border border-white/5 backdrop-blur-sm">
                <button class="admin-tab active hover:scale-105 transition-transform" data-tab="games">Manage Games</button>
                <button class="admin-tab hover:scale-105 transition-transform" data-tab="publish">Publish New</button>
                <button class="admin-tab hover:scale-105 transition-transform" data-tab="users">User Manager</button>
                <button class="admin-tab hover:scale-105 transition-transform" data-tab="codes">Redeem Codes</button>
            </div>
        </div>
        
        <!-- Stats Row -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="glass p-6 rounded-xl">
                <h3 class="text-gray-400 mb-2">Total Games</h3>
                <p class="text-3xl font-bold text-white" id="stat-total-games">...</p>
            </div>
            <div class="glass p-6 rounded-xl">
                <h3 class="text-gray-400 mb-2">Total Users</h3>
                <p class="text-3xl font-bold text-nexus-blue" id="stat-total-users">...</p>
            </div>
            <div class="glass p-6 rounded-xl">
                <h3 class="text-gray-400 mb-2">System Status</h3>
                <p class="text-green-400 font-bold">Operational</p>
            </div>
        </div>

        <!-- Tab: Manage Games -->
                <div id="tab-games" class="admin-content active">
                    <div class="overflow-x-auto rounded-xl border border-white/5 bg-nexus-gray-light/10">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-white/10 bg-black/20 text-xs uppercase tracking-widest text-gray-400">
                                    <th class="p-4">Game</th>
                                    <th class="p-4">Tier</th>
                                    <th class="p-4">Status</th>
                                    <th class="p-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="games-table-body" class="text-sm">
                                <!-- Games injected here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Tab: Publish -->
                <div id="tab-publish" class="admin-content hidden">
                    <form id="publish-form" class="max-w-xl bg-nexus-gray-light/10 p-8 rounded-2xl border border-white/5 shadow-2xl">
                        <div class="space-y-6">
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Game Title</label>
                                <input type="text" id="game-title" required class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-nexus-blue transition-colors outline-none shadow-inner" placeholder="e.g. Cyberpunk 2077">
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Required Tier</label>
                                    <select id="game-tier" class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-nexus-blue transition-colors outline-none shadow-inner">
                                        <option value="free">Free</option>
                                        <option value="essential">Essential</option>
                                        <option value="plus">Plus</option>
                                        <option value="pro">Pro</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Game Size</label>
                                    <input type="text" id="game-size" required class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-nexus-blue transition-colors outline-none shadow-inner" placeholder="e.g. 50 GB">
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Description</label>
                                <textarea id="game-desc" required class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-nexus-blue transition-colors outline-none h-32 shadow-inner" placeholder="Write a brief overview..."></textarea>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Download URL</label>
                                <input type="url" id="game-url" required class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-nexus-blue transition-colors outline-none shadow-inner" placeholder="https://...">
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Cover Image URL</label>
                                <input type="url" id="game-image" required class="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-nexus-blue transition-colors outline-none shadow-inner" placeholder="https://...">
                            </div>
                            <button type="submit" class="w-full btn-premium bg-nexus-blue text-white py-4 rounded-xl font-black text-lg shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:scale-[1.02] active:scale-95 transition-all">PUBLISH GAME</button>
                        </div>
                    </form>
                </div>

                <!-- Tab: Users -->
                <div id="tab-users" class="admin-content hidden">
                    <div class="overflow-x-auto rounded-xl border border-white/5 bg-nexus-gray-light/10">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-white/10 bg-black/20 text-xs uppercase tracking-widest text-gray-400">
                                    <th class="p-4">User</th>
                                    <th class="p-4">Status</th>
                                    <th class="p-4">Tier</th>
                                    <th class="p-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="users-table-body" class="text-sm">
                                <!-- Users injected here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Tab: Redeem Codes -->
                <div id="tab-codes" class="admin-content hidden">
                    <div class="flex justify-between items-center mb-6">
                        <h2 class="text-xl font-bold text-white uppercase tracking-tight">Active Codes</h2>
                        <button id="btn-new-code" class="btn-nexus bg-nexus-blue text-white px-6 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:scale-105 transition-transform shadow-lg shadow-nexus-blue/20">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                            NEW CODE
                        </button>
                    </div>
                    <div class="overflow-x-auto rounded-xl border border-white/5 bg-nexus-gray-light/10">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-white/10 bg-black/20 text-xs uppercase tracking-widest text-gray-400">
                                    <th class="p-4">Code</th>
                                    <th class="p-4">Gift</th>
                                    <th class="p-4">Duration</th>
                                    <th class="p-4">Uses</th>
                                    <th class="p-4 text-right"></th>
                                </tr>
                            </thead>
                            <tbody id="codes-table-body" class="text-sm font-mono text-gray-300">
                                <!-- Codes injected here -->
                            </tbody>
                        </table>
                    </div>
                </div>

        <!-- BAN USER MODAL -->
        <div id="ban-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn">
            <div class="glass p-8 rounded-xl w-full max-w-md space-y-6 border border-red-500/30 shadow-[0_0_50px_rgba(220,38,38,0.2)]">
                <h3 class="text-2xl font-bold text-white flex items-center gap-2">
                    <svg class="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                    Ban User
                </h3>
                <p class="text-gray-300">Please specify the duration and reason for this ban.</p>
                
                <div class="space-y-4">
                    <div class="space-y-2">
                        <label class="text-sm text-gray-400">Ban Duration</label>
                        <input type="text" id="ban-duration-input" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 focus:border-red-500 transition-colors text-white" placeholder="e.g. 24 Hours, Permanent..." value="Permanent">
                    </div>
                    <div class="space-y-2">
                        <label class="text-sm text-gray-400">Ban Reason</label>
                        <textarea id="ban-reason-input" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 focus:border-red-500 transition-colors text-white" rows="3" placeholder="Reason for the ban..."></textarea>
                    </div>
                </div>

                <input type="hidden" id="ban-target-id">

                <div class="flex gap-3 justify-end pt-2">
                    <button id="cancel-ban-btn" class="px-4 py-2 rounded-lg hover:bg-white/10 text-gray-300 transition-colors">Cancel</button>
                    <button id="confirm-ban-btn" class="px-6 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold shadow-lg shadow-red-600/20 transition-all">Confirm Ban</button>
                </div>
            </div>
        </div>

        <!-- UPDATE GAME MODAL -->
        <div id="update-game-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn">
            <div class="glass p-8 rounded-xl w-full max-w-md space-y-6 border border-blue-500/30 shadow-[0_0_50px_rgba(59,130,246,0.2)]">
                <h3 class="text-2xl font-bold text-white flex items-center gap-2">
                    <svg class="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                    Update Game
                </h3>
                <p class="text-gray-300">Publish a new version for this game.</p>
                
                <div class="space-y-4">
                    <div class="space-y-2">
                        <label class="text-sm text-gray-400">Game Title</label>
                        <input type="text" id="update-game-title" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 text-white" readonly>
                    </div>
                    <div class="space-y-2">
                        <label class="text-sm text-gray-400">New Version</label>
                        <input type="text" id="update-version-input" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 focus:border-blue-500 transition-colors text-white" placeholder="e.g. 1.1, 2.0, v3.5">
                    </div>
                    <div class="space-y-2">
                        <label class="text-sm text-gray-400">New Download URL</label>
                        <input type="text" id="update-download-url-input" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 focus:border-blue-500 transition-colors text-white" placeholder="https://...">
                    </div>
                    <div class="space-y-2">
                        <label class="text-sm text-gray-400">Update Notes (Optional)</label>
                        <textarea id="update-notes-input" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 focus:border-blue-500 transition-colors text-white" rows="3" placeholder="What's new in this version..."></textarea>
                    </div>
                </div>

                <input type="hidden" id="update-target-game-id">

                <div class="flex gap-3 justify-end pt-2">
                    <button id="cancel-update-btn" class="px-4 py-2 rounded-lg hover:bg-white/10 text-gray-300 transition-colors">Cancel</button>
                    <button id="confirm-update-btn" class="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/20 transition-all">Publish Update</button>
                </div>
            </div>
        </div>

      </div>
    `
    return page
}

export function initializeAdminPage() {
    // --- Tabs Logic ---
    const adminTabs = document.querySelectorAll('.admin-tab')
    const adminContents = document.querySelectorAll('.admin-content')

    adminTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            adminTabs.forEach(t => t.classList.remove('active'))
            tab.classList.add('active')

            adminContents.forEach(content => content.classList.add('hidden'))
            const targetTab = tab.getAttribute('data-tab')
            document.getElementById(`tab-${targetTab}`)?.classList.remove('hidden')
        })
    })

    // --- Publish Logic ---
    const form = document.getElementById('publish-form') as HTMLFormElement
    const gameImageInput = document.getElementById('game-image') as HTMLInputElement
    const spinner = document.getElementById('publish-spinner') as HTMLElement // Assuming this spinner still exists or will be added

    form?.addEventListener('submit', async (e) => {
        e.preventDefault()
        const coverImageUrl = gameImageInput.value
        if (!coverImageUrl) return alert('Please enter a cover image URL')

        const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement
        submitBtn.disabled = true; spinner?.classList.remove('hidden')

        const title = (document.getElementById('game-title') as HTMLInputElement).value
        const tier = (document.getElementById('game-tier') as HTMLSelectElement).value
        const desc = (document.getElementById('game-desc') as HTMLTextAreaElement).value
        const downloadUrl = (document.getElementById('game-url') as HTMLInputElement).value
        const gameSize = (document.getElementById('game-size') as HTMLInputElement).value

        try {
            await addDoc(collection(db, 'games'), {
                title, tier, description: desc, downloadUrl, coverImageUrl, gameSize,
                createdAt: serverTimestamp(), downloads: 0, hidden: false
            })
            alert('Game Published! 🚀'); form.reset(); document.getElementById('tab-games')?.classList.remove('hidden'); document.getElementById('tab-publish')?.classList.add('hidden')
        } catch (error) { console.error(error); alert('Error') }
        finally { submitBtn.disabled = false; spinner?.classList.add('hidden') }
    })

    // --- Manage Games Logic ---
    const gamesTableBody = document.getElementById('games-table-body')
    const statTotalGames = document.getElementById('stat-total-games')

    if (gamesTableBody) {
        const q = query(collection(db, 'games'), orderBy('createdAt', 'desc'))
        onSnapshot(q, (snapshot) => {
            if (!document.getElementById('games-table-body')) return // Cleanup check

            // Update Stats
            if (statTotalGames) statTotalGames.textContent = snapshot.size.toString()
            document.getElementById('manage-loading')?.classList.add('hidden') // This element might be removed, keep for now

            gamesTableBody.innerHTML = snapshot.docs.map(doc => {
                const game = doc.data()
                return `
                <tr class="border-b border-white/5 hover:bg-white/5 transition-colors group">
                    <td class="p-4 flex items-center gap-3">
                        <img src="${game.coverImageUrl}" class="w-10 h-10 rounded object-cover">
                        <div>
                            <div class="font-bold text-white">${game.title}</div>
                            <div class="text-xs text-gray-500 truncate w-32">${doc.id}</div>
                        </div>
                    </td>
                    <td class="p-4">
                        <select class="bg-nexus-gray border border-gray-700 rounded px-2 py-1 text-xs text-gray-300 focus:text-white update-tier-select" data-id="${doc.id}">
                            <option value="free" ${game.tier === 'free' ? 'selected' : ''}>Free</option>
                            <option value="essential" ${game.tier === 'essential' ? 'selected' : ''}>Essential</option>
                            <option value="pro" ${game.tier === 'pro' ? 'selected' : ''}>Pro</option>
                            <option value="plus" ${game.tier === 'plus' ? 'selected' : ''}>Plus</option>
                        </select>
                    </td>
                    <td class="p-4">
                        <span class="px-2 py-1 rounded text-xs font-bold ${game.hidden ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}">
                            ${game.hidden ? 'Hidden' : 'Live'}
                        </span>
                    </td>
                    <td class="p-4 text-right">
                        <div class="flex items-center justify-end gap-2">
                             <button class="text-blue-400 hover:text-blue-300 update-game-btn" data-id="${doc.id}" title="Update Game">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                             </button>
                             <button class="text-gray-400 hover:text-white toggle-vis-btn" data-id="${doc.id}" data-hidden="${game.hidden}" title="Toggle Visibility">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${game.hidden ? 'M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21' : 'M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'}"/></svg>
                            </button>
                            <button onclick="window.adminDeleteGame('${doc.id}')" class="text-red-500 hover:text-red-400 delete-btn" data-id="${doc.id}" title="Delete Permanently">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            </button>
                        </div>
                    </td>
                </tr>
                `
            }).join('')
            attachGameListeners(gamesTableBody)
        })
    }

    // --- User Manager Logic ---
    const usersTableBody = document.getElementById('users-table-body')
    const statTotalUsers = document.getElementById('stat-total-users')

    if (usersTableBody) {
        // Modal Logic (kept for now, but ban/unban moved to global functions)
        const banModal = document.getElementById('ban-modal')
        const banDurationInput = document.getElementById('ban-duration-input') as HTMLInputElement
        const banReasonInput = document.getElementById('ban-reason-input') as HTMLTextAreaElement
        const banTargetId = document.getElementById('ban-target-id') as HTMLInputElement
        const cancelBanBtn = document.getElementById('cancel-ban-btn')
        const confirmBanBtn = document.getElementById('confirm-ban-btn')

        // Helper to Close Modal
        const closeBanModal = () => {
            banModal?.classList.add('hidden')
            if (banDurationInput) banDurationInput.value = 'Permanent'
            if (banReasonInput) banReasonInput.value = ''
        }

        // Event Listeners for Modal
        if (cancelBanBtn) cancelBanBtn.onclick = closeBanModal

        if (confirmBanBtn) confirmBanBtn.onclick = async () => {
            const id = banTargetId.value
            const duration = banDurationInput.value || 'Permanent'
            const reason = banReasonInput.value || 'No Reason Provided'

            if (!id) return

            confirmBanBtn.innerText = 'Banning...'

            try {
                await updateDoc(doc(db, 'users', id), {
                    banned: true,
                    bannedAt: serverTimestamp(),
                    banDuration: duration,
                    banReason: reason
                })
                closeBanModal()
            } catch (e) {
                console.error(e)
                alert("Failed to ban user")
            } finally {
                confirmBanBtn.innerText = 'Confirm Ban'
            }
        }

        // Fetch users
        onSnapshot(collection(db, 'users'), (snapshot) => {
            if (!document.getElementById('users-table-body')) return

            if (statTotalUsers) statTotalUsers.textContent = snapshot.size.toString()
            document.getElementById('users-loading')?.classList.add('hidden')

            usersTableBody.innerHTML = snapshot.docs.map(doc => {
                const user = doc.data()
                const initial = (user.displayName || user.email || '?')[0].toUpperCase()
                return `
                 <tr class="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td class="p-4 flex items-center gap-3">
                        ${user.avatarBase64
                        ? `<img src="${user.avatarBase64}" class="w-10 h-10 rounded-full object-cover">`
                        : `<div class="w-10 h-10 rounded-full bg-nexus-gray-light flex items-center justify-center text-white font-bold">${initial}</div>`
                    }
                        <div>
                            <div class="font-bold text-white">${user.displayName || 'Unknown'}</div>
                            <div class="text-xs text-gray-500">${user.email}</div>
                        </div>
                    </td>
                    <td class="p-4">
                         <span class="px-2 py-1 rounded text-xs font-bold ${user.banned ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}">
                            ${user.banned ? 'BANNED' : 'Active'}
                        </span>
                    </td>
                    <td class="p-4">
                        <select class="bg-nexus-gray border border-gray-700 rounded px-2 py-1 text-xs text-gray-300 focus:text-white update-user-tier" data-id="${doc.id}">
                             <option value="free" ${user.tier === 'free' || !user.tier ? 'selected' : ''}>Free</option>
                             <option value="essential" ${user.tier === 'essential' ? 'selected' : ''}>Essential</option>
                             <option value="pro" ${user.tier === 'pro' ? 'selected' : ''}>Pro</option>
                             <option value="plus" ${user.tier === 'plus' ? 'selected' : ''}>Plus</option>
                        </select>
                    </td>
                    <td class="p-4 text-right">
                        <button class="action-ban-btn px-3 py-1 rounded text-xs font-bold transition-colors ${user.banned ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-red-600 hover:bg-red-500 text-white'}" 
                                data-id="${doc.id}" 
                                data-banned="${user.banned || false}">
                            ${user.banned ? 'Unban User' : 'Ban User'}
                        </button>
                    </td>
                 </tr>
                 `
            }).join('')

            attachUserListeners(usersTableBody)
        })
    }

    // --- Redeem Codes Logic ---
    const codesTableBody = document.getElementById('codes-table-body')

    // Listen for codes
    if (codesTableBody) {
        onSnapshot(collection(db, 'codes'), (snapshot) => {
            if (!document.getElementById('codes-table-body')) return

            codesTableBody.innerHTML = snapshot.docs.map(doc => {
                const data = doc.data()
                const usedCount = (data.usedBy || []).length
                return `
                    <tr class="border-b border-white/5 hover:bg-white/5 transition-colors group">
                        <td class="p-4 text-white font-bold tracking-wider">${data.code}</td>
                        <td class="p-4 uppercase text-xs">
                            <span class="bg-nexus-blue/20 text-nexus-blue px-2 py-0.5 rounded border border-nexus-blue/30">${data.tier}</span>
                        </td>
                        <td class="p-4 text-gray-400 text-xs">${data.durationDays} Days</td>
                        <td class="p-4">
                            <span class="${usedCount >= data.maxUsers ? 'text-red-500' : 'text-green-500 font-bold'}">${usedCount}/${data.maxUsers}</span>
                        </td>
                        <td class="p-4 text-right">
                            <button onclick="window.adminDeleteCode('${doc.id}')" class="text-gray-500 hover:text-red-500 transition-colors p-2 cursor-pointer">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            </button>
                        </td>
                    </tr>
                `
            }).join('')
        })
    }

    // New Code Logic
    const btnNewCodeEl = document.getElementById('btn-new-code')
    if (btnNewCodeEl) {
        btnNewCodeEl.addEventListener('click', () => {
            showNewCodeModal()
        })
    }

    // Setup global functions
    (window as any).adminDeleteGame = (id: string) => {
        if (confirm("Delete game?")) deleteDoc(doc(db, 'games', id))
    };
    (window as any).adminDeleteCode = (id: string) => {
        if (confirm("Delete code?")) deleteDoc(doc(db, 'codes', id))
    }

    // Update Game Modal Logic
    const updateGameModal = document.getElementById('update-game-modal')
    const cancelUpdateBtn = document.getElementById('cancel-update-btn')
    const confirmUpdateBtn = document.getElementById('confirm-update-btn')

    cancelUpdateBtn?.addEventListener('click', () => {
        updateGameModal?.classList.add('hidden')
            // Clear inputs
            ; (document.getElementById('update-version-input') as HTMLInputElement).value = ''
            ; (document.getElementById('update-download-url-input') as HTMLInputElement).value = ''
            ; (document.getElementById('update-notes-input') as HTMLTextAreaElement).value = ''
    })

    confirmUpdateBtn?.addEventListener('click', async () => {
        const gameId = (document.getElementById('update-target-game-id') as HTMLInputElement).value
        const version = (document.getElementById('update-version-input') as HTMLInputElement).value.trim()
        const downloadUrl = (document.getElementById('update-download-url-input') as HTMLInputElement).value.trim()
        const notes = (document.getElementById('update-notes-input') as HTMLTextAreaElement).value.trim()

        if (!version || !downloadUrl) {
            return alert('Please fill in version and download URL')
        }

        try {
            await updateDoc(doc(db, 'games', gameId), {
                hasUpdate: true,
                updateVersion: version,
                updateDownloadUrl: downloadUrl,
                updateNotes: notes || '',
                updateDate: serverTimestamp()
            })

            alert(`Update published successfully! Version: ${version}`)
            updateGameModal?.classList.add('hidden')

                // Clear inputs
                ; (document.getElementById('update-version-input') as HTMLInputElement).value = ''
                ; (document.getElementById('update-download-url-input') as HTMLInputElement).value = ''
                ; (document.getElementById('update-notes-input') as HTMLTextAreaElement).value = ''
        } catch (err) {
            console.error('Failed to publish update:', err)
            alert('Failed to publish update. Please try again.')
        }
    })
}

function generateRedeemCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 20; i++) {
        if (i > 0 && i % 4 === 0) code += '-'
        code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
}

function showNewCodeModal() {
    const modal = document.createElement('div')
    modal.className = 'fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn'
    modal.innerHTML = `
        <div class="bg-nexus-gray border border-white/10 p-8 rounded-3xl w-full max-w-md shadow-2xl relative">
            <button id="close-code-modal" class="absolute top-4 right-4 text-gray-500 hover:text-white cursor-pointer">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
            <h2 class="text-2xl font-black text-white mb-6 uppercase tracking-tight">Generate New Code</h2>
            
            <div class="space-y-4">
                <div>
                    <label class="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">Redeem Code</label>
                    <div class="flex gap-2">
                        <input type="text" id="new-code-val" class="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white font-mono uppercase focus:border-nexus-blue outline-none" placeholder="XXXX-XXXX...">
                        <button id="btn-gen-code-inner" class="bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer">GENERATE</button>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">Gift Tier</label>
                        <select id="code-tier" class="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white outline-none">
                            <option value="essential">Essential</option>
                            <option value="plus">Plus</option>
                            <option value="pro">Pro</option>
                        </select>
                    </div>
                    <div>
                        <label class="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">Duration (Days)</label>
                        <input type="number" id="code-days" value="30" class="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white outline-none">
                    </div>
                </div>
                
                <div>
                    <label class="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">Max Uses</label>
                    <input type="number" id="code-uses" value="1" class="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white outline-none">
                </div>

                <button id="btn-create-code-confirm" class="w-full bg-nexus-blue text-white py-3 rounded-xl font-black mt-4 hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-nexus-blue/30">CREATE REDEEM CODE</button>
            </div>
        </div>
    `
    document.body.appendChild(modal)

    const input = modal.querySelector('#new-code-val') as HTMLInputElement
    const btnGen = modal.querySelector('#btn-gen-code-inner')
    const btnClose = modal.querySelector('#close-code-modal')
    const btnCreate = modal.querySelector('#btn-create-code-confirm')

    btnGen?.addEventListener('click', () => {
        input.value = generateRedeemCode()
    })

    btnClose?.addEventListener('click', () => modal.remove())

    btnCreate?.addEventListener('click', async () => {
        const codeValue = input.value.trim().toUpperCase()
        const tier = (modal.querySelector('#code-tier') as HTMLSelectElement).value
        const days = parseInt((modal.querySelector('#code-days') as HTMLInputElement).value)
        const uses = parseInt((modal.querySelector('#code-uses') as HTMLInputElement).value)

        if (!codeValue) return alert("Please enter or generate a code")

        try {
            await setDoc(doc(db, 'codes', codeValue), {
                code: codeValue,
                tier,
                durationDays: days,
                maxUsers: uses,
                usedBy: [],
                createdAt: serverTimestamp()
            })
            modal.remove()
        } catch (err) {
            console.error("Failed to create code", err)
            alert("Error creating code")
        }
    })
}

function attachGameListeners(container: HTMLElement) {
    // Update Game
    container.querySelectorAll('.update-game-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const target = e.currentTarget as HTMLElement
            const gameId = target.dataset.id!

            // Fetch game data
            const gameDoc = await getDoc(doc(db, 'games', gameId))
            if (!gameDoc.exists()) return alert("Game not found")

            const gameData = gameDoc.data()

            // Open modal and populate fields
            const modal = document.getElementById('update-game-modal')
            const titleInput = document.getElementById('update-game-title') as HTMLInputElement
            const gameIdInput = document.getElementById('update-target-game-id') as HTMLInputElement

            if (modal && titleInput && gameIdInput) {
                titleInput.value = gameData.title || ''
                gameIdInput.value = gameId
                modal.classList.remove('hidden')
            }
        })
    })

    // Toggle Visibility
    container.querySelectorAll('.toggle-vis-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const target = e.currentTarget as HTMLElement
            const id = target.dataset.id!
            const isHidden = target.dataset.hidden === 'true'
            try { await updateDoc(doc(db, 'games', id), { hidden: !isHidden }) } catch (e) { alert("Failed.") }
        })
    })
    // Update Tier
    container.querySelectorAll('.update-tier-select').forEach(select => {
        select.addEventListener('change', async (e) => {
            const target = e.currentTarget as HTMLSelectElement
            const id = target.dataset.id!
            try { await updateDoc(doc(db, 'games', id), { tier: target.value }) } catch (e) { alert("Failed.") }
        })
    })
}

function attachUserListeners(container: HTMLElement) {
    // Update User Tier
    container.querySelectorAll('.update-user-tier').forEach(select => {
        select.addEventListener('change', async (e) => {
            const target = e.currentTarget as HTMLSelectElement
            const id = target.dataset.id!
            try { await updateDoc(doc(db, 'users', id), { tier: target.value }) } catch (e) { alert("Failed to update user tier.") }
        })
    })

    // Ban/Unban
    container.querySelectorAll('.action-ban-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault()
            const target = e.currentTarget as HTMLElement
            const id = target.dataset.id!
            const isBanned = target.dataset.banned === 'true'

            if (isBanned) {
                // Unban Logic
                if (window.confirm(`Are you sure you want to Unban this user?`)) {
                    try {
                        await updateDoc(doc(db, 'users', id), {
                            banned: false,
                            bannedAt: null,
                            banDuration: null,
                            banReason: null
                        })
                    } catch (e) { console.error(e); alert(`Failed to Unban user.`) }
                }
            } else {
                // Ban Logic - Open Modal
                const modal = document.getElementById('ban-modal')
                const targetInput = document.getElementById('ban-target-id') as HTMLInputElement

                if (modal && targetInput) {
                    targetInput.value = id
                    modal.classList.remove('hidden')
                }
            }
        })
    })
}

