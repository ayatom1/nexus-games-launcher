import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import { doc, setDoc, collection, query, where, getDocs, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import lottie from 'lottie-web'

export function createAuthPage(): HTMLElement {
  const page = document.createElement('div')
  page.className = 'absolute inset-0 z-40 bg-nexus-black overflow-y-auto animate-fadeIn custom-scrollbar'
  page.innerHTML = `
    <div class="min-h-full flex items-center justify-center p-4">
      <div class="relative w-full max-w-md">
      <!-- Success Animation Container (Hidden by default) -->
      <div id="auth-success-container" class="hidden absolute inset-0 z-50 bg-nexus-black rounded-2xl flex flex-col items-center justify-center">
        <div id="success-animation" class="w-64 h-64"></div>
        <p class="text-white text-xl font-bold mt-4 animate-pulse">Welcome to Nexus Games!</p>
      </div>

      <div class="glass rounded-2xl p-8 border border-nexus-gray-light shadow-2xl relative overflow-hidden">
        <!-- Background Glow -->
        <div class="absolute top-0 right-0 w-64 h-64 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob"></div>
        <div class="absolute -bottom-8 -left-8 w-64 h-64 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-2000"></div>

        <div class="relative z-10">
          <div class="text-center mb-8">
            <h1 class="text-3xl font-bold gradient-text mb-2" id="auth-title">Welcome Back</h1>
            <p class="text-gray-400 text-sm" id="auth-subtitle">Enter your credentials to access your library</p>
          </div>

          <!-- Error Message -->
          <div id="auth-error" class="hidden mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span id="auth-error-text"></span>
          </div>

          <!-- Forms -->
          <form id="auth-form" class="space-y-4">
            <!-- Username (Register only) -->
            <div id="username-field" class="hidden space-y-1">
              <label class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Username</label>
              <input type="text" id="username" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 text-white focus:outline-none focus:border-white transition-colors" placeholder="Choose a username">
              <p class="text-xs text-red-500 hidden" id="username-error"></p>
            </div>

            <!-- Email / Username Input -->
            <div class="space-y-1">
              <label class="text-xs font-semibold text-gray-400 uppercase tracking-wider" id="email-label">Email or Username</label>
              <input type="text" id="email" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 text-white focus:outline-none focus:border-white transition-colors" placeholder="name@example.com or username" required>
            </div>

            <!-- Password -->
            <div class="space-y-1">
              <label class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</label>
              <input type="password" id="password" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 text-white focus:outline-none focus:border-white transition-colors" placeholder="••••••••" required>
              <p class="text-xs text-gray-500 hidden" id="password-requirements">Must be at least 8 chars with uppercase, lowercase, number & symbol</p>
            </div>

            <!-- Confirm Password (Register only) -->
            <div id="confirm-password-field" class="hidden space-y-1">
              <label class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Confirm Password</label>
              <input type="password" id="confirm-password" class="w-full bg-nexus-gray border border-nexus-gray-light rounded-lg px-4 py-3 text-white focus:outline-none focus:border-white transition-colors" placeholder="••••••••">
            </div>

            <!-- ReCAPTCHA -->
            <div class="flex justify-center my-4">
              <div id="recaptcha-container"></div>
            </div>

            <button type="submit" id="submit-btn" class="w-full bg-nexus-gray-light text-gray-500 font-bold py-3 rounded-lg mt-6 cursor-not-allowed transition-transform transform flex items-center justify-center gap-2" disabled>
              <span id="submit-text">Login</span>
              <div id="loading-spinner" class="hidden w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            </button>
          </form>

          <!-- Divider -->
          <div class="relative flex py-5 items-center">
             <div class="flex-grow border-t border-gray-600"></div>
             <span class="flex-shrink-0 mx-4 text-gray-500 text-xs">OR</span>
             <div class="flex-grow border-t border-gray-600"></div>
          </div>

          <!-- Google Sign In Button -->
            <button id="google-btn" type="button" class="w-full bg-white text-black font-bold py-3 rounded-lg flex items-center justify-center gap-3 transition-transform hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
              <svg class="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span>Continue with Google</span>
            </button>

          <!-- Toggle -->
          <div class="mt-6 text-center text-sm">
            <span class="text-gray-400" id="toggle-text">Don't have an account?</span>
            <button id="toggle-auth" class="text-white font-bold hover:underline ml-1">Register</button>
          </div>
        </div>
      </div>
    </div>
    </div>
  `
  return page
}

export function initializeAuthPage() {
  const form = document.getElementById('auth-form') as HTMLFormElement
  const submitBtn = document.getElementById('submit-btn') as HTMLButtonElement
  const googleBtn = document.getElementById('google-btn') as HTMLButtonElement
  const submitText = document.getElementById('submit-text') as HTMLElement
  const loadingSpinner = document.getElementById('loading-spinner') as HTMLElement

  // ... (existing variable declarations) ...
  const toggleBtn = document.getElementById('toggle-auth') as HTMLButtonElement
  const title = document.getElementById('auth-title') as HTMLElement
  const subtitle = document.getElementById('auth-subtitle') as HTMLElement
  const usernameField = document.getElementById('username-field') as HTMLElement
  const confirmPasswordField = document.getElementById('confirm-password-field') as HTMLElement
  const passwordRequirements = document.getElementById('password-requirements') as HTMLElement
  const errorBox = document.getElementById('auth-error') as HTMLElement
  const errorText = document.getElementById('auth-error-text') as HTMLElement
  const toggleText = document.getElementById('toggle-text') as HTMLElement
  const emailLabel = document.getElementById('email-label') as HTMLElement
  const emailInput = document.getElementById('email') as HTMLInputElement

  let isLogin = true

  // Validation Regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

  function showError(msg: string) {
    errorText.textContent = msg
    errorBox.classList.remove('hidden')
    errorBox.classList.add('animate-shake')
    setTimeout(() => errorBox.classList.remove('animate-shake'), 500)
  }

  function hideError() {
    errorBox.classList.add('hidden')
  }

  function toggleMode() {
    isLogin = !isLogin
    hideError()
    form.reset()

    if (isLogin) {
      title.textContent = 'Welcome Back'
      subtitle.textContent = 'Enter your credentials to access your library'
      submitText.textContent = 'Login'
      toggleText.textContent = "Don't have an account?"
      toggleBtn.textContent = 'Register'
      emailLabel.textContent = 'Email or Username'
      emailInput.placeholder = 'name@example.com or username'
      usernameField.classList.add('hidden')
      confirmPasswordField.classList.add('hidden')
      passwordRequirements.classList.add('hidden')
    } else {
      title.textContent = 'Create Account'
      subtitle.textContent = 'Join the Nexus Games community'
      submitText.textContent = 'Create Account'
      toggleText.textContent = 'Already have an account?'
      toggleBtn.textContent = 'Login'
      emailLabel.textContent = 'Email'
      emailInput.placeholder = 'name@example.com'
      usernameField.classList.remove('hidden')
      confirmPasswordField.classList.remove('hidden')
      passwordRequirements.classList.remove('hidden')
    }
  }

  // Google Sign In Logic
  googleBtn.addEventListener('click', async () => {
    hideError()

    // Strict ReCAPTCHA Check
    const recaptchaResponse = (window as any).grecaptcha?.getResponse()
    if (!recaptchaResponse || recaptchaResponse.length === 0) {
      showError('Please solve the captcha first')
      return
    }

    try {
      const provider = new GoogleAuthProvider()
      const result = await signInWithPopup(auth, provider)
      const user = result.user

      // Check if user exists in Firestore
      const userDocRef = doc(db, 'users', user.uid)
      const userDoc = await getDoc(userDocRef)

      if (isLogin) {
        // LOGIN FLOW
        if (!userDoc.exists()) {
          // Determine if it was a new user (via metadata) or just missing doc
          // If it's a new auth user, allow deleting
          await signOut(auth)
          // If the user was just created by this popup, we should arguably delete it to keep auth clean
          // But signOut is safer than deleteUser() which requires re-auth sometimes. 
          // For now, just sign out and show error.
          // Optionally: await user.delete()

          showError('Account not registered. Please sign up first.')
          return
        }
        // User exists, proceed
        playSuccessAnimation()
      } else {
        // REGISTER FLOW
        if (!userDoc.exists()) {
          // Create user doc
          await setDoc(userDocRef, {
            username: user.displayName || 'Google User',
            lowerCaseUsername: (user.displayName || 'googleuser').toLowerCase().replace(/\s/g, ''),
            email: user.email,
            createdAt: new Date().toISOString(),
            avatarBase64: user.photoURL // Sync initial avatar
          })
        }
        playSuccessAnimation()
      }

    } catch (error: any) {
      console.error('Google Sign In Error:', error)
      if (error.code === 'auth/popup-closed-by-user') return
      showError(error.message)
    }
  });


  // ReCAPTCHA Callbacks
  (window as any).onCaptchaSolved = () => {
    // Only visual update
    submitBtn.disabled = false
    submitBtn.classList.remove('bg-nexus-gray-light', 'text-gray-500', 'cursor-not-allowed')
    submitBtn.classList.add('bg-white', 'text-black', 'hover:bg-gray-200', 'active:scale-95')
  }

  (window as any).onCaptchaExpired = () => {
    submitBtn.disabled = true
    submitBtn.classList.add('bg-nexus-gray-light', 'text-gray-500', 'cursor-not-allowed')
    submitBtn.classList.remove('bg-white', 'text-black', 'hover:bg-gray-200', 'active:scale-95')
  }
  // ...
  // ReCAPTCHA Render Logic
  const renderCaptcha = () => {
    const container = document.getElementById('recaptcha-container')
    const hasChild = container?.hasChildNodes() // check if already rendered

    if (container && !hasChild && (window as any).grecaptcha && (window as any).grecaptcha.render) {
      try {
        (window as any).grecaptcha.render('recaptcha-container', {
          'sitekey': '6LewiFwsAAAAAKYLbPGMtzLh9v2YYk63h0Mpzg0r',
          'callback': 'onCaptchaSolved',
          'expired-callback': 'onCaptchaExpired',
          'theme': 'dark'
        })
      } catch (e) {
        console.error('ReCAPTCHA render error:', e)
      }
    }
  }

  // Attempt render
  setTimeout(renderCaptcha, 100)
  setTimeout(renderCaptcha, 1000)

  toggleBtn.addEventListener('click', (e) => {
    e.preventDefault()
    toggleMode()
    // Reset Captcha on toggle (if grecaptcha exists)
    if ((window as any).grecaptcha) {
      (window as any).grecaptcha.reset();
      (window as any).onCaptchaExpired()
    }
  })

  // Real-time validation for password strength
  const passwordInput = document.getElementById('password') as HTMLInputElement
  passwordInput.addEventListener('input', () => {
    if (!isLogin) {
      if (passwordRegex.test(passwordInput.value)) {
        passwordRequirements.classList.remove('text-red-500', 'text-gray-500')
        passwordRequirements.classList.add('text-green-500')
      } else {
        passwordRequirements.classList.remove('text-green-500', 'text-gray-500')
        passwordRequirements.classList.add('text-red-500')
      }
    }
  })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    hideError()

    // Strict ReCAPTCHA Logic
    const recaptchaResponse = (window as any).grecaptcha?.getResponse()
    if (!recaptchaResponse || recaptchaResponse.length === 0) {
      showError('Please solve the captcha to verify you are human')
      return
    }

    const emailOrUser = (document.getElementById('email') as HTMLInputElement).value
    // ...
    const password = (document.getElementById('password') as HTMLInputElement).value
    const usernameInput = document.getElementById('username') as HTMLInputElement
    const confirmPasswordInput = document.getElementById('confirm-password') as HTMLInputElement

    // Process Auth
    submitBtn.disabled = true
    submitText.classList.add('hidden')
    loadingSpinner.classList.remove('hidden')

    try {
      if (isLogin) {
        // LOGIN FLOW
        let emailToUse = emailOrUser

        // If input doesn't look like an email, assume it's a username
        if (!emailOrUser.includes('@')) {
          const usersRef = collection(db, 'users')
          const q = query(usersRef, where('lowerCaseUsername', '==', emailOrUser.toLowerCase()))
          const querySnapshot = await getDocs(q)

          if (querySnapshot.empty) {
            throw new Error('Username not found')
          }
          // Get email from user doc
          emailToUse = querySnapshot.docs[0].data().email
        }

        await signInWithEmailAndPassword(auth, emailToUse, password)
        playSuccessAnimation()
      } else {
        // REGISTER FLOW
        const username = usernameInput.value
        const email = emailOrUser

        // Validation
        if (!emailRegex.test(email)) throw new Error('Invalid email format')
        if (username.length < 3) throw new Error('Username must be at least 3 characters')
        if (!passwordRegex.test(password)) throw new Error('Weak password')
        if (password !== confirmPasswordInput.value) throw new Error('Passwords do not match')

        // Check username uniqueness
        const usersRef = collection(db, 'users')
        const q = query(usersRef, where('lowerCaseUsername', '==', username.toLowerCase()))
        const querySnapshot = await getDocs(q)

        if (!querySnapshot.empty) {
          throw new Error('Username already taken')
        }

        // Create Auth User
        const userCredential = await createUserWithEmailAndPassword(auth, email, password)

        // Save User Profile to Firestore
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          username: username,
          lowerCaseUsername: username.toLowerCase(),
          email: email,
          createdAt: new Date().toISOString()
        })

        // Update Auth Profile
        await updateProfile(userCredential.user, {
          displayName: username
        })

        playSuccessAnimation()
      }
    } catch (error: any) {
      console.error(error)
      let msg = error.message
      if (msg.includes('auth/')) msg = msg.replace('Firebase: ', '').replace('auth/', '')
      showError(msg)

      submitBtn.disabled = false
      submitText.classList.remove('hidden')
      loadingSpinner.classList.add('hidden')
    }
  })

  function playSuccessAnimation() {
    const successContainer = document.getElementById('auth-success-container')
    const animationContainer = document.getElementById('success-animation')

    if (successContainer && animationContainer) {
      successContainer.classList.remove('hidden')

      const anim = lottie.loadAnimation({
        container: animationContainer,
        renderer: 'svg',
        loop: false,
        autoplay: true,
        path: '/animations/success.json'
      })

      anim.addEventListener('complete', () => {
        setTimeout(() => {
          document.dispatchEvent(new CustomEvent('auth-success'))
        }, 500)
      })
    }
  }
}
