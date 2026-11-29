<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { onAuthStateChanged } from 'firebase/auth'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCalendarDays, faCheck } from '@fortawesome/free-solid-svg-icons'
import { auth } from '@/firebase'

defineOptions({ name: 'WorkspaceHeader' })
defineProps({ title: { type: String, default: 'My workspace' } })
const user = ref(auth.currentUser)
const name = computed(() => user.value?.displayName || user.value?.email?.split('@')[0] || 'You')
const initials = computed(() =>
  name.value
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase(),
)
const today = new Date().toLocaleDateString(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})
const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
  user.value = currentUser
})
onUnmounted(unsubscribe)
</script>

<template>
  <header class="workspace-header">
    <span class="page-title">{{ title }}</span>
    <RouterLink to="/home" class="mobile-brand" aria-label="Daylight home"
      ><span><FontAwesomeIcon :icon="faCheck" /></span>daylight.</RouterLink
    >
    <div class="header-details">
      <span class="header-date"><FontAwesomeIcon :icon="faCalendarDays" />{{ today }}</span>
      <span class="header-avatar" :title="name" :aria-label="'Signed in as ' + name">{{
        initials
      }}</span>
    </div>
  </header>
</template>

<style scoped>
.workspace-header {
  min-height: 88px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 40px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}
.page-title {
  font-size: 0.9375rem;
  font-weight: 600;
}
.header-details {
  display: flex;
  align-items: center;
  gap: 24px;
}
.header-date {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--color-muted);
  font-size: 0.875rem;
}
.header-date svg {
  font-size: 15px;
}
.header-avatar {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f6e3d8;
  color: #875740;
  font-size: 0.75rem;
  font-weight: 700;
}
.mobile-brand {
  display: none;
}
@media (max-width: 1050px) {
  .workspace-header {
    padding: 20px 28px;
  }
}
@media (max-width: 700px) {
  .workspace-header {
    min-height: 74px;
    padding: 16px 20px;
  }
  .page-title,
  .header-date {
    display: none;
  }
  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--color-ink);
    font-family: 'Manrope', sans-serif;
    font-size: 1.35rem;
    font-weight: 800;
    letter-spacing: -1px;
    text-decoration: none;
  }
  .mobile-brand span {
    display: grid;
    place-items: center;
    background: var(--color-accent);
    color: white;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    font-size: 16px;
    transform: rotate(-6deg);
  }
  .mobile-brand svg {
    transform: rotate(6deg);
  }
}
</style>
