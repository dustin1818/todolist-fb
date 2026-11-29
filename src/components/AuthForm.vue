<script setup>
import { reactive, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import {
  createUserWithEmailAndPassword,
  GithubAuthProvider,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faEye, faEyeSlash, faLock, faSun } from '@fortawesome/free-solid-svg-icons'
import { auth } from '@/firebase'

const props = defineProps({ signup: Boolean })
const router = useRouter()
const form = reactive({ name: '', email: '', password: '' })
const emailInput = ref(null)
const showPassword = ref(false)
const pending = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const createdUser = shallowRef(null)

const authErrors = {
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/invalid-credential': 'That email and password do not match. Please try again.',
  'auth/user-not-found': 'That email and password do not match. Please try again.',
  'auth/wrong-password': 'That email and password do not match. Please try again.',
  'auth/email-already-in-use': 'An account already uses this email. Try signing in instead.',
  'auth/weak-password': 'Choose a stronger password with at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'We could not connect. Check your connection and try again.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed. Try again when you are ready.',
  'auth/cancelled-popup-request': 'Sign-in was interrupted. Please try again.',
  'auth/account-exists-with-different-credential':
    'This email already uses another sign-in method. Please use that method.',
  'auth/user-disabled': 'This account has been disabled. Please contact the app owner.',
  'auth/unauthorized-domain':
    'Sign-in is not enabled on this address. Please contact the app owner.',
  'auth/operation-not-allowed':
    'This sign-in method is not available right now. Please try another method.',
}

function clearMessages() {
  errorMessage.value = ''
  successMessage.value = ''
}

async function openWorkspace(user) {
  // Firebase owns the session. This small cache contains no authentication tokens.
  try {
    localStorage.setItem(
      'user',
      JSON.stringify({ uid: user.uid, displayName: user.displayName, email: user.email }),
    )
  } catch {
    // Storage may be unavailable in private browsing; the Firebase session still works.
  }
  await router.replace('/home')
}

async function submitForm() {
  if (pending.value) return
  clearMessages()
  if (props.signup && !form.name.trim()) {
    errorMessage.value = 'Please enter your name.'
    return
  }
  pending.value = 'email'
  try {
    let user
    if (props.signup) {
      // Keep the created account if saving the name fails, so retry never creates it twice.
      if (!createdUser.value) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          form.email.trim(),
          form.password,
        )
        createdUser.value = credential.user
      }
      await updateProfile(createdUser.value, { displayName: form.name.trim() })
      user = createdUser.value
    } else {
      const credential = await signInWithEmailAndPassword(auth, form.email.trim(), form.password)
      user = credential.user
    }
    await openWorkspace(user)
  } catch (error) {
    errorMessage.value = createdUser.value
      ? 'Your account is ready, but we could not save your name. Please try again to finish.'
      : authErrors[error.code] || 'Something went wrong. Please try again in a moment.'
  } finally {
    pending.value = ''
  }
}

async function signInWithProvider(providerName) {
  if (pending.value) return
  clearMessages()
  pending.value = providerName
  const provider = providerName === 'google' ? new GoogleAuthProvider() : new GithubAuthProvider()
  try {
    const { user } = await signInWithPopup(auth, provider)
    await openWorkspace(user)
  } catch (error) {
    errorMessage.value = authErrors[error.code] || 'We could not sign you in. Please try again.'
  } finally {
    pending.value = ''
  }
}

async function resetPassword() {
  if (pending.value) return
  clearMessages()
  if (!emailInput.value.reportValidity()) return
  pending.value = 'reset'
  try {
    await sendPasswordResetEmail(auth, form.email.trim())
    successMessage.value =
      'If an account uses this email, you will receive a password reset link. Check your inbox.'
  } catch (error) {
    errorMessage.value =
      authErrors[error.code] || 'We could not send the reset email. Please try again.'
  } finally {
    pending.value = ''
  }
}
</script>

<template>
  <div class="auth-form">
    <div class="form-sun" aria-hidden="true"><FontAwesomeIcon :icon="faSun" /></div>
    <p class="eyebrow auth-eyebrow">{{ signup ? 'YOUR NEXT CHAPTER' : 'YOUR SPACE TO FOCUS' }}</p>
    <h1>{{ signup ? 'Good days start here.' : 'Welcome back.' }}</h1>
    <p class="form-description">
      {{
        signup
          ? 'A clear mind starts with a little space. Create yours.'
          : 'A new day, a fresh perspective. Let’s make it yours.'
      }}
    </p>

    <form @submit.prevent="submitForm" :aria-busy="Boolean(pending)">
      <div v-if="signup" class="field">
        <label for="auth-name">Your name</label>
        <input
          id="auth-name"
          v-model="form.name"
          type="text"
          placeholder="What should we call you?"
          autocomplete="name"
          maxlength="100"
          required
          :disabled="Boolean(pending)"
        />
      </div>
      <div class="field">
        <label for="auth-email">Email address</label>
        <input
          id="auth-email"
          ref="emailInput"
          v-model="form.email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          required
          :disabled="Boolean(pending) || Boolean(createdUser)"
        />
      </div>
      <div class="field">
        <div class="password-label">
          <label for="auth-password">Password</label>
          <button
            v-if="!signup"
            class="text-button"
            type="button"
            :disabled="Boolean(pending)"
            @click="resetPassword"
          >
            {{ pending === 'reset' ? 'Sending link…' : 'Forgot password?' }}
          </button>
        </div>
        <div class="password-input">
          <input
            id="auth-password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            :placeholder="signup ? 'At least 6 characters' : 'Enter your password'"
            :autocomplete="signup ? 'new-password' : 'current-password'"
            :minlength="signup ? 6 : undefined"
            required
            :disabled="Boolean(pending) || Boolean(createdUser)"
          />
          <button
            class="password-toggle"
            type="button"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            <FontAwesomeIcon :icon="showPassword ? faEyeSlash : faEye" />
          </button>
        </div>
        <p v-if="signup" class="field-hint">A longer password keeps your space more secure.</p>
      </div>

      <div class="auth-messages" aria-live="polite" aria-atomic="true">
        <p v-if="errorMessage" class="form-message error" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" class="form-message success" role="status">{{ successMessage }}</p>
      </div>

      <button
        class="button button-primary submit-button"
        type="submit"
        :disabled="Boolean(pending)"
      >
        <span v-if="pending === 'email'" class="spinner" aria-hidden="true"></span>
        {{
          pending === 'email'
            ? signup
              ? 'Creating your space…'
              : 'Signing you in…'
            : signup
              ? 'Create your account'
              : 'Sign in'
        }}
      </button>
    </form>

    <div class="auth-divider"><span>or continue with</span></div>
    <div class="social-buttons">
      <button
        class="button button-secondary social-button"
        type="button"
        :disabled="Boolean(pending)"
        @click="signInWithProvider('google')"
      >
        <span v-if="pending === 'google'" class="spinner" aria-hidden="true"></span>
        <img v-else src="../assets/search.png" alt="" width="20" height="20" /> Google
      </button>
      <button
        class="button button-secondary social-button"
        type="button"
        :disabled="Boolean(pending)"
        @click="signInWithProvider('github')"
      >
        <span v-if="pending === 'github'" class="spinner" aria-hidden="true"></span>
        <img v-else src="../assets/github-logo.png" alt="" width="20" height="20" /> GitHub
      </button>
    </div>
    <p class="auth-reassurance">
      <FontAwesomeIcon :icon="faLock" aria-hidden="true" /> Your plans. Your own little space.
    </p>
  </div>
</template>

<style scoped>
.auth-form {
  animation: form-arrive 550ms ease both;
}
.form-sun {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  margin-bottom: 25px;
  border-radius: 15px;
  background: #fcf0e8;
  color: #bd624c;
  font-size: 1.4rem;
}
.auth-eyebrow {
  color: #718078;
  margin-bottom: 10px;
  font-size: 0.7rem;
  letter-spacing: 1.8px;
}
.auth-form h1 {
  margin: 0 0 13px;
  font-family: 'Manrope', sans-serif;
  font-size: clamp(1.8rem, 2.5vw, 2.4rem);
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -1.25px;
  color: #21352f;
}
.form-description {
  margin-bottom: 31px;
  color: #718078;
  font-size: 1rem;
  line-height: 1.7;
}
form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.field label {
  color: #34483f;
  font-size: 0.875rem;
  font-weight: 600;
}
.field input {
  width: 100%;
  height: 50px;
  border: 1px solid #dce3dc;
  border-radius: 10px;
  padding: 12px 15px;
  background: #fff;
  color: #21352f;
  font: inherit;
  font-size: 1rem;
  transition:
    border-color 180ms,
    box-shadow 180ms;
}
.field input::placeholder {
  color: #89958d;
  font-size: 0.9rem;
}
.field input:focus {
  border-color: #3e7461;
  outline: none;
  box-shadow: 0 0 0 3px #edf3ed;
}
.field input:disabled {
  background: #f7f9f6;
  color: #718078;
}
.password-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.text-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: #38604e;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.text-button:hover {
  text-decoration: underline;
}
.password-input {
  position: relative;
}
.password-input input {
  padding-right: 50px;
}
.password-toggle {
  position: absolute;
  top: 3px;
  right: 3px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #718078;
  cursor: pointer;
}
.password-toggle:hover {
  background: #f3f6f1;
  color: #173f35;
}
.field-hint {
  color: #718078;
  font-size: 0.75rem;
  line-height: 1.5;
}
.auth-messages:empty {
  display: none;
}
.submit-button {
  width: 100%;
  min-height: 50px;
  margin-top: 4px;
  font-size: 0.9rem;
}
.auth-divider {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 26px 0 20px;
  color: #718078;
  font-size: 0.8rem;
}
.auth-divider::before,
.auth-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e6ebe4;
}
.social-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.social-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  font-size: 0.875rem;
}
.social-button img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}
.auth-reassurance {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 24px;
  color: #718078;
  font-size: 0.75rem;
}
.auth-reassurance svg {
  font-size: 0.65rem;
}
@keyframes form-arrive {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 760px) {
  .form-sun {
    display: none;
  }
  .auth-form h1 {
    font-size: 1.9rem;
  }
  .form-description {
    margin-bottom: 25px;
    font-size: 1rem;
  }
  form {
    gap: 18px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .auth-form {
    animation: none;
  }
}
</style>
