<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faCheck,
  faCloudSun,
  faListCheck,
  faArrowRightFromBracket,
  faSun,
} from '@fortawesome/free-solid-svg-icons'
import { auth } from '@/firebase'

const router = useRouter()
const user = ref(auth.currentUser)
const signingOut = ref(false)
const errorMessage = ref('')
const displayName = computed(
  () => user.value?.displayName || user.value?.email?.split('@')[0] || 'Your workspace',
)
const initials = computed(() =>
  displayName.value
    .split(' ')
    .slice(0, 2)
    .map((name) => name[0])
    .join('')
    .toUpperCase(),
)
const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
  user.value = currentUser
})
onUnmounted(unsubscribe)

async function logout() {
  if (signingOut.value) return
  signingOut.value = true
  errorMessage.value = ''
  try {
    await signOut(auth)
    localStorage.removeItem('user')
    await router.replace('/login')
  } catch {
    errorMessage.value = 'Could not sign out. Please try again.'
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <aside class="sidebar" aria-label="Workspace navigation">
    <RouterLink to="/home" class="brand" aria-label="Daylight home">
      <span class="brand-mark"><FontAwesomeIcon :icon="faCheck" /></span>
      <span class="brand-name">daylight<span class="brand-period">.</span></span>
    </RouterLink>

    <p class="nav-heading">Your workspace</p>
    <nav class="nav-links" aria-label="Main navigation">
      <RouterLink to="/home" class="nav-link" active-class="is-active" title="My tasks">
        <FontAwesomeIcon :icon="faListCheck" /><span>My tasks</span>
      </RouterLink>
      <RouterLink to="/weather" class="nav-link" active-class="is-active" title="Weather">
        <FontAwesomeIcon :icon="faCloudSun" /><span>Weather</span>
      </RouterLink>
      <button type="button" class="nav-link mobile-logout" :disabled="signingOut" @click="logout">
        <FontAwesomeIcon :icon="faArrowRightFromBracket" /><span>{{
          signingOut ? 'Signing out' : 'Sign out'
        }}</span>
      </button>
    </nav>

    <div class="sidebar-bottom">
      <div class="gentle-reminder">
        <FontAwesomeIcon :icon="faSun" class="reminder-sun" />
        <p>A little progress.<br />A brighter day.</p>
        <span>Make room for what matters.</span>
      </div>
      <div class="profile">
        <span class="profile-avatar" aria-hidden="true">{{ initials }}</span>
        <div class="profile-details">
          <strong>{{ displayName }}</strong
          ><span>Personal workspace</span>
        </div>
        <button
          class="icon-button logout-button"
          type="button"
          :disabled="signingOut"
          aria-label="Sign out"
          title="Sign out"
          @click="logout"
        >
          <span v-if="signingOut" class="spinner" aria-hidden="true"></span>
          <FontAwesomeIcon v-else :icon="faArrowRightFromBracket" />
        </button>
      </div>
    </div>
    <p v-if="errorMessage" class="signout-error" role="alert">{{ errorMessage }}</p>
  </aside>
</template>

<style scoped>
.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 30;
  width: 232px;
  padding: 34px 20px 22px;
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
  color: var(--color-ink);
  text-decoration: none;
}
.brand-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  background: var(--color-accent);
  border-radius: 11px;
  color: white;
  transform: rotate(-6deg);
}
.brand-mark svg {
  transform: rotate(6deg);
  font-size: 19px;
}
.brand-name {
  font-family: 'Manrope', sans-serif;
  font-size: 1.65rem;
  font-weight: 800;
  letter-spacing: -1.3px;
}
.brand-period {
  color: var(--color-accent);
}
.nav-heading {
  margin: 58px 12px 16px;
  color: var(--color-muted);
  text-transform: uppercase;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 1.5px;
}
.nav-links {
  display: grid;
  gap: 8px;
}
.nav-link {
  display: flex;
  align-items: center;
  gap: 13px;
  min-height: 48px;
  padding: 12px 15px;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--color-muted);
  font-size: 0.9375rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    color 0.2s,
    background 0.2s,
    transform 0.2s;
}
.nav-link svg {
  width: 18px;
  font-size: 18px;
}
.nav-link:hover {
  color: var(--color-primary);
  background: #f3f6f3;
  transform: translateX(2px);
}
.nav-link.is-active {
  color: var(--color-primary);
  background: #e9f0eb;
  font-weight: 700;
}
.sidebar-bottom {
  margin-top: auto;
  padding-top: 36px;
}
.gentle-reminder {
  padding: 22px 18px;
  border-radius: 17px;
  color: white;
  background: var(--color-primary);
  overflow: hidden;
  position: relative;
}
.gentle-reminder::after {
  content: '';
  position: absolute;
  width: 130px;
  height: 130px;
  border: 1px solid #ffffff12;
  border-radius: 50%;
  right: -70px;
  top: 12px;
  box-shadow:
    0 0 0 23px #ffffff05,
    0 0 0 46px #ffffff04;
}
.reminder-sun {
  color: #edaa80;
  font-size: 26px;
  margin-bottom: 20px;
}
.gentle-reminder p {
  font-family: 'Manrope', sans-serif;
  font-weight: 600;
  font-size: 1rem;
  line-height: 1.55;
  margin: 0 0 9px;
}
.gentle-reminder > span {
  color: #b7cec4;
  font-size: 0.75rem;
  line-height: 1.6;
  display: block;
}
.profile {
  display: flex;
  align-items: center;
  gap: 9px;
  border-top: 1px solid var(--color-border);
  margin-top: 26px;
  padding-top: 20px;
}
.profile-avatar {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #f6e3d8;
  color: #875740;
  font-size: 0.75rem;
  font-weight: 700;
}
.profile-details {
  display: grid;
  gap: 3px;
  min-width: 0;
  flex: 1;
}
.profile-details strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  font-weight: 600;
}
.profile-details > span {
  font-size: 0.75rem;
  color: var(--color-muted);
}
.logout-button {
  flex-shrink: 0;
  width: 36px;
  height: 40px;
  color: var(--color-muted);
}
.mobile-logout {
  display: none;
}
.signout-error {
  font-size: 0.8125rem;
  color: #ad3d35;
  margin-top: 12px;
}
@media (min-width: 701px) and (max-width: 1050px) {
  .sidebar {
    width: 84px;
    padding: 28px 12px 20px;
    align-items: center;
  }
  .brand {
    padding: 0;
  }
  .brand-name,
  .nav-heading,
  .nav-link span,
  .gentle-reminder,
  .profile-avatar,
  .profile-details {
    display: none;
  }
  .nav-links {
    margin-top: 48px;
    width: 100%;
  }
  .nav-link {
    justify-content: center;
    padding: 12px;
    min-height: 48px;
  }
  .sidebar-bottom {
    width: 100%;
  }
  .profile {
    justify-content: center;
  }
  .signout-error {
    position: absolute;
    left: 80px;
    bottom: 20px;
    width: 180px;
    padding: 12px;
    border: 1px solid #f0c9c5;
    border-radius: 8px;
    background: white;
  }
}
@media (max-width: 700px) {
  .sidebar {
    inset: auto 0 0;
    width: 100%;
    padding: 8px 14px max(8px, env(safe-area-inset-bottom));
    border-right: 0;
    border-top: 1px solid var(--color-border);
    background: #ffffffed;
    backdrop-filter: blur(16px);
  }
  .brand,
  .nav-heading,
  .sidebar-bottom {
    display: none;
  }
  .nav-links {
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
  .nav-link {
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    padding: 8px 6px;
    font-size: 0.875rem;
    min-height: 54px;
  }
  .nav-link:hover {
    transform: none;
  }
  .nav-link svg {
    font-size: 18px;
  }
  .mobile-logout {
    display: flex;
  }
  .signout-error {
    position: absolute;
    bottom: 78px;
    left: 16px;
    right: 16px;
    padding: 12px 16px;
    border-radius: 10px;
    background: #fff0ed;
  }
}
</style>
