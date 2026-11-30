<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ total: number; completed: number; available: boolean }>()
const percentage = computed(() =>
  props.total ? Math.round((100 * props.completed) / props.total) : 0,
)
</script>

<template>
  <section class="overview" aria-labelledby="overview-title">
    <div class="sunrise" aria-hidden="true"><i></i></div>
    <div class="summary">
      <h2 id="overview-title">Task overview</h2>
      <dl>
        <div>
          <dt>Total tasks</dt>
          <dd>{{ available ? total : '—' }}</dd>
        </div>
        <div>
          <dt>In progress</dt>
          <dd>{{ available ? total - completed : '—' }}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{{ available ? completed : '—' }}</dd>
        </div>
      </dl>
      <div v-if="available" class="completion">
        <span>{{ percentage }}% complete</span>
        <progress :value="completed" :max="total || 1" aria-label="Task completion"></progress>
      </div>
    </div>
  </section>
</template>

<style scoped>
.overview {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  margin-bottom: 26px;
  padding: clamp(22px, 3vw, 38px);
  border-radius: 22px;
  background: var(--color-primary);
  color: white;
  animation: rise-in 0.45s both;
}
.summary {
  width: min(66%, 550px);
}
h2 {
  font-size: 1rem;
  font-weight: 550;
  color: #d4e0d5;
}
dl {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin: 20px 0;
}
dl div {
  display: flex;
  flex-direction: column-reverse;
  gap: 4px;
}
dt,
.completion span {
  font-size: 0.8125rem;
  color: #d4e0d5;
}
dd {
  margin: 0;
  font-size: clamp(1.8rem, 4vw, 3rem);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.completion {
  display: flex;
  align-items: center;
  gap: 14px;
}
.completion span {
  white-space: nowrap;
}
progress {
  appearance: none;
  flex: 1;
  min-width: 0;
  height: 5px;
  border: 0;
  border-radius: 8px;
  overflow: hidden;
  background: #42665b;
  color: #f4a18b;
}
progress::-webkit-progress-bar {
  background: #42665b;
}
progress::-webkit-progress-value {
  background: #f4a18b;
  transition: width 0.4s ease;
}
progress::-moz-progress-bar {
  background: #f4a18b;
}
.sunrise {
  z-index: -1;
  position: absolute;
  right: -30px;
  top: 50%;
  transform: translateY(-50%) rotate(-15deg);
  width: 32%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid #ffffff29;
  display: grid;
  place-items: center;
}
.sunrise::before,
.sunrise::after {
  content: '';
  position: absolute;
  inset: 11%;
  border: 1px solid #ffffff29;
  border-radius: 50%;
}
.sunrise::after {
  inset: -13%;
}
.sunrise i {
  width: 56%;
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    linear-gradient(165deg, #f6bb94, #ea967b 55%, transparent 55%),
    repeating-linear-gradient(0deg, #e7a486 0 4px, transparent 4px 7px);
  animation: sunrise-in 0.7s both;
}
@keyframes sunrise-in {
  from {
    opacity: 0;
    transform: translateY(10%);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 700px) {
  .summary {
    width: 100%;
  }
  .sunrise {
    top: 0;
    right: -15px;
    width: 100px;
    opacity: 0.55;
  }
}
</style>
