import { db, auth } from './firebase'
import { collection, query, orderBy, onSnapshot, doc, setDoc, deleteDoc, getDocs, getDoc } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import lottie from 'lottie-web'
import { downloadManager } from './download-manager'
import { t } from './translations'

// SVG Icons Map
const TIER_ICONS: Record<string, string> = {
  'Free': `<span class="inline-flex items-center px-2 py-1 rounded bg-green-500/20 text-green-400 border border-green-500/30 text-xs font-bold gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"/></svg> FREE</span>`,
  'Essential': `<span class="inline-flex items-center px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs font-bold gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/></svg> ESSENTIAL</span>`,
  'Pro': `<span class="inline-flex items-center px-2 py-1 rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-xs font-bold gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> PRO</span>`,
  'Plus': `<span class="inline-flex items-center px-2 py-1 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30 text-xs font-bold gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z"/></svg> PLUS</span>`
}

// LIBRARY PAGE
export function createLibraryPage(): HTMLElement {
  const page = document.createElement('div')
  page.className = 'p-8 animate-fadeIn'
  page.innerHTML = `
    <div class="max-w-7xl mx-auto">
      <h1 class="text-4xl font-bold mb-8 gradient-text flex items-center gap-3">
        <svg class="w-10 h-10 text-pink-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        ${t('library')}
      </h1>
      
      <div id="library-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <!-- Loading State -->
        <div class="glass p-8 rounded-xl col-span-full text-center">
            <div class="w-10 h-10 border-4 border-nexus-purple border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p class="text-gray-400">Loading your collection...</p>
        </div>
      </div>
    </div>
  `
  return page
}

export function initializeLibraryPage() {
  const grid = document.getElementById('library-grid')
  if (!grid) return

  // Cleanup old listener if it exists
  if ((window as any).libUnsub) {
    (window as any).libUnsub()
  }

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      grid.innerHTML = `<div class="col-span-full text-center text-gray-400 p-10 glass rounded-xl">Please login to view your library.</div>`
      return
    }

    // Listen to User Library
    const unsub = onSnapshot(collection(db, 'users', user.uid, 'library'), async (snapshot) => {
      if (!document.getElementById('library-grid')) {
        unsub()
        return
      }
      (window as any).libUnsub = unsub

      if (snapshot.empty) {
        grid.innerHTML = `
            <div class="col-span-full flex flex-col items-center justify-center py-10 opacity-80 min-h-[400px]">
                <div id="lib-empty-anim" class="w-64 h-64 mb-4"></div>
                <h3 class="text-2xl font-bold text-gray-300">Your library is empty</h3>
                <p class="text-gray-500 mt-2">Go to the store and add some games!</p>
            </div>`

        setTimeout(() => {
          const container = document.getElementById('lib-empty-anim')
          if (container && !container.childElementCount) {
            lottie.loadAnimation({
              container,
              renderer: 'svg',
              loop: true,
              autoplay: true,
              path: './animations/no-data.json'
            })
          }
        }, 0)
        return
      }

      try {
        // Fetch details for all games in library
        const gameIds = snapshot.docs.map(d => d.id)
        const gamesRef = collection(db, 'games')

        const gamesSnap = await getDocs(gamesRef)
        const myGames = gamesSnap.docs
          .filter(doc => gameIds.includes(doc.id))
          .map(doc => ({ id: doc.id, ...doc.data() }))

        // Get User Tier
        let userTier = 'Free'
        if (auth.currentUser) {
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid))
          userTier = userDoc.data()?.tier || 'Free'
        }

        const getTierValue = (tier: string) => {
          switch (tier.toLowerCase()) {
            case 'plus': return 3
            case 'pro': return 2
            case 'essential': return 1
            default: return 0
          }
        }

        if (myGames.length === 0) {
          grid.innerHTML = '<p class="text-white text-center col-span-full">No games found in library.</p>'
          return
        }

        grid.innerHTML = myGames.map((game: any) => {
          const userTierVal = getTierValue(userTier)
          const gameTierVal = getTierValue(game.tier || 'Free')
          const hasAccess = userTierVal >= gameTierVal

          return `
                <div class="glass rounded-xl overflow-hidden hover:scale-[1.02] transition-transform group relative animate-fadeIn">
                    <div class="relative h-48">
                        <img src="${game.coverImageUrl || game.coverImageBase64}" class="w-full h-full object-cover">
                        
                        <!-- UPDATE Badge -->
                        ${game.hasUpdate ? `
                        <div class="absolute top-3 left-3 z-20 animate-pulse">
                            <div class="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-black px-3 py-1.5 rounded-lg shadow-lg shadow-blue-500/50 border border-white/20 flex items-center gap-1.5 backdrop-blur-sm">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                                UPDATE
                            </div>
                        </div>
                        ` : ''}
                        
                        <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                            ${!hasAccess && game.hasUpdate ? `
                                <button class="bg-red-500/80 text-white px-4 py-2 rounded-lg font-bold cursor-not-allowed flex items-center gap-2 shake-anim" title="Requires ${game.tier} Subscription">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                                    NO ACCESS
                                </button>
                            ` : `
                                <button class="library-download-btn bg-white text-black px-4 py-2 rounded-lg font-bold hover:bg-gray-200 flex items-center gap-2" data-game='${JSON.stringify(game).replace(/'/g, "&#39;")}'>
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                                    ${game.hasUpdate ? `Update (${game.updateVersion})` : 'Download'}
                                </button>
                            `}
                        </div>
                    </div>
                    <div class="p-4">
                        <h3 class="font-bold text-lg text-white truncate flex justify-between items-center">
                            ${game.title}
                            ${TIER_ICONS[game.tier] || ''}
                        </h3>
                        <p class="text-gray-400 text-sm mt-1 line-clamp-2">${game.description}</p>
                    </div>
                </div>
            `
        }).join('')

        // Attach Listeners
        grid.querySelectorAll('.library-download-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault()
            const target = e.currentTarget as HTMLElement
            try {
              const gameData = JSON.parse(target.dataset.game!)
              const downloadUrl = gameData.hasUpdate ? gameData.updateDownloadUrl : gameData.downloadUrl
              const version = gameData.hasUpdate ? gameData.updateVersion : null

              downloadManager.initiateDownload({
                ...gameData,
                downloadUrl: downloadUrl,
                _isUpdate: gameData.hasUpdate,
                _updateVersion: version
              })
            } catch (err) {
              console.error('Library download error', err)
            }
          })
        })

      } catch (error) {
        console.error('Error loading library:', error)
        grid.innerHTML = '<p class="text-red-400 text-center col-span-full">Failed to load library.</p>'
      }
    })
  })
}

// STORE PAGE
export function createStorePage(): HTMLElement {
  const page = document.createElement('div')
  page.className = 'p-8 animate-fadeIn h-full flex flex-col'
  page.innerHTML = `
    <div class="max-w-7xl mx-auto w-full flex-grow flex flex-col">
      <!-- Header & Search -->
      <div class="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <h1 class="text-4xl font-bold gradient-text">${t('allGames')}</h1>
          
          <div class="relative w-full md:w-96 group">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg class="w-5 h-5 text-gray-500 group-focus-within:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            </div>
            <input type="text" id="store-search" 
                class="w-full bg-nexus-gray/50 border border-nexus-gray-light rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all" 
                placeholder="${t('search')}">
          </div>
      </div>

      <!-- Filters Row -->
      <div class="flex flex-wrap items-center gap-3 mb-8 bg-nexus-black/40 p-4 rounded-xl border border-white/5">
          <!-- Genre Filter -->
          <div class="flex flex-col gap-1 flex-1 min-w-[150px]">
              <label class="text-[10px] text-gray-500 uppercase font-black px-1">${t('filterByGenre')}</label>
              <select id="filter-genre" class="bg-nexus-gray border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-nexus-purple">
                  <option value="all">${t('allGenres')}</option>
                  <option value="Action">${t('action')}</option>
                  <option value="Adventure">${t('adventure')}</option>
                  <option value="RPG">${t('rpg')}</option>
                  <option value="Strategy">${t('strategy')}</option>
                  <option value="Simulation">${t('simulation')}</option>
                  <option value="Sports">${t('sports')}</option>
                  <option value="Racing">${t('racing')}</option>
              </select>
          </div>

          <!-- Rating Filter -->
          <div class="flex flex-col gap-1 flex-1 min-w-[150px]">
              <label class="text-[10px] text-gray-500 uppercase font-black px-1">${t('filterByRating')}</label>
              <select id="filter-rating" class="bg-nexus-gray border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-nexus-purple">
                  <option value="0">${t('allRatings')}</option>
                  <option value="4">4+ Stars</option>
                  <option value="3">3+ Stars</option>
                  <option value="2">2+ Stars</option>
              </select>
          </div>

          <!-- Size Filter -->
          <div class="flex flex-col gap-1 flex-1 min-w-[150px]">
              <label class="text-[10px] text-gray-500 uppercase font-black px-1">${t('filterBySize')}</label>
              <select id="filter-size" class="bg-nexus-gray border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-nexus-purple">
                  <option value="all">${t('allSizes')}</option>
                  <option value="small">${t('small')}</option>
                  <option value="medium">${t('medium')}</option>
                  <option value="large">${t('large')}</option>
              </select>
          </div>
      </div>
      
      <!-- Games Grid -->
      <div id="store-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-10">
        <div class="col-span-full text-center py-20">
            <div class="w-12 h-12 border-4 border-nexus-blue border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      </div>
    </div>
  `
  return page
}

export function initializeStorePage() {
  const grid = document.getElementById('store-grid')
  const searchInput = document.getElementById('store-search') as HTMLInputElement
  const genreFilter = document.getElementById('filter-genre') as HTMLSelectElement
  const ratingFilter = document.getElementById('filter-rating') as HTMLSelectElement
  const sizeFilter = document.getElementById('filter-size') as HTMLSelectElement

  if (!grid || !searchInput) return

  // Helper: Render Stars
  const renderStars = (rating: number = 4.5) => {
    let stars = ''
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(rating)) {
        stars += `<svg class="w-3 h-3 text-yellow-400 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.363-1.118l-2.8-2.034c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`
      } else {
        stars += `<svg class="w-3 h-3 text-gray-600 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.363-1.118l-2.8-2.034c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`
      }
    }
    return `<div class="flex items-center gap-0.5">${stars}</div>`
  }

  // State
  let allGames: any[] = []
  let librarySet = new Set<string>()
  let userTier = 'Free'

  // Helper: Get Tier Value
  const getTierValue = (tier: string) => {
    switch (tier.toLowerCase()) {
      case 'plus': return 3
      case 'pro': return 2
      case 'essential': return 1
      default: return 0 // Free
    }
  }

  // Helper: Attach Listeners
  const attachLikeListeners = () => {
    grid.querySelectorAll('.like-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault()
        const target = e.currentTarget as HTMLElement
        const gameId = target.dataset.id!
        if (!auth.currentUser) return alert('Login required')
        const uid = auth.currentUser.uid
        const docRef = doc(db, 'users', uid, 'library', gameId)

        const isLiked = target.classList.contains('text-red-500')

        if (isLiked) {
          target.classList.remove('text-red-500', 'bg-red-500/10', 'border-red-500')
          target.classList.add('text-gray-300')
          target.querySelector('svg')?.classList.replace('fill-current', 'fill-none')
          librarySet.delete(gameId)
          await deleteDoc(docRef)
        } else {
          target.classList.add('text-red-500', 'bg-red-500/10', 'border-red-500')
          target.classList.remove('text-gray-300')
          target.querySelector('svg')?.classList.replace('fill-none', 'fill-current')
          librarySet.add(gameId)
          await setDoc(docRef, { addedAt: new Date().toISOString() })
        }
      })
    })
  }

  // Helper: Render Games
  const renderGames = () => {
    const term = searchInput.value.toLowerCase()
    const genre = genreFilter?.value || 'all'
    const minRating = parseInt(ratingFilter?.value) || 0
    const sizeCat = sizeFilter?.value || 'all'

    const gamesToRender = allGames.filter(g => {
      // Search
      if (!g.title.toLowerCase().includes(term)) return false

      // Genre
      if (genre !== 'all' && g.genre !== genre) return false

      // Rating
      const gameRating = g.rating || 4.5
      if (gameRating < minRating) return false

      // Size
      if (sizeCat !== 'all') {
        const sizeStr = (g.size || '0 GB').toUpperCase()
        const sizeVal = parseFloat(sizeStr.replace(' GB', '').replace(' MB', '')) || 0
        const isGB = sizeStr.includes('GB')
        const totalGB = isGB ? sizeVal : sizeVal / 1024

        if (sizeCat === 'small' && totalGB > 5) return false
        if (sizeCat === 'medium' && (totalGB < 5 || totalGB > 20)) return false
        if (sizeCat === 'large' && totalGB < 20) return false
      }

      return true
    })

    const isBanned = document.body.classList.contains('is-banned-mode')

    if (gamesToRender.length === 0) {
      grid.innerHTML = `
                <div class="col-span-full flex flex-col items-center justify-center py-10 opacity-80 min-h-[400px]">
                  <div id="store-empty-anim" class="w-64 h-64 mb-4"></div>
                    <h3 class="text-2xl font-bold text-gray-300">No matching games found</h3>
                      <p class="text-gray-500 mt-2">Try searching for something else.</p>
                        </div>`

      setTimeout(() => {
        const container = document.getElementById('store-empty-anim')
        if (container && !container.childElementCount) {
          lottie.loadAnimation({
            container,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            path: './animations/no-data.json'
          })
        }
      }, 0)
      return
    }

    grid.innerHTML = gamesToRender.map(game => {
      if (game.hidden) return ''
      const isLiked = librarySet.has(game.id)

      // Access Control Logic
      const userTierVal = getTierValue(userTier)
      const gameTierVal = getTierValue(game.tier)
      // If banned, everything is locked
      const isLocked = isBanned || (userTierVal < gameTierVal)

      // Unique ID for animation to prevent duplicates on re-render
      const animId = `lock-anim-${game.id}-${Math.random().toString(36).substr(2, 9)}`
      // Store ID in dataset for retrieval in loop
      game._animId = animId

      return `
          <div class="group relative h-[380px] rounded-xl overflow-hidden shadow-2xl hover:shadow-purple-500/30 transition-all duration-300 hover:-translate-y-2 bg-gray-900 border border-white/10 ${isLocked ? 'locked-card' : ''}">
              
              <!-- Full Stretched Image -->
              <img src="${game.coverImageUrl || game.coverImageBase64}" 
                   class="absolute inset-0 w-full h-full object-fill transition-transform duration-700 group-hover:scale-105 ${isLocked ? 'blur-md opacity-50' : ''}"
                   loading="lazy"
                   alt="${game.title}">

              <!-- Gradient Overlay -->
              <div class="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent opacity-90"></div>

              <!-- Lock Overlay if Locked -->
              ${isLocked ? `
              <div class="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none p-6 text-center">
                   <div class="bg-black/80 text-white text-xs font-bold px-4 py-2 rounded-full backdrop-blur-md border border-red-500/30 shadow-xl mb-4 transform -translate-y-4">
                      ${isBanned ? 'ACCOUNT BANNED' : `${game.tier} Plan Required`}
                  </div>
                  <div id="${animId}" class="w-32 h-32 drop-shadow-2xl"></div>
              </div>
              ` : ''}

              <!-- Tier Badge -->
              <div class="absolute top-3 right-3 z-20">
                  ${TIER_ICONS[game.tier] || ''}
              </div>

              <!-- UPDATE Badge -->
              ${game.hasUpdate ? `
              <div class="absolute top-3 left-3 z-20 animate-pulse">
                  <div class="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-black px-3 py-1.5 rounded-lg shadow-lg shadow-blue-500/50 border border-white/20 flex items-center gap-1.5 backdrop-blur-sm">
                      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                      UPDATE
                  </div>
              </div>
              ` : ''}

              <!-- Content (Bottom) -->
              <div class="absolute bottom-0 left-0 right-0 p-5 z-30 flex flex-col justify-end h-full pointer-events-none">
                  <div class="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 flex flex-col justify-end h-full">
                      <h3 class="text-2xl font-black text-white mb-1 leading-tight drop-shadow-xl uppercase tracking-wide">${game.title}</h3>
                      <div class="mb-2">${renderStars(game.rating || 4.5)}</div>
                      <p class="text-gray-200 text-xs font-medium line-clamp-2 mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75 drop-shadow-md">${game.description}</p>
                      
                      <div class="flex items-center gap-3 pointer-events-auto pb-1">
                          
                          ${!isLocked ? `
                              <button class="flex-1 bg-white hover:bg-gray-200 text-black font-extrabold py-3 rounded-xl text-center transition-all flex items-center justify-center gap-2 text-sm shadow-xl shadow-black/20 hover:scale-[1.02] download-btn" data-game='${JSON.stringify({ id: game.id, title: game.title, coverImageUrl: game.coverImageUrl || game.coverImageBase64, downloadUrl: game.downloadUrl, size: game.size })}'>
                                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                                  DOWNLOAD
                              </button>
                          ` : `
                              <button class="flex-1 bg-red-600/20 text-red-200 font-bold py-3 rounded-xl text-center flex items-center justify-center gap-2 text-sm cursor-pointer hover:bg-red-600/30 border border-red-500/30 transition-all shadow-[0_0_15px_rgba(220,38,38,0.2)]" onclick="alert('${isBanned ? 'Your Account is Banned.' : 'Upgrade your plan to access this game.'}')">
                                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                                  ${isBanned ? 'ACCOUNT IS BANNED' : 'NO ACCESS'}
                              </button>
                          `}

                          
                          <button class="w-12 h-12 rounded-xl backdrop-blur-md bg-white/20 border border-white/30 flex items-center justify-center hover:bg-white/40 transition-all like-btn hover:scale-110 ${isLiked ? 'text-red-500 bg-red-500/20 border-red-500/40' : 'text-white'}" data-id="${game.id}">
                              <svg class="w-6 h-6 ${isLiked ? 'fill-current' : 'fill-none'}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
                          </button>
                      </div>
                  </div>
              </div>
          </div>
          `
    }).join('')

    // Initialize Animations for Locked Cards (Including Banned)
    gamesToRender.forEach(game => {
      const userTierVal = getTierValue(userTier)
      const gameTierVal = getTierValue(game.tier)
      if ((isBanned || userTierVal < gameTierVal) && game._animId) {
        setTimeout(() => {
          const container = document.getElementById(game._animId)
          if (container) {
            const animPath = isBanned ? './animations/Locked.json' : './animations/no-data.json'
            lottie.loadAnimation({
              container,
              renderer: 'svg',
              loop: true,
              autoplay: true,
              path: animPath
            })
          }
        }, 0)
      }
    })

    attachLikeListeners()

    // Attach Download Listeners
    grid.querySelectorAll('.download-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault()
        const target = e.currentTarget as HTMLElement
        try {
          const gameData = JSON.parse(target.dataset.game!)

          // Use update download URL if available
          const downloadUrl = gameData.hasUpdate ? gameData.updateDownloadUrl : gameData.downloadUrl
          const version = gameData.hasUpdate ? gameData.updateVersion : null

          downloadManager.initiateDownload({
            ...gameData,
            downloadUrl: downloadUrl,
            _isUpdate: gameData.hasUpdate,
            _updateVersion: version
          })
        } catch (err) {
          console.error('Download init error', err)
        }
      })
    })
  } // End renderGames

  // Auth Listener
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        // 1. Fetch Tier
        const userDoc = await getDoc(doc(db, 'users', user.uid))
        userTier = userDoc.data()?.tier || 'Free'

        // 2. Setup Library Listener (Real-time)
        onSnapshot(collection(db, 'users', user.uid, 'library'), (snap) => {
          librarySet = new Set(snap.docs.map(d => d.id))
          renderGames() // Re-render when library changes
        })
      } catch (e) {
        console.error("Error fetching user data:", e)
        renderGames() // Render anyway (defaults)
      }
    } else {
      userTier = 'Free'
      librarySet = new Set()
      renderGames()
    }
  })

  // Games Listener (Real-time)
  if ((window as any).storeUnsub) (window as any).storeUnsub();

  const q = query(collection(db, 'games'), orderBy('createdAt', 'desc'));
  const unsub = onSnapshot(q, (snapshot) => {
    if (!document.getElementById('store-grid')) {
      unsub();
      return;
    }
    allGames = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderGames();
  });
  (window as any).storeUnsub = unsub;

  // Filters Listeners
  const filters: (HTMLElement | null)[] = [genreFilter, ratingFilter, sizeFilter];
  filters.forEach(el => {
    el?.addEventListener('change', () => renderGames());
  });

  // Search Listener
  searchInput.addEventListener('input', () => {
    renderGames()
  })

  // Listen for Banned State Changes (from AuthManager)
  window.addEventListener('banned-state-changed', () => {
    renderGames()
  })
}

export function createCommunityPage(): HTMLElement {
  const page = document.createElement('div')
  page.className = 'p-8 animate-fadeIn'
  page.innerHTML = `
    <div class="max-w-4xl mx-auto py-12">
      <div class="text-center mb-12">
        <h1 class="text-4xl font-bold mb-4 gradient-text">Community</h1>
        <p class="text-gray-400 text-lg">
          Join our community and connect with other gamers!
        </p>
      </div>

      <!-- Discord Section -->
      <div class="glass rounded-xl p-12 text-center">
        <div class="mb-8">
          <svg class="w-32 h-32 mx-auto" viewBox="0 0 127.14 96.36" fill="#5865F2">
            <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/>
          </svg>
        </div>
        
        <h2 class="text-3xl font-bold mb-4 text-white">Join Our Discord Server</h2>
        <p class="text-gray-400 mb-8 text-lg">
          Connect with the AYATOM community, get support, and stay updated with the latest news!
        </p>
        
        <a 
          href="https://dsc.gg/ayatom" 
          id="discord-link"
          class="inline-flex items-center gap-3 px-8 py-4 rounded-lg font-bold text-white text-lg transition-all transform hover:scale-105 hover:shadow-2xl"
          style="background: linear-gradient(135deg, #5865F2, #7289DA);"
        >
          <svg class="w-8 h-8" viewBox="0 0 127.14 96.36" fill="currentColor">
            <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/>
          </svg>
          Join Discord Server
        </a>
      </div>
    </div>
  `
  return page
}

export function initializeCommunityPage() {
  setTimeout(() => {
    const discordLink = document.getElementById('discord-link')
    if (discordLink) {
      discordLink.addEventListener('click', (e) => {
        e.preventDefault();
        (window as any).electronAPI.openExternal('https://dsc.gg/ayatom')
      })
    }
  }, 0)
}

// --- UPDATE PAGE ---
export function createUpdatePage(updateData: any): HTMLElement {
  const page = document.createElement('div')
  page.className = 'p-8 animate-fadeIn h-full flex flex-col items-center justify-center'
  page.innerHTML = `
    <div class="max-w-2xl w-full glass p-10 rounded-3xl text-center border border-white/10 shadow-2xl relative overflow-hidden">
      <!-- Background Glow -->
      <div class="absolute -top-24 -left-24 w-64 h-64 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>

      <div id="update-anim" class="w-48 h-48 mx-auto mb-6"></div>
      
      <h1 class="text-4xl font-black mb-2 gradient-text uppercase tracking-tighter">New Update Available</h1>
      <p class="text-gray-400 mb-8 text-lg font-medium">Version <span class="text-white font-bold">${updateData.latest_version}</span> is ready for download.</p>

      <div class="bg-black/40 rounded-2xl p-6 mb-8 text-left border border-white/5 max-h-48 overflow-y-auto custom-scrollbar">
        <h4 class="text-xs font-black text-gray-500 uppercase mb-3 tracking-widest">Release Notes</h4>
        <div class="text-sm text-gray-300 leading-relaxed font-medium">
          ${updateData.release_notes ? updateData.release_notes.replace(/\n/g, '<br>') : 'No release notes provided.'}
        </div>
      </div>

      <div id="update-progress-container" class="hidden mb-8">
        <div class="flex justify-between items-center mb-2 px-1">
          <span id="update-status-text" class="text-xs font-black text-purple-400 uppercase tracking-widest">Downloading...</span>
          <span id="update-percent" class="text-xs font-black text-white">0%</span>
        </div>
        <div class="h-3 bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/10">
          <div id="update-progress-bar" class="h-full bg-gradient-to-r from-purple-600 to-blue-600 rounded-full transition-all duration-300" style="width: 0%"></div>
        </div>
      </div>

      <button id="start-update-btn" class="w-full bg-white hover:bg-gray-200 text-black font-black py-4 rounded-2xl transition-all transform hover:scale-[1.02] active:scale-95 shadow-xl flex items-center justify-center gap-3 uppercase tracking-tight">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"/></svg>
        Start Updates
      </button>

      <p class="mt-6 text-xs text-gray-500 font-bold uppercase tracking-widest cursor-pointer hover:text-white transition-colors" onclick="location.reload()">Maybe Later</p>
    </div>
  `
  return page
}

export function initializeUpdatePage(updateData: any) {
  const container = document.getElementById('update-anim')
  if (container) {
    lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      path: './animations/no-data.json' // Using existing or specialized
    })
  }

  const startBtn = document.getElementById('start-update-btn')
  const statusContainer = document.getElementById('update-progress-container')
  const progressBar = document.getElementById('update-progress-bar')
  const percentText = document.getElementById('update-percent')
  const statusText = document.getElementById('update-status-text')

  startBtn?.addEventListener('click', async () => {
    if (startBtn.innerText.includes('RESTART')) {
      (window as any).electronAPI.restartApp()
      return
    }

    startBtn.classList.add('hidden')
    statusContainer?.classList.remove('hidden')

    try {
      // Start download via Python backend
      const res = await fetch('http://127.0.0.1:5000/api/update/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: updateData.download_url })
      })

      // Poll for status
      const interval = setInterval(async () => {
        const statusRes = await fetch('http://127.0.0.1:5000/api/download/status')
        const status = await statusRes.json()

        if (progressBar) progressBar.style.width = `${status.progress}%`
        if (percentText) percentText.innerText = `${status.progress}%`

        if (status.status === 'complete') {
          clearInterval(interval)
          statusText!.innerText = 'Download Complete!'
          statusText!.classList.add('text-green-400')
          startBtn.classList.remove('hidden')
          startBtn.innerHTML = `
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
              Restart Launcher
            `
          startBtn.classList.replace('bg-white', 'bg-green-500')
          startBtn.classList.add('text-white')
        }
      }, 1000)

    } catch (err) {
      console.error(err)
      alert('Update Failed!')
      location.reload()
    }
  })
}

// --- SETUP WIZARD ---
export function createSetupWizard(): HTMLElement {
  const page = document.createElement('div')
  page.className = 'fixed inset-0 z-[100] bg-nexus-black flex items-center justify-center p-4 auth-animate-bg'
  page.innerHTML = `
        <div class="max-w-xl w-full glass p-10 rounded-3xl text-center border border-white/10 shadow-3xl animate-fadeIn">
            <div id="wizard-anim" class="w-48 h-48 mx-auto mb-6"></div>
            
            <h1 class="text-4xl font-black mb-2 gradient-text uppercase tracking-tighter">Welcome to Nexus</h1>
            <p class="text-gray-400 mb-10 text-lg">Let's get your launcher set up in seconds.</p>
            
            <div class="space-y-6 text-left mb-10">
                <div class="bg-white/5 rounded-2xl p-5 border border-white/10 group hover:border-nexus-purple transition-all">
                    <label class="text-[10px] text-gray-500 uppercase font-black mb-2 block tracking-widest">Install Location</label>
                    <div class="flex gap-3">
                        <input type="text" id="wizard-path" class="flex-1 bg-black/40 border-none rounded-xl px-4 py-3 text-sm text-white focus:ring-1 focus:ring-nexus-purple" readonly value="C:/Games/Nexus">
                        <button id="wizard-browse-btn" class="bg-white/10 hover:bg-white/20 px-4 rounded-xl text-white transition-all">Browse</button>
                    </div>
                </div>

                <div class="bg-white/5 rounded-2xl p-5 border border-white/10 flex items-center justify-between group hover:border-nexus-purple transition-all">
                    <div>
                        <h4 class="text-sm font-bold text-white uppercase tracking-tight">Auto-Launch</h4>
                        <p class="text-xs text-gray-500">Start Nexus with Windows</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="wizard-autostart" class="sr-only peer" checked>
                        <div class="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-nexus-purple"></div>
                    </label>
                </div>
            </div>

            <button id="wizard-finish-btn" class="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-black py-4 rounded-2xl transition-all transform hover:scale-[1.02] active:scale-95 shadow-2xl uppercase tracking-widest">
                Start Gaming
            </button>
        </div>
    `
  return page
}

export function initializeSetupWizard(onComplete: () => void) {
  const browseBtn = document.getElementById('wizard-browse-btn')
  const pathInput = document.getElementById('wizard-path') as HTMLInputElement
  const finishBtn = document.getElementById('wizard-finish-btn')
  const autostart = document.getElementById('wizard-autostart') as HTMLInputElement

  browseBtn?.addEventListener('click', async () => {
    const path = await (window as any).electronAPI.selectDirectory()
    if (path) pathInput.value = path
  })

  finishBtn?.addEventListener('click', () => {
    // Save settings
    localStorage.setItem('game-install-path', pathInput.value)
    localStorage.setItem('nexus-autostart', autostart.checked.toString())
    localStorage.setItem('nexus-setup-complete', 'true')

    if (autostart.checked) {
      (window as any).electronAPI.setAutostart(true)
    }

    onComplete()
  })

  const container = document.getElementById('wizard-anim')
  if (container) {
    lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      path: './animations/rocket.json' // Assuming this exists or using a fallback
    })
  }
}
