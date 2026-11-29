import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import RegistrationView from '@/views/RegistrationView.vue'
import LoginView from '@/views/LoginView.vue'
import WeatherView from '@/views/WeatherView.vue'
import { auth } from '@/firebase'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/home',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true },
    },
    {
      path: '/signup',
      name: 'signup',
      component: RegistrationView,
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/weather',
      name: 'weather',
      component: WeatherView,
      meta: { requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: '/login',
    },
  ],
})

router.beforeEach(async (to) => {
  // Restore the Firebase session before deciding where to send the user.
  await auth.authStateReady()
  if (to.meta.requiresAuth && !auth.currentUser) return { name: 'login' }
  if (auth.currentUser && ['login', 'signup'].includes(to.name)) return { name: 'home' }
})

router.afterEach((to) => {
  const titles = {
    home: 'My tasks',
    login: 'Welcome back',
    signup: 'Create an account',
    weather: 'Weather',
  }
  document.title = `${titles[to.name] || 'Your daily workspace'} · daylight`
})

export default router
