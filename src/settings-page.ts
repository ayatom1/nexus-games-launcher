import { settingsManager } from './settings'
import { auth, db } from './firebase'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { t, setLanguage, getLanguage, Language } from './translations'


export function createSettingsPage(): HTMLElement {
  const settings = settingsManager.getAll()
  const user = auth.currentUser

  const page = document.createElement('div')
  page.className = 'p-8 animate-fadeIn'
  page.innerHTML = `
    <div class="max-w-4xl mx-auto">
      <h1 class="text-4xl font-bold mb-8 gradient-text">${t('settings')}</h1>
      
      <!-- Tabs -->
      <div class="flex gap-4 mb-8 border-b border-nexus-gray-light">
        <button class="settings-tab active px-6 py-3 font-medium transition-colors" data-tab="player">
          ${t('general')}
        </button>
        <button class="settings-tab px-6 py-3 font-medium transition-colors" data-tab="launcher">
          ${t('appearance')}
        </button>
        <button class="settings-tab px-6 py-3 font-medium transition-colors" data-tab="game">
          ${t('downloads')}
        </button>
        <button class="settings-tab px-6 py-3 font-medium transition-colors" data-tab="privacy">
          Privacy
        </button>
      </div>

      <!-- Player Settings -->
      <div class="settings-content active" data-content="player">
        <div class="glass rounded-xl p-6 space-y-6">
          <h2 class="text-2xl font-bold mb-4">Player Profile</h2>
          
          <div>
            <label class="block text-sm font-medium mb-2">Username</label>
            <input 
              type="text" 
              id="username" 
              value="${user?.displayName || 'Guest'}"
              class="w-full bg-nexus-gray-light border border-nexus-gray-lighter rounded-lg px-4 py-2 text-gray-400 cursor-not-allowed focus:outline-none"
              readonly
            />
            <p class="text-xs text-gray-500 mt-1">Username cannot be changed</p>
          </div>

          <!-- Avatar Section -->
          <div>
            <label class="block text-sm font-medium mb-2">Avatar</label>
            <div class="flex items-center gap-6">
              <div class="relative group">
                <img 
                  id="current-avatar" 
                  src="${user?.photoURL || 'https://ui-avatars.com/api/?name=' + (user?.displayName || 'Guest') + '&background=random'}" 
                  class="w-24 h-24 rounded-full object-cover border-2 border-nexus-silver shadow-lg"
                  alt="Avatar"
                />
                <div id="avatar-loading" class="absolute inset-0 bg-black/50 rounded-full hidden items-center justify-center">
                   <div class="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                </div>
              </div>
              
              <div class="flex-1">
                 <input type="file" id="avatar-upload" accept="image/*" class="hidden" />
                 <button onclick="document.getElementById('avatar-upload').click()" class="btn-nexus bg-nexus-gray-lighter px-4 py-2 rounded-lg hover:bg-nexus-silver transition-colors flex items-center gap-2">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                    Upload New Avatar
                 </button>
                 <p class="text-xs text-gray-400 mt-2">Max size: 300x300px (Auto-resized). Stored in Database.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Launcher Settings -->
      <div class="settings-content hidden" data-content="launcher">
        <div class="glass rounded-xl p-6 space-y-6">
          <h2 class="text-2xl font-bold mb-4">Launcher Settings</h2>
          
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">${t('autoStart')}</h3>
              <p class="text-sm text-gray-400">Launch Nexus Games when Windows starts</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="autoStart" ${settings.launcher.autoStart ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">${t('language')}</label>
            <select 
              id="language" 
              class="w-full bg-nexus-gray-light border border-nexus-gray-lighter rounded-lg px-4 py-2 focus:outline-none focus:border-nexus-silver transition-colors"
            >
              <option value="en" ${getLanguage() === 'en' ? 'selected' : ''}>English</option>
              <option value="ar" ${getLanguage() === 'ar' ? 'selected' : ''}>العربية</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">${t('theme')}</label>
            <select 
              id="theme" 
              class="w-full bg-nexus-gray-light border border-nexus-gray-lighter rounded-lg px-4 py-2 focus:outline-none focus:border-nexus-silver transition-colors"
            >
              <option value="dark" ${settings.launcher.theme === 'dark' ? 'selected' : ''}>${t('darkMode')}</option>
              <option value="light" ${settings.launcher.theme === 'light' ? 'selected' : ''}>${t('lightMode')}</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Game Settings -->
      <div class="settings-content hidden" data-content="game">
        <div class="glass rounded-xl p-6 space-y-6">
          <h2 class="text-2xl font-bold mb-4">Game Settings</h2>
          
          <div>
            <label class="block text-sm font-medium mb-2">Game Install Location</label>
            <div class="flex gap-2">
              <input 
                type="text" 
                id="installPath" 
                value="${settings.game.installPath}"
                class="flex-1 bg-nexus-gray-light border border-nexus-gray-lighter rounded-lg px-4 py-2 focus:outline-none focus:border-nexus-silver transition-colors"
                readonly
              />
              <button id="browseInstallPath" class="btn-nexus bg-nexus-gray-lighter px-6 py-2 rounded-lg hover:bg-nexus-silver transition-colors">
                Browse
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">
              Max Download Speed: ${settings.game.maxDownloadSpeed === 0 ? 'Unlimited' : settings.game.maxDownloadSpeed + ' MB/s'}
            </label>
            <input 
              type="range" 
              id="maxDownloadSpeed" 
              min="0" 
              max="100" 
              value="${settings.game.maxDownloadSpeed}"
              class="w-full"
            />
            <div class="flex justify-between text-xs text-gray-400 mt-1">
              <span>Unlimited</span>
              <span>100 MB/s</span>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">Auto-launch games after install</h3>
              <p class="text-sm text-gray-400">Automatically start games when installation completes</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="autoLaunch" ${settings.game.autoLaunch ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">Enable in-game overlay</h3>
              <p class="text-sm text-gray-400">Show Nexus overlay while playing games</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="overlayEnabled" ${settings.game.overlayEnabled ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <!-- Privacy Settings -->
      <div class="settings-content hidden" data-content="privacy">
        <div class="glass rounded-xl p-6 space-y-6">
          <h2 class="text-2xl font-bold mb-4">Privacy Settings</h2>
          
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">Show online status</h3>
              <p class="text-sm text-gray-400">Let friends see when you're online</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="showOnlineStatus" ${settings.privacy.showOnlineStatus ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">Allow friend requests</h3>
              <p class="text-sm text-gray-400">Enable others to send you friend requests</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="allowFriendRequests" ${settings.privacy.allowFriendRequests ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium">Share game activity</h3>
              <p class="text-sm text-gray-400">Show what games you're playing to friends</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="shareGameActivity" ${settings.privacy.shareGameActivity ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="mt-8 p-4 bg-nexus-gray rounded-lg">
            <h3 class="font-medium mb-2">Data & Privacy</h3>
            <p class="text-sm text-gray-400 mb-4">Manage your data and privacy preferences</p>
            <div class="flex gap-4">
              <button class="btn-nexus bg-nexus-gray-lighter px-6 py-2 rounded-lg hover:bg-nexus-silver transition-colors">
                Download My Data
              </button>
              <button class="btn-nexus bg-red-900 px-6 py-2 rounded-lg hover:bg-red-800 transition-colors">
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex gap-4 mt-8">
        <button id="saveSettings" class="btn-nexus flex-1 bg-nexus-gray-lighter px-8 py-3 rounded-lg font-medium hover:bg-nexus-silver transition-all">
          ${t('save')}
        </button>
        <button id="resetSettings" class="btn-nexus bg-nexus-gray px-8 py-3 rounded-lg font-medium hover:bg-red-900 transition-all">
          ${t('reset')}
        </button>
      </div>
    </div>
  `

  return page
}

export function initializeSettings() {
  // Tab switching
  document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      const target = e.target as HTMLElement
      const tabName = target.dataset.tab

      // Update active tab
      document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'))
      target.classList.add('active')

      // Update active content
      document.querySelectorAll('.settings-content').forEach(c => c.classList.add('hidden'))
      document.querySelector(`[data-content="${tabName}"]`)?.classList.remove('hidden')
    })
  })

  // Profile Logic
  const user = auth.currentUser
  if (user) {
    // Fetch existing avatar from Firestore
    const userRef = doc(db, 'users', user.uid)
    getDoc(userRef).then(docSnap => {
      if (docSnap.exists() && docSnap.data().avatarBase64) {
        const img = document.getElementById('current-avatar') as HTMLImageElement
        if (img) img.src = docSnap.data().avatarBase64
      }
    })
  }

  // Avatar Upload Logic
  const avatarUpload = document.getElementById('avatar-upload') as HTMLInputElement
  if (avatarUpload) {
    avatarUpload.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file || !user) return

      // Show loading
      const loading = document.getElementById('avatar-loading')
      if (loading) loading.classList.remove('hidden')
      if (loading) loading.classList.add('flex')

      try {
        // Compress Image
        const compressedBase64 = await compressImage(file)

        // Save to Firestore
        const userRef = doc(db, 'users', user.uid)
        await updateDoc(userRef, {
          avatarBase64: compressedBase64
        })

        // Update UI immediately
        const img = document.getElementById('current-avatar') as HTMLImageElement
        if (img) img.src = compressedBase64

        showNotification('Avatar uploaded successfully!')
      } catch (error) {
        console.error('Avatar upload error:', error)
        showNotification('Failed to upload avatar')
      } finally {
        if (loading) loading.classList.add('hidden')
        if (loading) loading.classList.remove('flex')
      }
    })
  }

  // Toggle switches
  const toggles = [
    'autoStart', 'minimizeToTray', 'notifications', 'autoUpdate',
    'autoLaunch', 'overlayEnabled',
    'showOnlineStatus', 'allowFriendRequests', 'shareGameActivity'
  ]

  toggles.forEach(id => {
    const element = document.getElementById(id) as HTMLInputElement
    if (element) {
      element.addEventListener('change', () => {
        const category = id === 'autoStart' || id === 'minimizeToTray' || id === 'notifications' || id === 'autoUpdate' ? 'launcher' :
          id === 'autoLaunch' || id === 'overlayEnabled' ? 'game' : 'privacy'
        settingsManager.set(`${category}.${id}`, element.checked)
      })
    }
  })

  // Selects and Sliders logic remains same
  const languageSelect = document.getElementById('language') as HTMLSelectElement
  if (languageSelect) {
    languageSelect.addEventListener('change', () => {
      const lang = languageSelect.value as Language
      settingsManager.set('launcher.language', lang)
      setLanguage(lang)
      showNotification('Language updated! Application will refresh...')
      setTimeout(() => location.reload(), 1500)
    })
  }

  const themeSelect = document.getElementById('theme') as HTMLSelectElement
  if (themeSelect) {
    themeSelect.addEventListener('change', () => {
      const theme = themeSelect.value
      settingsManager.set('launcher.theme', theme)
      applyTheme(theme)
      showNotification('Theme updated!')
    })
  }

  function applyTheme(theme: string) {
    document.body.classList.remove('theme-dark', 'theme-light')
    document.body.classList.add(`theme-${theme}`)
    localStorage.setItem('theme', theme)
  }

  const speedSlider = document.getElementById('maxDownloadSpeed') as HTMLInputElement
  if (speedSlider) {
    speedSlider.addEventListener('input', () => {
      const value = parseInt(speedSlider.value)
      settingsManager.set('game.maxDownloadSpeed', value)
      const label = speedSlider.previousElementSibling as HTMLElement
      label.textContent = `Max Download Speed: ${value === 0 ? 'Unlimited' : value + ' MB/s'}`
    })
  }

  // Browse Install Path
  const browseBtn = document.getElementById('browseInstallPath')
  if (browseBtn) {
    browseBtn.addEventListener('click', async () => {
      const electronAPI = (window as any).electronAPI
      if (electronAPI && electronAPI.selectDirectory) {
        const path = await electronAPI.selectDirectory()
        if (path) {
          const input = document.getElementById('installPath') as HTMLInputElement
          if (input) {
            input.value = path
            settingsManager.set('game.installPath', path)
            showNotification('Install location updated')
          }
        }
      } else {
        console.error('Electron API not available')
      }
    })
  }

  // Save button
  document.getElementById('saveSettings')?.addEventListener('click', () => {
    settingsManager.save()
    showNotification('Settings saved successfully!')
  })

  // Reset button
  document.getElementById('resetSettings')?.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      settingsManager.reset()
      showNotification('Settings reset to defaults')
      setTimeout(() => location.reload(), 1000)
    }
  })
}

// Image Compression Helper
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target?.result as string
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        const maxWidth = 300
        const maxHeight = 300
        let width = img.width
        let height = img.height

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width
            width = maxWidth
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height
            height = maxHeight
          }
        }

        canvas.width = width
        canvas.height = height
        ctx?.drawImage(img, 0, 0, width, height)

        // Compress to JPEG 0.7 quality
        resolve(canvas.toDataURL('image/jpeg', 0.7))
      }
      img.onerror = (err) => reject(err)
    }
    reader.onerror = (err) => reject(err)
  })
}

function showNotification(message: string) {
  const notification = document.createElement('div')
  notification.className = 'fixed top-20 right-8 bg-nexus-gray-lighter border border-nexus-silver rounded-lg px-6 py-3 shadow-lg animate-fadeIn z-50'
  notification.textContent = message
  document.body.appendChild(notification)

  setTimeout(() => {
    notification.classList.add('opacity-0', 'transition-opacity', 'duration-500')
    setTimeout(() => notification.remove(), 500)
  }, 3000)
}
