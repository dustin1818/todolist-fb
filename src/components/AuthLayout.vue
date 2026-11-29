<script setup>
defineProps({ signup: Boolean })
</script>

<template>
  <main class="auth-page">
    <section class="auth-story" aria-label="Welcome to daylight">
      <RouterLink class="auth-brand" to="/login" aria-label="Daylight home">
        <span class="brand-symbol" aria-hidden="true">✓</span>
        daylight<span class="brand-period">.</span>
      </RouterLink>

      <div class="story-content">
        <p class="story-eyebrow">A LITTLE CLARITY. A BETTER DAY.</p>
        <h2>Make room for<br /> what <span>matters.</span></h2>
        <p class="story-description">
          A calmer space for your plans, your progress,<br class="desktop-break" />
          and everything you want to do.
        </p>

        <div class="story-art" aria-hidden="true">
          <div class="orbit orbit-one"></div>
          <div class="orbit orbit-two"></div>
          <div class="art-sun"><span></span></div>
          <span class="art-spark spark-one">✳</span>
          <span class="art-spark spark-two">✦</span>
          <div class="preview-task-card">
            <div class="preview-card-heading">
              <span>Your day, a little lighter.</span><span>✳</span>
            </div>
            <div class="preview-task">
              <span class="preview-check">✓</span><span>Make a little space for yourself</span>
            </div>
            <div class="preview-task">
              <span class="preview-check">✓</span><span>Turn a good idea into a plan</span>
            </div>
            <div class="preview-task">
              <span class="preview-check unchecked"></span><span>Take the next small step</span>
            </div>
            <div class="preview-progress"><span></span></div>
            <div class="preview-caption">Small steps. Good things ahead.</div>
          </div>
          <div class="art-note"><span>✓</span> One thing at a time.</div>
        </div>
      </div>

      <p class="story-footer">
        <span aria-hidden="true">✳</span> Less overwhelm. More possibility.
      </p>
    </section>

    <section class="auth-main" aria-label="Your account">
      <nav class="auth-switch" aria-label="Account options">
        <span>{{ signup ? 'Already part of daylight?' : 'A fresh start?' }}</span>
        <RouterLink :to="signup ? '/login' : '/signup'">{{
          signup ? 'Sign in' : 'Create an account'
        }}</RouterLink>
      </nav>
      <div class="auth-form-container"><slot /></div>
      <footer class="auth-footer">A little more intention. Every day.</footer>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  min-height: 100svh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  padding: 16px;
  background: #fff;
}
.auth-story {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  padding: clamp(28px, 4vw, 64px);
  border-radius: 24px;
  background: #173f35;
  color: #fff;
}
.auth-story::after {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0;
  opacity: 0.15;
  background-image: radial-gradient(#a4b9aa 0.7px, transparent 0.7px);
  background-size: 12px 12px;
  mask-image: linear-gradient(transparent, #000);
}
.auth-brand {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 11px;
  color: #fff;
  text-decoration: none;
  font-family: 'Manrope', sans-serif;
  font-size: 1.8rem;
  font-weight: 750;
  letter-spacing: -1.2px;
}
.brand-symbol {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: #ed7c65;
  color: #173f35;
  font-size: 1.35rem;
  transform: rotate(-9deg);
}
.brand-period {
  color: #ed7c65;
  margin-left: -11px;
}
.story-content {
  margin: 48px 0 20px;
}
.story-eyebrow {
  margin-bottom: 22px;
  color: #bacdc2;
  font-size: 0.75rem;
  letter-spacing: 2px;
  font-weight: 600;
}
.story-content h2 {
  margin: 0 0 24px;
  font-family: 'Manrope', sans-serif;
  font-size: clamp(2.5rem, 4.5vw, 4.5rem);
  font-weight: 500;
  letter-spacing: -2.8px;
  line-height: 1.12;
}
.story-content h2 span {
  color: #f3ad97;
}
.story-description {
  color: #c4d4ca;
  font-size: 1rem;
  line-height: 1.8;
}
.story-art {
  position: relative;
  max-width: 440px;
  height: 310px;
  margin: 24px auto 0;
}
.art-sun {
  position: absolute;
  top: 5px;
  right: 10px;
  width: 162px;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
  background: #ed7c65;
  box-shadow: inset -15px -20px 40px #c9543e40;
  animation: sun-rise 1.4s ease both;
}
.art-sun span {
  position: absolute;
  inset: 50% 0 0;
  background: repeating-linear-gradient(transparent 0 6px, #173f35 6px 7px);
}
.orbit {
  position: absolute;
  width: 390px;
  height: 185px;
  top: 38px;
  left: 4px;
  border: 1px solid #b6cbb02b;
  border-radius: 50%;
  transform: rotate(-23deg);
}
.orbit-two {
  transform: rotate(-45deg);
}
.preview-task-card {
  position: absolute;
  top: 75px;
  left: 0;
  width: min(350px, 90%);
  padding: 23px;
  color: #21352f;
  border: 1px solid #fff;
  border-radius: 17px;
  background: #fffefb;
  box-shadow: 0 25px 50px #08271e40;
  transform: rotate(-5deg);
  animation: card-float 8s ease-in-out infinite;
}
.preview-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 19px;
  font-weight: 700;
  font-size: 0.9rem;
}
.preview-card-heading > :last-child {
  color: #ce725c;
  font-size: 1.5rem;
}
.preview-task {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 13px 0;
  font-size: 0.78rem;
}
.preview-check {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 6px;
  background: #e1ebe0;
  color: #173f35;
}
.preview-task:not(:nth-of-type(4)) > :last-child {
  color: #7b857c;
  text-decoration: line-through;
  text-decoration-color: #b9c4b9;
}
.preview-check.unchecked {
  background: transparent;
  border: 1px solid #cbd3cb;
}
.preview-progress {
  height: 5px;
  margin-top: 19px;
  overflow: hidden;
  background: #ebefe9;
  border-radius: 8px;
}
.preview-progress span {
  display: block;
  width: 67%;
  height: 100%;
  border-radius: inherit;
  background: #ed7c65;
}
.preview-caption {
  margin-top: 9px;
  color: #718078;
  font-size: 0.7rem;
}
.art-spark {
  position: absolute;
  color: #e2e8b1;
}
.spark-one {
  left: 8px;
  top: 12px;
  font-size: 2.8rem;
}
.spark-two {
  right: 10px;
  bottom: 30px;
  font-size: 2rem;
}
.art-note {
  position: absolute;
  bottom: 10px;
  right: 13px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 12px 17px;
  border-radius: 11px;
  background: #dce8cf;
  color: #173f35;
  font-size: 0.78rem;
  font-weight: 600;
  transform: rotate(4deg);
  box-shadow: 0 12px 30px #08271e30;
}
.art-note span {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #173f35;
  color: #fff;
}
.story-footer {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #b8ccc0;
  font-size: 0.8rem;
}
.story-footer span {
  color: #edb69f;
  font-size: 1.2rem;
}
.auth-main {
  display: flex;
  flex-direction: column;
  padding: 28px clamp(24px, 5vw, 80px) 20px;
  min-width: 0;
}
.auth-switch {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  color: #718078;
  font-size: 0.875rem;
}
.auth-switch a {
  color: #173f35;
  font-weight: 650;
  text-decoration: none;
}
.auth-switch a:hover {
  text-decoration: underline;
}
.auth-form-container {
  width: 100%;
  max-width: 408px;
  margin: auto;
  padding: 60px 0;
}
.auth-footer {
  text-align: center;
  color: #718078;
  font-size: 0.8rem;
}
@keyframes card-float {
  0%,
  100% {
    transform: translateY(0) rotate(-5deg);
  }
  50% {
    transform: translateY(-9px) rotate(-3deg);
  }
}
@keyframes sun-rise {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (min-width: 1600px) {
  .auth-page {
    max-width: 1800px;
    margin: auto;
  }
}
@media (max-width: 1000px) {
  .auth-story {
    padding: 30px;
  }
  .story-content h2 {
    font-size: 2.8rem;
    letter-spacing: -1.8px;
  }
  .desktop-break {
    display: none;
  }
  .auth-main {
    padding-left: 36px;
    padding-right: 36px;
  }
  .story-art {
    height: 295px;
  }
  .preview-task-card {
    padding: 18px;
    width: 95%;
  }
  .preview-task {
    font-size: 0.72rem;
  }
  .art-note {
    bottom: 0;
    right: -8px;
  }
}
@media (max-width: 760px) {
  .auth-page {
    grid-template-columns: 1fr;
    padding: 10px;
  }
  .auth-story {
    padding: 23px 25px;
    border-radius: 18px;
  }
  .auth-brand {
    font-size: 1.5rem;
  }
  .story-content {
    margin: 24px 0 0;
  }
  .story-eyebrow,
  .story-description,
  .story-art,
  .story-footer {
    display: none;
  }
  .story-content h2 {
    margin-bottom: 0;
    font-size: 1.8rem;
    letter-spacing: -1px;
  }
  .story-content h2 br {
    display: none;
  }
  .story-content h2 span::before {
    content: ' ';
  }
  .auth-main {
    padding: 24px 20px 15px;
  }
  .auth-switch {
    justify-content: center;
    font-size: 0.8rem;
  }
  .auth-form-container {
    padding: 35px 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .preview-task-card,
  .art-sun {
    animation: none;
  }
}
</style>
