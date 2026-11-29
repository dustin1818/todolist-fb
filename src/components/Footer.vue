<script setup>
defineOptions({ name: 'AppFooter' })
</script>

<template>
  <footer class="app-footer">
    <span>A little more focus. A little more daylight.</span>
    <!-- <a
      href="https://dribbble.com/shots/23472405-Streamline-Mobile-App-Design"
      target="_blank"
      rel="noopener noreferrer"
      >Original design inspiration</a
    > -->
  </footer>
</template>

<style scoped>
.app-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 28px 0 4px;
  color: var(--color-muted);
  font-size: 0.75rem;
  line-height: 1.5;
}
.app-footer a {
  color: var(--color-muted);
  text-decoration-color: #c2ccc4;
  text-underline-offset: 3px;
}
.app-footer a:hover {
  color: var(--color-primary);
}
@media (max-width: 700px) {
  .app-footer {
    justify-content: center;
    text-align: center;
  }
}
</style>
