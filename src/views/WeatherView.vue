<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faCloud,
  faCloudRain,
  faCloudSun,
  faDroplet,
  faLocationDot,
  faMagnifyingGlass,
  faSnowflake,
  faSun,
  faWind,
} from '@fortawesome/free-solid-svg-icons'
import axios from 'axios'
import AppShell from '@/components/AppShell.vue'
import Footer from '@/components/Footer.vue'

const location = ref('Makati, PH')
const weather = ref(null)
const loading = ref(false)
const errorMessage = ref('')
let requestController

const conditionIcon = computed(() => {
  const condition = weather.value?.weather?.[0]?.main
  if (condition === 'Clear') return faSun
  if (condition === 'Snow') return faSnowflake
  if (['Rain', 'Drizzle', 'Thunderstorm'].includes(condition)) return faCloudRain
  if (['Mist', 'Fog', 'Haze', 'Smoke', 'Dust'].includes(condition)) return faCloud
  return faCloudSun
})
const temperature = computed(() => Math.round(weather.value?.main?.temp ?? 0))
const windSpeed = computed(() => Math.round((weather.value?.wind?.speed ?? 0) * 3.6))
const observationTime = computed(() =>
  weather.value?.dt
    ? new Date(weather.value.dt * 1000).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '',
)

async function fetchWeather() {
  if (!location.value.trim() || loading.value) return
  loading.value = true
  errorMessage.value = ''
  requestController = new AbortController()
  try {
    const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
      params: {
        q: location.value.trim(),
        appid: import.meta.env.VITE_OPENWEATHER_API_KEY || 'c76dede2f64e7d13028ccbccd9f193e4',
        units: 'metric',
      },
      signal: requestController.signal,
      timeout: 12000,
    })
    weather.value = response.data
  } catch (error) {
    if (axios.isCancel(error)) return
    errorMessage.value =
      error.response?.status === 404
        ? 'We couldn’t find that city. Try a city name and country code, like Makati, PH.'
        : 'Weather is unavailable right now. Please try again in a moment.'
  } finally {
    loading.value = false
  }
}

onMounted(fetchWeather)
onUnmounted(() => requestController?.abort())
</script>

<template>
  <AppShell title="Weather">
    <div class="weather-heading">
      <div>
        <p class="eyebrow">A little perspective</p>
        <h1>A look outside.</h1>
        <p class="weather-intro">A brighter plan starts with knowing what the day holds.</p>
      </div>
      <span class="weather-heading-icon" aria-hidden="true"
        ><FontAwesomeIcon :icon="faCloudSun"
      /></span>
    </div>

    <form class="location-search" @submit.prevent="fetchWeather">
      <div class="field location-field">
        <label for="weather-location">Find your city</label>
        <div class="search-input-wrap">
          <FontAwesomeIcon :icon="faMagnifyingGlass" aria-hidden="true" />
          <input
            id="weather-location"
            v-model="location"
            name="city"
            type="text"
            required
            maxlength="100"
            placeholder="City, country code"
            autocomplete="address-level2"
            :disabled="loading"
            aria-describedby="location-hint"
          />
        </div>
        <p id="location-hint">Try Makati, PH or Tokyo, JP.</p>
      </div>
      <button type="submit" class="button button-primary" :disabled="loading || !location.trim()">
        <span v-if="loading" class="spinner" aria-hidden="true"></span
        >{{ loading ? 'Checking weather' : 'Check weather' }}
      </button>
    </form>
    <p v-if="errorMessage" class="form-message error weather-error" role="alert">
      {{ errorMessage }}
    </p>

    <div v-if="loading && !weather" class="weather-loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      <p>Looking out the window…</p>
    </div>
    <Transition name="weather-reveal" mode="out-in">
      <div v-if="weather" :key="weather.id" class="weather-grid" :aria-busy="loading">
        <section class="weather-card" aria-label="Current weather">
          <div class="weather-card-top">
            <span class="current-label">Current conditions</span>
            <span class="location-name"
              ><FontAwesomeIcon :icon="faLocationDot" />{{ weather.name }},
              {{ weather.sys?.country }}</span
            >
          </div>
          <div class="weather-main">
            <div>
              <p class="temperature">{{ temperature }}<span>°</span></p>
              <h2>{{ weather.weather?.[0]?.description || 'Current weather' }}</h2>
              <p class="feels-like">
                Feels like {{ Math.round(weather.main?.feels_like ?? temperature) }}°C
              </p>
            </div>
            <div class="weather-art" aria-hidden="true">
              <span class="weather-orbit orbit-one"></span
              ><span class="weather-orbit orbit-two"></span>
              <FontAwesomeIcon :icon="conditionIcon" />
            </div>
          </div>
          <div class="weather-card-bottom">
            <span>Temperature in Celsius</span
            ><span v-if="observationTime">Observed at {{ observationTime }}</span>
          </div>
        </section>

        <aside class="weather-note">
          <div class="note-sun" aria-hidden="true"><FontAwesomeIcon :icon="faSun" /></div>
          <p class="eyebrow">Room to breathe</p>
          <h2>A fresh perspective<br />goes a long way.</h2>
          <p>Between the things you need to do, leave a little space for yourself.</p>
          <RouterLink to="/home" class="button button-secondary">Back to my tasks</RouterLink>
        </aside>

        <div class="weather-metrics">
          <article class="metric-card">
            <span class="metric-icon wind"><FontAwesomeIcon :icon="faWind" /></span>
            <div>
              <p>Wind speed</p>
              <strong>{{ windSpeed }} <span>km/h</span></strong>
            </div>
          </article>
          <article class="metric-card">
            <span class="metric-icon humidity"><FontAwesomeIcon :icon="faDroplet" /></span>
            <div>
              <p>Humidity</p>
              <strong>{{ weather.main?.humidity ?? '—' }}<span>%</span></strong>
            </div>
          </article>
          <article class="metric-card">
            <span class="metric-icon cloud"><FontAwesomeIcon :icon="faCloud" /></span>
            <div>
              <p>Cloud cover</p>
              <strong>{{ weather.clouds?.all ?? '—' }}<span>%</span></strong>
            </div>
          </article>
        </div>
      </div>
    </Transition>
    <div v-if="!weather && !loading" class="weather-empty">
      <FontAwesomeIcon :icon="faCloudSun" aria-hidden="true" />
      <h2>Your day, at a glance.</h2>
      <p>Search for a city to see the current conditions.</p>
    </div>
    <Footer />
  </AppShell>
</template>

<style scoped>
.weather-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 30px;
}
.weather-heading h1 {
  font-size: clamp(2rem, 3.4vw, 2.75rem);
  line-height: 1.2;
  letter-spacing: -1.5px;
  margin: 8px 0 12px;
}
.weather-intro {
  color: var(--color-muted);
  line-height: 1.7;
}
.weather-heading-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 62px;
  height: 62px;
  font-size: 29px;
  color: #c27c43;
  background: #fcf0db;
  border-radius: 20px;
  transform: rotate(8deg);
}
.location-search {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 22px 26px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 17px;
  margin-bottom: 26px;
}
.location-field {
  flex: 1;
  min-width: 0;
  gap: 0;
}
.location-field label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.875rem;
  font-weight: 600;
}
.search-input-wrap {
  position: relative;
}
.search-input-wrap > svg {
  position: absolute;
  top: 50%;
  left: 15px;
  transform: translateY(-50%);
  color: var(--color-muted);
  font-size: 0.875rem;
  pointer-events: none;
}
.search-input-wrap input {
  width: 100%;
  padding-left: 40px;
  min-height: 47px;
}
.location-field > p {
  margin-top: 8px;
  color: var(--color-muted);
  font-size: 0.75rem;
}
.location-search > button {
  flex-shrink: 0;
  margin-top: 0;
}
.weather-error {
  margin-bottom: 24px;
}
.weather-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 320px;
  color: var(--color-muted);
}
.weather-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.8fr) minmax(230px, 1fr);
  gap: 24px;
}
.weather-card {
  min-width: 0;
  padding: 30px;
  border-radius: 22px;
  overflow: hidden;
  position: relative;
  background: #183f36;
  color: #fff;
}
.weather-card::before {
  content: '';
  position: absolute;
  width: 380px;
  height: 380px;
  border-radius: 50%;
  background: radial-gradient(circle, #51756140, transparent 70%);
  right: -100px;
  top: -80px;
  pointer-events: none;
}
.weather-card-top {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  position: relative;
}
.current-label {
  text-transform: uppercase;
  letter-spacing: 1.4px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #c0d7ca;
}
.location-name {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 0.875rem;
}
.location-name svg {
  color: #e8aa82;
}
.weather-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 34px 0;
}
.temperature {
  font-family: 'Manrope', sans-serif;
  font-size: clamp(4rem, 6vw, 6rem);
  font-weight: 500;
  line-height: 1.05;
  letter-spacing: -5px;
}
.temperature span {
  color: #c4d7cb;
}
.weather-main h2 {
  font-family: 'DM Sans', sans-serif;
  font-weight: 400;
  font-size: 1.125rem;
  text-transform: capitalize;
  margin: 16px 0 6px;
}
.feels-like {
  font-size: 0.875rem;
  color: #adc9bb;
}
.weather-art {
  position: relative;
  width: 170px;
  height: 170px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.weather-art > svg {
  font-size: 85px;
  color: #f4bd8d;
  filter: drop-shadow(0 12px 16px #00000018);
  animation: weather-float 6s ease-in-out infinite;
}
.weather-orbit {
  position: absolute;
  inset: 0;
  border: 1px solid #e1f1e717;
  border-radius: 50%;
}
.orbit-two {
  inset: -25px;
}
.weather-card-bottom {
  position: relative;
  border-top: 1px solid #ffffff20;
  padding-top: 20px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  color: #adc9bb;
  font-size: 0.75rem;
}
.weather-note {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 28px;
  border: 1px solid #eadfcf;
  border-radius: 22px;
  background: #faf3e9;
}
.note-sun {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  background: #f4e4cd;
  color: #a97340;
  border-radius: 50%;
  font-size: 21px;
  margin-bottom: 24px;
}
.weather-note .eyebrow {
  color: #927454;
  font-size: 0.75rem;
}
.weather-note h2 {
  font-size: 1.35rem;
  line-height: 1.5;
  letter-spacing: -0.6px;
  margin: 10px 0;
}
.weather-note > p:not(.eyebrow) {
  font-size: 0.875rem;
  line-height: 1.8;
  color: #877d6d;
  margin-bottom: 22px;
}
.weather-note > .button {
  margin-top: auto;
  width: 100%;
  background: transparent;
  border-color: #dfd7c9;
  font-size: 0.875rem;
}
.weather-metrics {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}
.metric-card {
  display: flex;
  align-items: center;
  gap: 17px;
  padding: 26px;
  border: 1px solid var(--color-border);
  border-radius: 17px;
  background: var(--color-surface);
}
.metric-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 47px;
  height: 47px;
  border-radius: 14px;
  font-size: 20px;
}
.wind {
  background: #eaf0e9;
  color: #66866a;
}
.humidity {
  background: #e9eff6;
  color: #6a8eac;
}
.cloud {
  background: #f6eae3;
  color: #be8a70;
}
.metric-card p {
  color: var(--color-muted);
  font-size: 0.875rem;
  margin-bottom: 8px;
}
.metric-card strong {
  font-family: 'Manrope', sans-serif;
  font-size: 1.75rem;
  font-weight: 600;
}
.metric-card strong span {
  font-size: 0.875rem;
  color: var(--color-muted);
  font-family: 'DM Sans', sans-serif;
  font-weight: 400;
}
.weather-empty {
  text-align: center;
  padding: 65px 24px;
  border: 1px dashed var(--color-border);
  border-radius: 18px;
}
.weather-empty > svg {
  font-size: 38px;
  color: #c59b68;
  margin-bottom: 20px;
}
.weather-empty h2 {
  font-size: 1.35rem;
  margin-bottom: 10px;
}
.weather-empty p {
  color: var(--color-muted);
  line-height: 1.6;
}
.weather-reveal-enter-active,
.weather-reveal-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.weather-reveal-enter-from,
.weather-reveal-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
@keyframes weather-float {
  0%,
  100% {
    transform: translateY(0) rotate(-4deg);
  }
  50% {
    transform: translateY(-8px) rotate(2deg);
  }
}
@media (max-width: 1150px) {
  .weather-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .weather-note {
    display: none;
  }
  .weather-main {
    padding: 36px 0;
  }
  .metric-card {
    padding: 22px 18px;
    gap: 12px;
  }
}
@media (max-width: 700px) {
  .weather-heading {
    margin-bottom: 26px;
  }
  .weather-heading-icon {
    display: none;
  }
  .weather-intro {
    font-size: 0.9375rem;
  }
  .location-search {
    padding: 20px;
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
  .weather-card {
    padding: 24px;
  }
  .weather-card-top {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .weather-art {
    width: 105px;
    height: 105px;
  }
  .weather-art > svg {
    font-size: 64px;
  }
  .orbit-two {
    inset: -12px;
  }
  .weather-main {
    padding: 30px 0;
    gap: 12px;
  }
  .weather-main h2 {
    font-size: 1rem;
  }
  .weather-card-bottom {
    font-size: 0.75rem;
  }
  .weather-metrics {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .metric-card {
    padding: 19px 22px;
  }
  .metric-card > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex: 1;
  }
  .metric-card p {
    margin-bottom: 0;
  }
  .metric-card strong {
    font-size: 1.5rem;
    white-space: nowrap;
  }
}
@media (prefers-reduced-motion: reduce) {
  .weather-art > svg {
    animation: none;
  }
}
</style>
