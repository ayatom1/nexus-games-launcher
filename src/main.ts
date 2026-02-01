import './style.css'

import './electron.d.ts'
import { createSettingsPage, initializeSettings } from './settings-page'
import { createAuthPage, initializeAuthPage } from './auth-page'
import { createLibraryPage, createStorePage, createCommunityPage, initializeCommunityPage, initializeStorePage, initializeLibraryPage, createUpdatePage, initializeUpdatePage, createSetupWizard, initializeSetupWizard } from './pages'
import { authManager } from './auth-manager'
import { createAdminPage, initializeAdminPage } from './admin-page'
import { t, initLanguage } from './translations'
import { settingsManager } from './settings'

// Splash Screen
function createSplashScreen(): HTMLElement {
  const splash = document.createElement('div')
  splash.id = 'splash-screen'
  splash.className = 'fixed inset-0 z-50 flex items-center justify-center bg-nexus-black'
  splash.innerHTML = `
    <div class="text-center animate-fadeIn">
      <img src="/logo.png?v=new2" alt="Nexus Games" class="w-48 h-48 mx-auto mb-8 animate-glow" />
      <h1 class="text-5xl font-bold gradient-text mb-4">NEXUS GAMES</h1>
      <div class="w-64 h-1 bg-gray-800 rounded-full mx-auto overflow-hidden">
        <div id="loading-bar" class="h-full bg-nexus-gradient w-0 transition-all duration-300"></div>
      </div>
      <p class="text-gray-400 mt-4 text-sm">${t('loading')}...</p>
    </div>
  `
  return splash
}

// Initialize language and theme from settings
initLanguage()
const currentTheme = settingsManager.get('launcher.theme') || 'dark'
document.body.classList.add(`theme-${currentTheme}`)

// Main App
function createMainApp(): HTMLElement {
  const app = document.createElement('div')
  app.id = 'main-app'
  app.className = 'hidden w-full h-full'

  app.innerHTML = `
    <!-- Custom Title Bar -->
    <div class="h-8 bg-nexus-black border-b border-nexus-gray flex items-center justify-between px-4 drag-region">
      <div class="flex items-center gap-2">
        <img src="/logo.png?v=new2" alt="Nexus" class="w-5 h-5" />
        <span class="text-xs font-semibold gradient-text">NEXUS GAMES</span>
      </div>
      
      <!-- Banned Persistent Icon (Hidden by default) -->
      <div id="banned-status-icon" class="hidden w-6 h-6 mr-2 no-drag"></div>

      <div class="flex items-center gap-2 no-drag">
        <button id="btn-minimize" class="w-8 h-8 hover:bg-nexus-gray-light rounded flex items-center justify-center transition-colors">
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M3 10h14v1H3z"/>
          </svg>
        </button>
        <button id="btn-maximize" class="w-8 h-8 hover:bg-nexus-gray-light rounded flex items-center justify-center transition-colors">
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M3 3h14v14H3V3zm1 1v12h12V4H4z"/>
          </svg>
        </button>
        <button id="btn-close" class="w-8 h-8 hover:bg-red-600 rounded flex items-center justify-center transition-colors">
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Main Content -->
    <div class="flex h-[calc(100%-2rem)]">
      <!-- Sidebar -->
      <aside class="w-64 bg-nexus-black border-r border-nexus-gray-light flex flex-col animate-slideIn">
        <!-- User Profile -->
        <div id="user-profile-section" class="p-6 border-b border-nexus-gray-light">
          <!-- Dynamically rendered -->
        </div>

        <!-- Navigation -->
        <nav class="flex-1 p-4 relative overflow-y-auto custom-scrollbar">
          <ul class="space-y-2" id="nav-list">
            <li>
              <a href="#" class="nav-item active flex items-center gap-3 px-4 py-3 rounded-lg bg-nexus-gray-lighter text-white font-medium transition-all">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"/>
                </svg>
                Home
              </a>
            </li>
            <li>
              <a href="#" class="nav-item flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-nexus-gray-light transition-all" data-page="store">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
                ${t('games')}
              </a>
            </li>
            <li>
              <a href="#" class="nav-item flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-nexus-gray-light transition-all" data-page="library">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
                ${t('library')}
              </a>
            </li>
            <li>
              <a href="#" class="nav-item flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-nexus-gray-light transition-all" data-page="subscription">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/></svg>
                ${t('redeem')}
              </a>
            </li>
            <li>
              <a href="#" class="nav-item flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-nexus-gray-light transition-all" data-page="settings">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd"/>
                </svg>
                ${t('settings')}
              </a>
            </li>
          </ul>
        </nav>

        <!-- Footer -->
        <div class="p-4 border-t border-nexus-gray-light">
          <div class="text-xs text-gray-500 text-center">
            <p>Nexus Games v1.0.0</p>
            <p class="mt-1">© 2026 All rights reserved</p>
          </div>
        </div>
      </aside>

      <!-- Main Content Area -->
      <main class="flex-1 bg-nexus-black overflow-y-auto">
        <!-- Hero Section -->
        <section class="relative h-96 overflow-hidden">
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="text-center animate-fadeIn">
              <h1 class="text-6xl font-bold mb-4 gradient-text">Welcome to Nexus Games</h1>
              <p class="text-xl text-gray-300">Your Ultimate Gaming Launcher</p>
              <p class="text-sm text-gray-500 mt-2">Developed by AYATOM</p>
            </div>
          </div>
        </section>

        <!-- About Section -->
        <section class="p-8">
          <div class="glass rounded-xl p-8 mb-8">
            <h2 class="text-3xl font-bold mb-4 gradient-text">About Nexus Games</h2>
            <p class="text-gray-300 mb-4">
              Nexus Games is a modern, sleek game launcher designed to provide the ultimate gaming experience. 
              Built with cutting-edge technology and a focus on performance and aesthetics.
            </p>
            <p class="text-gray-400">
              <strong class="text-white">Developer:</strong> AYATOM<br/>
              <strong class="text-white">Version:</strong> 1.0.0<br/>
              <strong class="text-white">Platform:</strong> Windows
            </p>
          </div>
        </section>

        <!-- FAQ Section -->
        <section class="px-8 pb-8">
          <h2 class="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
          <div class="space-y-4">
            
            <!-- FAQ 1 -->
            <div class="glass rounded-xl p-6">
              <div class="flex items-center gap-3 mb-2">
                <svg class="w-6 h-6 text-nexus-silver" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <h3 class="text-lg font-semibold text-white">What is Nexus Games?</h3>
              </div>
              <p class="text-gray-400 ml-9">
                Nexus Games is a premium game launcher that allows you to manage, download, and play your favorite games 
                all in one beautiful, unified interface.
              </p>
            </div>

            <!-- FAQ 2 -->
            <div class="glass rounded-xl p-6">
              <div class="flex items-center gap-3 mb-2">
                <svg class="w-6 h-6 text-nexus-silver" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>
                </svg>
                <h3 class="text-lg font-semibold text-white">Who developed Nexus Games?</h3>
              </div>
              <p class="text-gray-400 ml-9">
                Nexus Games is developed by <strong class="text-white">AYATOM</strong>, a passionate developer dedicated to 
                creating exceptional gaming experiences.
              </p>
            </div>

            <!-- FAQ 3 -->
            <div class="glass rounded-xl p-6">
              <div class="flex items-center gap-3 mb-2">
                <svg class="w-6 h-6 text-nexus-silver" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/>
                </svg>
                <h3 class="text-lg font-semibold text-white">Are the games online?</h3>
              </div>
              <p class="text-gray-400 ml-9">
                Yes! Nexus Games supports both online multiplayer games and offline single-player experiences. 
                You can enjoy a wide variety of gaming modes.
              </p>
            </div>

            <!-- FAQ 4 -->
            <div class="glass rounded-xl p-6">
              <div class="flex items-center gap-3 mb-2">
                <svg class="w-6 h-6 text-nexus-silver" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <h3 class="text-lg font-semibold text-white">Is Nexus Games free?</h3>
              </div>
              <p class="text-gray-400 ml-9">
                Nexus Games operates on a <strong class="text-white">freemium model</strong>. The launcher itself is 
                <strong class="text-white">free to download and use</strong>, with access to many free games. 
                Premium features and exclusive games are available through optional paid subscriptions.
              </p>
            </div>

            <!-- FAQ 5 -->
            <div class="glass rounded-xl p-6">
              <div class="flex items-center gap-3 mb-2">
                <svg class="w-6 h-6 text-nexus-silver" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                </svg>
                <h3 class="text-lg font-semibold text-white">What are the system requirements?</h3>
              </div>
              <p class="text-gray-400 ml-9">
                Nexus Games is lightweight and optimized for performance. Minimum requirements:<br/>
                • Windows 10 or later<br/>
                • 4GB RAM<br/>
                • 500MB free disk space<br/>
                • Internet connection for online features
              </p>
            </div>

            <!-- FAQ 6 -->
            <div class="glass rounded-xl p-6">
              <div class="flex items-center gap-3 mb-2">
                <svg class="w-6 h-6 text-nexus-silver" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
                <h3 class="text-lg font-semibold text-white">Does it support auto-updates?</h3>
              </div>
              <p class="text-gray-400 ml-9">
                Yes! Nexus Games automatically updates both the launcher and your installed games, 
                ensuring you always have the latest features and security patches.
              </p>
            </div>

          </div>
        </section>
      </main>
    </div>
  `
  return app
}

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  const appContainer = document.querySelector<HTMLDivElement>('#app')!

  // Add splash screen
  const splash = createSplashScreen()
  appContainer.appendChild(splash)

  // Add main app (hidden initially)
  const mainApp = createMainApp()
  appContainer.appendChild(mainApp)

  // Simulate loading
  const loadingBar = document.getElementById('loading-bar')!
  let progress = 0
  const loadingInterval = setInterval(() => {
    progress += Math.random() * 30
    if (progress >= 100) {
      progress = 100
      clearInterval(loadingInterval)

      // Hide splash and show main app after 2 seconds
      setTimeout(() => {
        splash.classList.add('opacity-0', 'transition-opacity', 'duration-500')
        setTimeout(() => {
          splash.remove()
          mainApp.classList.remove('hidden')
          mainApp.classList.add('animate-fadeIn')
        }, 500)
      }, 1000)
    }
    loadingBar.style.width = `${progress}%`
  }, 200)

  // Check for Setup Wizard
  const setupDone = localStorage.getItem('nexus-setup-complete') === 'true'
  if (!setupDone) {
    const wizard = createSetupWizard()
    appContainer.appendChild(wizard)
    initializeSetupWizard(() => {
      wizard.classList.add('opacity-0', 'transition-opacity', 'duration-500')
      setTimeout(() => wizard.remove(), 500)
    })
  }

  // Window controls
  setTimeout(() => {
    document.getElementById('btn-minimize')?.addEventListener('click', () => {
      if (window.electronAPI) {
        window.electronAPI.minimize()
      }
    })

    document.getElementById('btn-maximize')?.addEventListener('click', () => {
      if (window.electronAPI) {
        window.electronAPI.maximize()
      }
    })

    document.getElementById('btn-close')?.addEventListener('click', () => {
      if (window.electronAPI) {
        window.electronAPI.close()
      }
    })
  }, 3000)

  // Navigation system logic
  const mainContent = document.querySelector('main')
  if (mainContent) {
    // Cache Home Content safely
    (window as any).homeContentCached = mainContent.innerHTML

    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault()
        handleNavigation(e.currentTarget as HTMLElement)
      })
    })
  }

  // Subscribe to Auth State
  authManager.subscribe(() => {
    // Ensure UI is ready
    renderSidebarProfile()
    renderAdminButton()
  })

  // Listen for Banned State Changes for Header Icon
  // Listen for Banned State Changes for Header Icon
  // Listen for Banned State Changes for Header Icon
  let banInterval: any = null

  window.addEventListener('banned-state-changed', (e: any) => {
    const isBanned = e.detail?.banned
    const durationStr = e.detail?.banDuration || 'Permanent'
    const bannedAt = e.detail?.bannedAt ? new Date(e.detail.bannedAt) : new Date()

    const iconContainer = document.getElementById('banned-status-icon')

    // Cleanup previous interval
    if (banInterval) clearInterval(banInterval)

    if (iconContainer) {
      if (isBanned) {
        iconContainer.classList.remove('hidden')
        // Removed border and bg as requested ("bs bidun itar")
        iconContainer.className = 'mr-4 no-drag flex items-center gap-2 px-3 py-1'

        let endTime: Date | null = null

        // Parse Duration logic
        if (durationStr.toLowerCase() !== 'permanent') {
          const num = parseInt(durationStr.match(/\d+/)?.[0] || '0')
          const unit = durationStr.toLowerCase()

          if (num > 0) {
            // Determine multiplier
            let multiplier = 0
            if (unit.includes('hour')) multiplier = 1000 * 60 * 60
            else if (unit.includes('day')) multiplier = 1000 * 60 * 60 * 24
            else if (unit.includes('minute')) multiplier = 1000 * 60
            else if (unit.includes('year')) multiplier = 1000 * 60 * 60 * 24 * 365

            if (multiplier > 0) {
              endTime = new Date(bannedAt.getTime() + (num * multiplier))
            }
          }
        }

        const updateTimer = () => {
          // Re-init animation if cleared
          if (!document.getElementById('header-lock-anim')?.hasChildNodes()) {
            import('lottie-web').then(lottie => {
              const animContainer = document.getElementById('header-lock-anim')
              if (animContainer) {
                lottie.default.loadAnimation({
                  container: animContainer,
                  renderer: 'svg',
                  loop: true,
                  autoplay: true,
                  path: './animations/Locked.json'
                })
              }
            })
          }

          if (!endTime) {
            iconContainer.innerHTML = `
                    <div id="header-lock-anim" class="w-5 h-5"></div>
                    <span class="text-xs font-bold text-red-500 animate-pulse">PERMANENTLY BANNED</span>
                `
          } else {
            const now = new Date()
            const diff = endTime.getTime() - now.getTime()

            if (diff <= 0) {
              iconContainer.innerHTML = `<span class="text-xs font-bold text-green-500">Ban Expired - Please Restart</span>`
              if (banInterval) clearInterval(banInterval)
              return
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24))
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
            const seconds = Math.floor((diff % (1000 * 60)) / 1000)

            iconContainer.innerHTML = `
                  <div id="header-lock-anim" class="w-5 h-5"></div>
                  <span class="text-xs font-bold text-red-500 font-mono tracking-wider">
                    ${days}d ${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s
                  </span>
                `
          }
        }

        updateTimer() // Initial run
        if (endTime) banInterval = setInterval(updateTimer, 1000)

      } else {
        iconContainer.classList.add('hidden')
        iconContainer.innerHTML = ''
      }
    }
  })
})

// Add drag region styles
const style = document.createElement('style')
style.textContent = `
  .drag-region {
    -webkit-app-region: drag;
  }
  .no-drag {
    -webkit-app-region: no-drag;
  }
`
document.head.appendChild(style)

// Add SVG filter for gooey effect
const svgNS = 'http://www.w3.org/2000/svg'
const svgFilter = document.createElementNS(svgNS, 'svg')
svgFilter.setAttribute('class', 'gooey-svg-filter')

const defs = document.createElementNS(svgNS, 'defs')
const filter = document.createElementNS(svgNS, 'filter')
filter.setAttribute('id', 'gooey')

const blur = document.createElementNS(svgNS, 'feGaussianBlur')
blur.setAttribute('in', 'SourceGraphic')
blur.setAttribute('stdDeviation', '10')
blur.setAttribute('result', 'blur')

const colorMatrix = document.createElementNS(svgNS, 'feColorMatrix')
colorMatrix.setAttribute('in', 'blur')
colorMatrix.setAttribute('mode', 'matrix')
colorMatrix.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7')
colorMatrix.setAttribute('result', 'gooey')

const blend = document.createElementNS(svgNS, 'feBlend')
blend.setAttribute('in', 'SourceGraphic')
blend.setAttribute('in2', 'gooey')

filter.appendChild(blur)
filter.appendChild(colorMatrix)
filter.appendChild(blend)
defs.appendChild(filter)
svgFilter.appendChild(defs)
document.body.appendChild(svgFilter)

// Auth Success Listener
document.addEventListener('auth-success', () => {
  // Remove auth page
  const authPage = document.querySelector('.absolute.inset-0.z-40')
  if (authPage) authPage.remove()
  renderSidebarProfile()
})

function renderAdminButton() {
  const user = authManager.getCurrentUser()
  const navList = document.getElementById('nav-list')
  if (!navList) return

  const existingBtn = document.getElementById('nav-admin')

  // Check if correct user
  if (user && user.email === 'cardstipe@gmail.com') {
    if (!existingBtn) {
      const li = document.createElement('li')
      li.id = 'nav-admin-li'
      li.innerHTML = `
              <a href="#" id="nav-admin" class="nav-item flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-nexus-gray-light transition-all" data-page="admin">
                <svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
                Admin Dashboard
              </a>
            `
      navList.appendChild(li)

      // Re-attach listeners for new button
      const newBtn = li.querySelector('.nav-item')
      newBtn?.addEventListener('click', (e) => {
        e.preventDefault()
        // Manual Routing for dynamic button
        handleNavigation(e.currentTarget as HTMLElement)
      })
    }
  } else {
    if (existingBtn) {
      document.getElementById('nav-admin-li')?.remove()
    }
  }
}

// Extract navigation logic to reuse
function handleNavigation(target: HTMLElement) {
  const page = target.dataset.page
  const mainContent = document.querySelector('main')!

  // Update active nav item
  document.querySelectorAll('.nav-item').forEach(nav => {
    nav.classList.remove('active', 'bg-nexus-gray-lighter')
    nav.classList.add('text-gray-400')
  })
  target.classList.add('active', 'bg-nexus-gray-lighter', 'text-white')
  target.classList.remove('text-gray-400')

  // Switch page content
  // Switch page content
  // const homeContent = (window as any).homeContentCached || mainContent.innerHTML // Unused


  if (page === 'settings') {
    mainContent.innerHTML = '' // Clear
    mainContent.appendChild(createSettingsPage())
    setTimeout(() => initializeSettings(), 100)
  } else if (page === 'library') {
    mainContent.innerHTML = ''
    mainContent.appendChild(createLibraryPage())
    setTimeout(() => initializeLibraryPage(), 100)
  } else if (page === 'store') {
    mainContent.innerHTML = ''
    mainContent.appendChild(createStorePage())
    setTimeout(() => initializeStorePage(), 100)
  } else if (page === 'subscription') {
    mainContent.innerHTML = ''
    import('./subscription-page').then(({ createSubscriptionPage, initializeSubscriptionPage }) => {
      mainContent.appendChild(createSubscriptionPage())
      setTimeout(() => initializeSubscriptionPage(), 100)
    })
  } else if (page === 'community') {
    mainContent.innerHTML = ''
    mainContent.appendChild(createCommunityPage())
    setTimeout(() => initializeCommunityPage(), 100)
  } else if (page === 'admin') {
    mainContent.innerHTML = ''
    mainContent.appendChild(createAdminPage())
    setTimeout(() => initializeAdminPage(), 100)
  } else if (page === 'update') {
    mainContent.innerHTML = ''
    const updateData = (window as any).pendingUpdateData
    mainContent.appendChild(createUpdatePage(updateData))
    setTimeout(() => initializeUpdatePage(updateData), 100)
  } else {
    // Return to home
    if ((window as any).homeContentCached) {
      mainContent.innerHTML = (window as any).homeContentCached
    } else {
      // Fallback if cache missing (shouldn't happen if we cache at start)
      // We will implement caching in the next step to be safe
      // For now assuming mainContent.innerHTML at start is Home
    }
  }
}

function renderSidebarProfile() {
  const container = document.getElementById('user-profile-section')
  if (!container) return

  const user = authManager.getCurrentUser()

  if (user) {
    const avatar = authManager.getAvatar()
    const avatarHtml = avatar
      ? `<img src="${avatar}" class="w-12 h-12 rounded-full object-cover border-2 border-nexus-silver shadow-lg">`
      : `<div class="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-xl font-bold text-white shadow-lg">
             ${user.displayName ? user.displayName.charAt(0).toUpperCase() : 'P'}
           </div>`

    // Logged In View
    container.innerHTML = `
          <div class="flex items-center gap-3 animate-fadeIn">
            ${avatarHtml}
            <div class="flex-1 min-w-0">
              <h3 class="font-semibold truncate text-white" title="${user.displayName || 'Player'}">${user.displayName || 'Player'}</h3>
              <p class="text-xs text-gray-400 truncate" title="${user.email}">${authManager.getMaskedEmail()}</p>
              <div id="update-notification-sidebar"></div>
            </div>
             <button id="btn-logout" class="text-gray-400 hover:text-red-500 transition-colors" title="Logout">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            </button>
          </div>
        `
    // Bind Logout
    document.getElementById('btn-logout')?.addEventListener('click', () => {
      authManager.logout()
    })
  } else {
    // Guest View
    container.innerHTML = `
          <button id="btn-login-sidebar" class="w-full btn-nexus bg-white text-black font-bold py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-200 transition-all">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            Login / Register
          </button>
        `
    // Bind Login
    document.getElementById('btn-login-sidebar')?.addEventListener('click', () => {
      const authPage = createAuthPage()
      document.getElementById('app')?.appendChild(authPage)
      initializeAuthPage()
    })
  }

  // Check for updates
  checkForUpdates()
}

async function checkForUpdates() {
  try {
    const res = await fetch('http://127.0.0.1:5000/api/update/check')
    const data = await res.json()

    if (data.has_update) {
      const container = document.getElementById('update-notification-sidebar')
      if (container) {
        (window as any).pendingUpdateData = data
        container.innerHTML = `
          <a href="#" id="sidebar-update-link" class="text-[10px] text-purple-400 font-black uppercase tracking-tighter animate-pulse hover:text-white transition-colors flex items-center gap-1 mt-1">
            <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"/></svg>
            Update Available: v${data.latest_version}
          </a>
        `
        document.getElementById('sidebar-update-link')?.addEventListener('click', (e) => {
          e.preventDefault()
          const link = e.currentTarget as HTMLElement
          link.dataset.page = 'update'
          handleNavigation(link)
        })
      }
    }
  } catch (err) {
    console.error('Update check failed:', err)
  }
}

// Effects removed as per user request
// Initialize click spark effect -> Removed
// Initialize gooey navigation effect -> Removed
