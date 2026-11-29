<script setup>
import SideNav from '@/components/SideNav.vue'
import Header from '@/components/Header.vue'

defineProps({ title: { type: String, default: 'My workspace' } })
</script>

<template>
  <div class="workspace-shell">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <SideNav />
    <div class="workspace-main">
      <Header :title="title" />
      <main id="main-content" class="workspace-content" tabindex="-1"><slot /></main>
    </div>
  </div>
</template>

<style scoped>
.workspace-shell {
  min-height: 100dvh;
  background: var(--color-background);
}
.workspace-main {
  margin-left: 232px;
  min-width: 0;
}
.workspace-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 40px;
  outline: none;
}
.skip-link {
  position: fixed;
  top: 12px;
  left: 50%;
  z-index: 100;
  padding: 12px 20px;
  background: var(--color-primary);
  color: white;
  border-radius: 8px;
  transform: translate(-50%, -160%);
  transition: transform 0.2s;
}
.skip-link:focus {
  transform: translate(-50%, 0);
}
@media (max-width: 1050px) {
  .workspace-main {
    margin-left: 84px;
  }
  .workspace-content {
    padding: 28px;
  }
}
@media (max-width: 700px) {
  .workspace-main {
    margin-left: 0;
  }
  .workspace-content {
    padding: 28px 20px calc(100px + env(safe-area-inset-bottom));
  }
}
</style>
