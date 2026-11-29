<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faCheck,
  faCheckDouble,
  faCircleCheck,
  faClock,
  faLayerGroup,
  faLeaf,
  faMagnifyingGlass,
  faPlus,
  faSun,
  faTrashCan,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import AppShell from '@/components/AppShell.vue'
import AddTodo from '@/components/AddTodo.vue'
import Footer from '@/components/Footer.vue'
import { auth, db } from '@/firebase'

const router = useRouter()
const user = ref(auth.currentUser)
const todoList = ref([])
const loading = ref(true)
const loadError = ref('')
const actionError = ref('')
const search = ref('')
const filter = ref('all')
const sort = ref('newest')
const pendingIds = ref(new Set())
const taskComposer = ref(null)
const deleteDialog = ref(null)
const taskToDelete = ref(null)
const notification = ref('')
const today = new Date()
let stopAuth
let stopTodos
let notificationTimer

const firstName = computed(() => {
  const name = user.value?.displayName || user.value?.email?.split('@')[0] || 'friend'
  return name.split(' ')[0]
})
const greeting =
  today.getHours() < 12 ? 'Good morning' : today.getHours() < 18 ? 'Good afternoon' : 'Good evening'
const activeTodos = computed(() => todoList.value.filter((todo) => !todo.completed))
const completedTodos = computed(() => todoList.value.filter((todo) => todo.completed))
const progress = computed(() =>
  todoList.value.length
    ? Math.round((completedTodos.value.length / todoList.value.length) * 100)
    : 0,
)
const filters = computed(() => [
  { value: 'all', label: 'All tasks', count: todoList.value.length },
  { value: 'active', label: 'In progress', count: activeTodos.value.length },
  { value: 'completed', label: 'Completed', count: completedTodos.value.length },
])
const visibleTodos = computed(() => {
  const term = search.value.trim().toLowerCase()
  return todoList.value
    .filter(
      (todo) =>
        filter.value === 'all' || (filter.value === 'completed' ? todo.completed : !todo.completed),
    )
    .filter((todo) => todo.text.toLowerCase().includes(term))
    .sort((a, b) => {
      const difference = (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
      return sort.value === 'newest' ? difference : -difference
    })
})
const week = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(today)
  date.setDate(today.getDate() - ((today.getDay() + 6) % 7) + index)
  return {
    label: date.toLocaleDateString('en', { weekday: 'short' }).slice(0, 1),
    day: date.getDate(),
    fullDate: date.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }),
    isToday: date.toDateString() === today.toDateString(),
  }
})
const monthLabel = today.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

function subscribeToTodos(currentUser) {
  stopTodos?.()
  todoList.value = []
  loadError.value = ''
  if (!currentUser) {
    loading.value = false
    router.replace('/login')
    return
  }

  loading.value = true
  const userTodos = query(collection(db, 'todos'), where('userId', '==', currentUser.uid))
  stopTodos = onSnapshot(
    userTodos,
    (snapshot) => {
      todoList.value = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
      loading.value = false
    },
    () => {
      loading.value = false
      loadError.value = 'Your tasks couldn’t be loaded. Check your connection and try again.'
    },
  )
}

function announce(message) {
  notification.value = message
  clearTimeout(notificationTimer)
  notificationTimer = setTimeout(() => {
    notification.value = ''
  }, 4000)
}

async function toggleCompleted(todo) {
  if (pendingIds.value.has(todo.id)) return
  pendingIds.value.add(todo.id)
  actionError.value = ''
  const completed = !todo.completed
  try {
    await updateDoc(doc(db, 'todos', todo.id), { completed })
    announce(completed ? 'One more thing done. Nicely done!' : 'Task moved back to in progress.')
  } catch {
    actionError.value = 'That change couldn’t be saved. Please try again.'
  } finally {
    pendingIds.value.delete(todo.id)
  }
}

function confirmDelete(todo) {
  taskToDelete.value = todo
  actionError.value = ''
  deleteDialog.value.showModal()
}

function closeDelete() {
  if (!pendingIds.value.has(taskToDelete.value?.id)) {
    deleteDialog.value.close()
    taskToDelete.value = null
  }
}

async function deleteTodo() {
  const todo = taskToDelete.value
  if (!todo || pendingIds.value.has(todo.id)) return
  pendingIds.value.add(todo.id)
  actionError.value = ''
  try {
    await deleteDoc(doc(db, 'todos', todo.id))
    deleteDialog.value.close()
    taskToDelete.value = null
    announce('Task deleted.')
  } catch {
    actionError.value = 'This task couldn’t be deleted. Please try again.'
  } finally {
    pendingIds.value.delete(todo.id)
  }
}

function taskAdded() {
  filter.value = 'all'
  search.value = ''
  sort.value = 'newest'
  announce('A fresh little intention. Task added!')
}

function formatDate(timestamp) {
  if (!timestamp?.toDate) return 'Just added'
  return timestamp.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

onMounted(() => {
  stopAuth = onAuthStateChanged(auth, (currentUser) => {
    user.value = currentUser
    subscribeToTodos(currentUser)
  })
})
onUnmounted(() => {
  stopAuth?.()
  stopTodos?.()
  clearTimeout(notificationTimer)
})
</script>

<template>
  <AppShell title="My workspace">
    <div class="home-intro">
      <div>
        <p class="welcome-label"><FontAwesomeIcon :icon="faSun" /> YOUR DAY, AT YOUR PACE</p>
        <h1>{{ greeting }}, {{ firstName }}<span class="coral-period">.</span></h1>
        <p class="muted">A little focus goes a long way. Let’s make today a good one.</p>
      </div>
      <AddTodo ref="taskComposer" @added="taskAdded" />
    </div>

    <section class="day-banner" aria-labelledby="banner-title">
      <div class="banner-copy">
        <p class="eyebrow">Less noise. More possibility.</p>
        <h2 id="banner-title">Small steps.<br /><span>Brighter days.</span></h2>
        <p>You don’t have to do it all.<br />Just make space for what matters.</p>
      </div>
      <div class="banner-art" aria-hidden="true">
        <div class="orbit orbit-one"></div>
        <div class="orbit orbit-two"></div>
        <div class="orbit orbit-three"></div>
        <div class="art-sun"></div>
        <div class="art-leaf leaf-one"></div>
        <div class="art-leaf leaf-two"></div>
        <div class="floating-note">
          <span><FontAwesomeIcon :icon="faCheck" /></span> A little better, every day
        </div>
        <div class="art-spark spark-one">✳</div>
        <div class="art-spark spark-two">✦</div>
      </div>
    </section>

    <section class="stats-grid" aria-label="Task overview" :aria-busy="loading">
      <div class="stat-card">
        <div class="stat-icon total-icon"><FontAwesomeIcon :icon="faLayerGroup" /></div>
        <div>
          <p class="stat-label">Total tasks</p>
          <p class="stat-number">
            {{ loading ? '—' : todoList.length }}<span>Your intentions</span>
          </p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon active-icon"><FontAwesomeIcon :icon="faClock" /></div>
        <div>
          <p class="stat-label">In progress</p>
          <p class="stat-number">
            {{ loading ? '—' : activeTodos.length }}<span>One step at a time</span>
          </p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon done-icon"><FontAwesomeIcon :icon="faCheckDouble" /></div>
        <div>
          <p class="stat-label">Completed</p>
          <p class="stat-number">
            {{ loading ? '—' : completedTodos.length }}<span>Little wins, big feeling</span>
          </p>
        </div>
      </div>
    </section>

    <div class="workspace-grid">
      <section class="tasks-panel" aria-labelledby="tasks-title">
        <div class="panel-heading">
          <div>
            <h2 id="tasks-title">Your tasks</h2>
            <p class="muted">A clear mind starts with a little list.</p>
          </div>
          <span class="task-total">{{ todoList.length }}</span>
        </div>
        <div class="task-tools">
          <label class="search-field">
            <FontAwesomeIcon :icon="faMagnifyingGlass" />
            <input
              v-model="search"
              type="search"
              placeholder="Find a task…"
              aria-label="Search tasks"
            />
          </label>
          <div class="sort-field">
            <label for="task-sort" class="sr-only">Sort tasks</label>
            <select id="task-sort" v-model="sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
        <div class="task-filters" role="group" aria-label="Filter tasks">
          <button
            v-for="item in filters"
            :key="item.value"
            type="button"
            :class="{ selected: filter === item.value }"
            :aria-pressed="filter === item.value"
            @click="filter = item.value"
          >
            {{ item.label }}<span>{{ item.count }}</span>
          </button>
        </div>
        <p v-if="actionError && !taskToDelete" class="form-message error task-error" role="alert">
          {{ actionError }}
        </p>
        <div v-if="loading" class="task-loading" role="status">
          <span class="sr-only">Loading your tasks</span>
          <div v-for="item in 3" :key="item" class="skeleton-task">
            <span></span>
            <div></div>
          </div>
        </div>
        <div v-else-if="loadError" class="empty-state">
          <div class="empty-icon"><FontAwesomeIcon :icon="faLeaf" /></div>
          <h3>Let’s try that again.</h3>
          <p role="alert">{{ loadError }}</p>
          <button
            class="button button-secondary"
            type="button"
            @click="subscribeToTodos(auth.currentUser)"
          >
            Try again
          </button>
        </div>
        <TransitionGroup
          v-else-if="visibleTodos.length"
          name="task"
          tag="ul"
          class="task-list"
          aria-label="Tasks"
        >
          <li
            v-for="todo in visibleTodos"
            :key="todo.id"
            class="task-row"
            :class="{ 'is-completed': todo.completed, 'is-pending': pendingIds.has(todo.id) }"
          >
            <button
              class="task-checkbox"
              type="button"
              role="checkbox"
              :aria-checked="!!todo.completed"
              :aria-label="(todo.completed ? 'Reopen ' : 'Complete ') + todo.text"
              :disabled="pendingIds.has(todo.id)"
              @click="toggleCompleted(todo)"
            >
              <span v-if="pendingIds.has(todo.id)" class="spinner" aria-hidden="true"></span>
              <FontAwesomeIcon v-else-if="todo.completed" :icon="faCheck" />
            </button>
            <div class="task-details">
              <p class="task-text">{{ todo.text }}</p>
              <p class="task-meta">
                <span :class="{ 'completed-label': todo.completed }">{{
                  todo.completed ? 'Completed' : 'In progress'
                }}</span
                ><span class="meta-divider">·</span>{{ formatDate(todo.createdAt) }}
              </p>
            </div>
            <button
              class="icon-button delete-task"
              type="button"
              :aria-label="'Delete ' + todo.text"
              :disabled="pendingIds.has(todo.id)"
              @click="confirmDelete(todo)"
            >
              <FontAwesomeIcon :icon="faTrashCan" />
            </button>
          </li>
        </TransitionGroup>
        <div v-else class="empty-state">
          <div class="empty-icon">
            <FontAwesomeIcon
              :icon="search ? faMagnifyingGlass : filter === 'completed' ? faCircleCheck : faLeaf"
            />
          </div>
          <h3>
            {{
              search
                ? 'A little hard to find.'
                : filter === 'completed'
                  ? 'Good things take a first step.'
                  : filter === 'active' && todoList.length
                    ? 'Look at you, all caught up.'
                    : 'A little space for a fresh start.'
            }}
          </h3>
          <p>
            {{
              search
                ? 'Try another word, or clear your search.'
                : filter === 'completed'
                  ? 'Your completed tasks will find a happy home here.'
                  : filter === 'active' && todoList.length
                    ? 'Take a breath. You’ve earned a moment for yourself.'
                    : 'Put your first thought on the list. The rest can follow.'
            }}
          </p>
          <button v-if="search" class="button button-secondary" type="button" @click="search = ''">
            Clear search
          </button>
          <button
            v-else-if="filter !== 'completed'"
            class="button button-secondary"
            type="button"
            @click="taskComposer.open()"
          >
            <FontAwesomeIcon :icon="faPlus" /> Add a task
          </button>
        </div>
        <div v-if="!loading && !loadError && visibleTodos.length" class="list-footer">
          <FontAwesomeIcon :icon="faLeaf" /><span>Progress, at your own pace.</span
          ><span class="visible-count"
            >{{ visibleTodos.length }} {{ visibleTodos.length === 1 ? 'task' : 'tasks' }}</span
          >
        </div>
      </section>

      <aside class="day-aside" aria-label="Your daily perspective">
        <section class="week-card">
          <div class="aside-heading">
            <h2>A moment for today</h2>
            <FontAwesomeIcon :icon="faSun" />
          </div>
          <p class="month-label">{{ monthLabel }}</p>
          <div class="week-strip">
            <div
              v-for="day in week"
              :key="day.fullDate"
              class="week-day"
              :class="{ today: day.isToday }"
              :aria-label="day.fullDate"
              :aria-current="day.isToday ? 'date' : undefined"
            >
              <span>{{ day.label }}</span
              ><strong>{{ day.day }}</strong
              ><i v-if="day.isToday"></i>
            </div>
          </div>
        </section>
        <section class="progress-card">
          <p class="eyebrow">Every little win counts</p>
          <div
            class="progress-ring"
            role="progressbar"
            :aria-valuenow="progress"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Tasks completed"
          >
            <svg viewBox="0 0 140 140" aria-hidden="true">
              <circle cx="70" cy="70" r="60" class="ring-track" />
              <circle
                cx="70"
                cy="70"
                r="60"
                class="ring-fill"
                :style="{ strokeDashoffset: 377 * (1 - progress / 100) }"
              />
            </svg>
            <div>
              <strong>{{ loading ? '—' : progress + '%' }}</strong
              ><span>completed</span>
            </div>
          </div>
          <h3>
            {{
              progress === 100
                ? 'You made it happen.'
                : progress > 0
                  ? 'Look at you grow.'
                  : 'Your next chapter awaits.'
            }}
          </h3>
          <p>
            {{
              progress === 100
                ? 'All your tasks, taken care of. Enjoy a little well-earned breathing room.'
                : progress > 0
                  ? completedTodos.length +
                    ' little wins behind you. Keep going, one small step at a time.'
                  : 'Start with one small thing. A little progress can change your whole day.'
            }}
          </p>
        </section>
        <div class="gentle-note">
          <FontAwesomeIcon :icon="faLeaf" />
          <p>Doing your best looks different every day. <strong>And that’s okay.</strong></p>
        </div>
      </aside>
    </div>
    <Footer />

    <Teleport to="body">
      <dialog
        ref="deleteDialog"
        class="app-dialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        @cancel.prevent="closeDelete"
        @click="$event.target === deleteDialog && closeDelete()"
      >
        <div class="dialog-heading">
          <h2 id="delete-title">Let this task go?</h2>
          <button
            class="icon-button"
            type="button"
            aria-label="Close delete confirmation"
            :disabled="pendingIds.has(taskToDelete?.id)"
            @click="closeDelete"
          >
            <FontAwesomeIcon :icon="faXmark" />
          </button>
        </div>
        <p id="delete-description" class="muted">
          This task will be permanently removed from your list.
        </p>
        <p class="delete-preview">{{ taskToDelete?.text }}</p>
        <p v-if="actionError" class="form-message error" role="alert">{{ actionError }}</p>
        <div class="dialog-actions">
          <button
            class="button button-secondary"
            type="button"
            autofocus
            :disabled="pendingIds.has(taskToDelete?.id)"
            @click="closeDelete"
          >
            Keep task
          </button>
          <button
            class="button button-danger"
            type="button"
            :disabled="pendingIds.has(taskToDelete?.id)"
            @click="deleteTodo"
          >
            {{ pendingIds.has(taskToDelete?.id) ? 'Deleting…' : 'Delete task' }}
          </button>
        </div>
      </dialog>
      <Transition name="toast"
        ><div v-if="notification" class="notification" role="status">
          <FontAwesomeIcon :icon="faCircleCheck" />{{ notification
          }}<button
            class="icon-button"
            type="button"
            aria-label="Dismiss notification"
            @click="notification = ''"
          >
            <FontAwesomeIcon :icon="faXmark" />
          </button></div
      ></Transition>
    </Teleport>
  </AppShell>
</template>

<style scoped>
.home-intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
  animation: rise-in 0.5s both;
}
.welcome-label {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 0.6875rem;
  letter-spacing: 0.13em;
  font-weight: 700;
  color: #64786b;
  margin-bottom: 8px;
}
.welcome-label svg {
  color: #b36e33;
  font-size: 0.875rem;
}
h1 {
  font-size: clamp(1.65rem, 2.6vw, 2.3rem);
  font-weight: 750;
  letter-spacing: -0.055em;
  line-height: 1.3;
  overflow-wrap: anywhere;
  margin-bottom: 8px;
}
.coral-period {
  color: #b4543d;
}
.home-intro > .button {
  flex-shrink: 0;
}
.home-intro .muted {
  font-size: 0.9375rem;
}
.day-banner {
  background: #173f35;
  min-height: 235px;
  border-radius: 22px;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  padding: 32px 38px;
  color: white;
  animation: rise-in 0.55s 0.06s both;
}
.banner-copy {
  position: relative;
  z-index: 2;
}
.banner-copy .eyebrow {
  font-size: 0.6875rem;
  color: #c8d9cb;
  letter-spacing: 0.14em;
}
.banner-copy h2 {
  margin: 14px 0;
  font-weight: 500;
  font-size: clamp(2rem, 3vw, 2.65rem);
  line-height: 1.15;
  letter-spacing: -0.045em;
}
.banner-copy h2 span {
  color: #f3ac96;
}
.banner-copy > p:last-child {
  color: #c8d9cb;
  font-size: 0.875rem;
  line-height: 1.6;
}
.banner-art {
  position: absolute;
  width: 440px;
  height: 300px;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}
.orbit {
  position: absolute;
  border: 1px solid #b4cdb332;
  border-radius: 50%;
  width: 390px;
  height: 390px;
  top: -42px;
  right: -15px;
}
.orbit-two {
  width: 310px;
  height: 310px;
  top: -2px;
  right: 25px;
}
.orbit-three {
  width: 230px;
  height: 230px;
  top: 38px;
  right: 65px;
}
.art-sun {
  width: 140px;
  height: 140px;
  border-radius: 50%;
  position: absolute;
  background: #ee987f;
  top: 51px;
  right: 118px;
  box-shadow: inset -12px -15px 0 #e48870;
  animation: sun-arrive 1s 0.15s both;
  overflow: hidden;
}
.art-sun::after {
  content: '';
  position: absolute;
  height: 140px;
  width: 200px;
  border-radius: 50%;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 5px,
    #173f3533 5px,
    #173f3533 6px
  );
  transform: rotate(-30deg);
  top: 76px;
  left: -20px;
}
.art-leaf {
  position: absolute;
  border-radius: 100% 0 100% 0;
  background: #c3d7a8;
  width: 48px;
  height: 100px;
  transform: rotate(25deg);
  top: 169px;
  right: 84px;
}
.leaf-two {
  transform: rotate(-65deg);
  right: 124px;
  top: 174px;
  background: #8eae85;
  width: 39px;
  height: 83px;
}
.floating-note {
  position: absolute;
  left: 22px;
  bottom: 64px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-radius: 14px;
  background: #fff;
  color: var(--color-ink);
  font-size: 0.8125rem;
  box-shadow: 0 10px 30px #09201926;
  transform: rotate(-5deg);
  animation: note-float 7s ease-in-out infinite;
}
.floating-note > span {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  background: #eaf0df;
  color: #446345;
  border-radius: 50%;
}
.art-spark {
  position: absolute;
  font-size: 42px;
  color: #c5d7a9;
  right: 50px;
  top: 44px;
}
.spark-two {
  font-size: 23px;
  right: 329px;
  top: 65px;
  color: #e9b29b;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin: 24px 0 32px;
  animation: rise-in 0.55s 0.12s both;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 23px 22px;
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  box-shadow: var(--shadow-card);
}
.stat-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 13px;
  flex-shrink: 0;
  font-size: 1rem;
}
.total-icon {
  background: #f0f1ed;
  color: #6b7d63;
}
.active-icon {
  background: #fff1e9;
  color: #b86b43;
}
.done-icon {
  background: #eaf2ec;
  color: #3d7452;
}
.stat-label {
  color: var(--color-muted);
  font-size: 0.875rem;
}
.stat-number {
  font-family: 'Manrope', sans-serif;
  font-size: 1.875rem;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: -0.04em;
}
.stat-number span {
  font-family: 'DM Sans', sans-serif;
  font-weight: 400;
  font-size: 0.75rem;
  color: var(--color-muted);
  letter-spacing: 0;
  margin-left: 12px;
}
.workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 24px;
  align-items: start;
  animation: rise-in 0.6s 0.18s both;
}
.tasks-panel {
  border-radius: 18px;
  border: 1px solid var(--color-border);
  background: white;
  overflow: hidden;
  box-shadow: var(--shadow-card);
}
.panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 26px 26px 22px;
  gap: 12px;
}
.panel-heading h2 {
  font-size: 1.25rem;
  letter-spacing: -0.035em;
}
.panel-heading p {
  font-size: 0.875rem;
  margin-top: 5px;
}
.task-total {
  display: grid;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  min-width: 36px;
  height: 36px;
  padding: 0 8px;
  color: var(--color-muted);
  font-size: 0.875rem;
}
.task-tools {
  display: flex;
  gap: 12px;
  padding: 0 26px 20px;
}
.search-field {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #7b8c80;
  border: 1px solid var(--color-border);
  background: #fafbf9;
  border-radius: 10px;
  padding: 0 14px;
  min-width: 0;
  flex: 1;
}
.search-field:focus-within {
  border-color: #52846e;
  box-shadow: 0 0 0 3px #52846e14;
}
.search-field svg {
  font-size: 0.875rem;
  flex-shrink: 0;
}
.search-field input {
  min-width: 0;
  width: 100%;
  height: 44px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--color-ink);
  font-size: 0.875rem;
}
.sort-field {
  position: relative;
  flex-shrink: 0;
}
.sort-field::after {
  content: '';
  width: 5px;
  height: 5px;
  border-right: 1.5px solid;
  border-bottom: 1.5px solid;
  transform: rotate(45deg);
  position: absolute;
  right: 14px;
  top: 18px;
  pointer-events: none;
  color: var(--color-muted);
}
.sort-field select {
  appearance: none;
  min-height: 44px;
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0 30px 0 12px;
  color: var(--color-muted);
  font-size: 0.8125rem;
}
.task-filters {
  display: flex;
  gap: 22px;
  padding: 0 26px;
  border-bottom: 1px solid var(--color-border);
}
.task-filters button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 47px;
  padding: 0 0 13px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--color-muted);
  font-size: 0.875rem;
  white-space: nowrap;
}
.task-filters button.selected {
  color: var(--color-primary);
  font-weight: 600;
  border-bottom-color: var(--color-primary);
}
.task-filters button > span {
  padding: 1px 6px;
  background: #f0f3f0;
  border-radius: 5px;
  font-size: 0.6875rem;
  font-weight: 600;
}
.task-filters button.selected > span {
  background: #e7efe7;
}
.task-list {
  list-style: none;
  padding: 0;
  margin: 0;
  position: relative;
}
.task-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 22px 20px 26px;
  border-bottom: 1px solid #edf0eb;
  transition: background-color 0.2s;
}
.task-row:hover {
  background: #fbfcfa;
}
.task-checkbox {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  display: grid;
  place-items: center;
  border: 1.5px solid #bbc9be;
  border-radius: 8px;
  background: white;
  color: white;
  position: relative;
}
.task-checkbox::before {
  content: '';
  position: absolute;
  inset: -10px;
}
.task-checkbox:hover {
  border-color: #51795f;
  box-shadow: 0 0 0 4px #51795f0c;
}
.task-checkbox .spinner {
  width: 14px;
  height: 14px;
  color: var(--color-primary);
}
.task-checkbox[aria-checked='true'] {
  background: #527c5a;
  border-color: #527c5a;
}
.task-checkbox[aria-checked='true'] .spinner {
  color: white;
}
.task-checkbox svg {
  width: 12px;
}
.task-details {
  flex: 1;
  min-width: 0;
}
.task-text {
  color: #304238;
  font-size: 0.9375rem;
  line-height: 1.6;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.is-completed .task-text {
  text-decoration: line-through;
  color: #7f8b81;
}
.task-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  color: #748075;
  font-size: 0.75rem;
  margin-top: 6px;
}
.task-meta > span:first-child {
  font-size: 0.6875rem;
  padding: 2px 7px;
  border-radius: 5px;
  background: #fbf2e8;
  color: #966c40;
}
.task-meta > span.completed-label:first-child {
  color: #527354;
  background: #eff5ec;
}
.delete-task {
  width: 36px;
  height: 44px;
  color: #8b968d;
  font-size: 0.875rem;
}
.delete-task:hover:not(:disabled) {
  color: #b6493f;
  background: #fff0ed;
}
.empty-state {
  min-height: 310px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 28px;
  text-align: center;
}
.empty-icon {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  border-radius: 20px;
  background: #f0f4ec;
  color: #6f8d62;
  font-size: 1.3rem;
  margin-bottom: 20px;
  transform: rotate(-6deg);
}
.empty-state h3 {
  font-size: 1.0625rem;
  font-weight: 600;
  margin-bottom: 8px;
  letter-spacing: -0.02em;
}
.empty-state p {
  color: var(--color-muted);
  max-width: 280px;
  font-size: 0.875rem;
}
.empty-state .button {
  margin-top: 22px;
  font-size: 0.875rem;
}
.list-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 26px;
  color: #788779;
  font-size: 0.75rem;
}
.list-footer svg {
  color: #7b9571;
}
.visible-count {
  margin-left: auto;
  white-space: nowrap;
}
.day-aside {
  display: grid;
  gap: 18px;
}
.week-card {
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 18px;
  padding: 22px 20px;
}
.aside-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.aside-heading h2 {
  font-size: 0.9375rem;
  letter-spacing: -0.025em;
}
.aside-heading svg {
  color: #b68745;
  font-size: 0.9375rem;
}
.month-label {
  font-size: 0.75rem;
  color: var(--color-muted);
  margin-top: 6px;
}
.week-strip {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 3px;
  margin-top: 18px;
}
.week-day {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 11px;
  align-items: center;
  padding: 11px 0 15px;
  border-radius: 9px;
  color: #7c8a7f;
}
.week-day span {
  font-size: 0.6875rem;
}
.week-day strong {
  color: var(--color-ink);
  font-size: 0.8125rem;
  font-weight: 500;
}
.week-day.today {
  background: #173f35;
  color: #c2d2c3;
}
.week-day.today strong {
  color: white;
}
.week-day i {
  position: absolute;
  width: 3px;
  height: 3px;
  bottom: 6px;
  background: #f0a58a;
  border-radius: 50%;
}
.progress-card {
  background: #edf2e8;
  border: 1px solid #e4ebdd;
  padding: 26px 24px;
  border-radius: 18px;
  text-align: center;
}
.progress-card .eyebrow {
  font-size: 0.625rem;
  color: #627558;
  letter-spacing: 0.12em;
}
.progress-ring {
  width: 140px;
  height: 140px;
  margin: 18px auto;
  position: relative;
}
.progress-ring svg {
  width: 140px;
  height: 140px;
  transform: rotate(-90deg);
  overflow: visible;
}
.progress-ring circle {
  fill: none;
  stroke-width: 7px;
}
.ring-track {
  stroke: #dce6d5;
}
.ring-fill {
  stroke: #62875c;
  stroke-linecap: round;
  stroke-dasharray: 377;
  transition: stroke-dashoffset 0.75s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.progress-ring > div {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.progress-ring strong {
  font-family: 'Manrope', sans-serif;
  font-size: 2.125rem;
  font-weight: 600;
  letter-spacing: -0.06em;
}
.progress-ring span {
  color: #6b7e61;
  font-size: 0.75rem;
  margin-top: 3px;
}
.progress-card h3 {
  font-size: 1rem;
  font-weight: 650;
  letter-spacing: -0.025em;
}
.progress-card > p:last-child {
  color: #68775e;
  font-size: 0.8125rem;
  line-height: 1.7;
  margin-top: 8px;
}
.gentle-note {
  display: flex;
  align-items: start;
  gap: 12px;
  padding: 6px 10px;
  color: #839079;
}
.gentle-note > svg {
  margin-top: 4px;
  flex-shrink: 0;
}
.gentle-note p {
  color: #788671;
  font-size: 0.75rem;
  line-height: 1.75;
}
.gentle-note strong {
  font-weight: 500;
  color: #4b624c;
}
.task-error {
  margin: 18px 24px;
}
.task-loading {
  padding: 4px 26px;
}
.skeleton-task {
  display: flex;
  align-items: center;
  gap: 16px;
  height: 88px;
  border-bottom: 1px solid #edf0eb;
}
.skeleton-task > span {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  background: #edf2ed;
}
.skeleton-task > div {
  height: 36px;
  width: 65%;
  border-radius: 7px;
  background: linear-gradient(90deg, #f0f3ee, #fafbf9, #f0f3ee);
  background-size: 200% 100%;
  animation: shimmer 1.8s linear infinite;
}
.delete-preview {
  padding: 16px;
  background: #f5f7f3;
  border-radius: 12px;
  margin: 20px 0;
  color: #5c6f60;
  overflow-wrap: anywhere;
  max-height: 150px;
  overflow: auto;
}
.notification {
  display: flex;
  align-items: center;
  gap: 12px;
  position: fixed;
  z-index: 50;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 12px 8px 20px;
  border-radius: 14px;
  background: #173f35;
  color: white;
  box-shadow: 0 8px 40px #173f3526;
  width: max-content;
  max-width: calc(100% - 32px);
  font-size: 0.875rem;
}
.notification > svg {
  color: #c9dda9;
  flex-shrink: 0;
}
.notification .icon-button {
  color: #d4dfd3;
  width: 36px;
}
.notification .icon-button:hover {
  background: #ffffff12;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 12px);
}
.task-enter-active,
.task-leave-active,
.task-move {
  transition:
    opacity 0.25s,
    transform 0.3s;
}
.task-enter-from,
.task-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}
.task-leave-active {
  position: absolute;
  width: 100%;
}
@keyframes note-float {
  0%,
  100% {
    transform: translateY(0) rotate(-5deg);
  }
  50% {
    transform: translateY(-8px) rotate(-3deg);
  }
}
@keyframes sun-arrive {
  from {
    transform: translateY(20px) scale(0.9);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
@media (min-width: 1500px) {
  .banner-art {
    right: 7%;
  }
}
@media (max-width: 1250px) {
  .stat-number span {
    display: none;
  }
  .stat-card {
    padding: 20px;
  }
  .workspace-grid {
    grid-template-columns: minmax(0, 1fr) 255px;
    gap: 20px;
  }
  .task-filters {
    gap: 16px;
  }
}
@media (max-width: 1100px) {
  .workspace-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .day-aside {
    grid-template-columns: 1fr 1fr;
    align-items: stretch;
  }
  .gentle-note {
    grid-column: 1 / -1;
  }
  .week-card {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .week-strip {
    margin-top: 24px;
  }
  .week-day {
    padding: 16px 0 20px;
  }
  .progress-card {
    display: grid;
    grid-template-columns: 100px 1fr;
    text-align: left;
    align-items: center;
    column-gap: 20px;
    padding: 24px;
  }
  .progress-card .eyebrow {
    grid-column: 1 / -1;
  }
  .progress-ring {
    width: 100px;
    height: 100px;
    margin: 16px 0 0;
    grid-row: 2 / 4;
  }
  .progress-ring svg {
    width: 100px;
    height: 100px;
  }
  .progress-ring strong {
    font-size: 1.65rem;
  }
  .progress-ring span {
    font-size: 0.6875rem;
  }
  .progress-card h3 {
    margin-top: 12px;
  }
  .progress-card > p:last-child {
    font-size: 0.75rem;
  }
}
@media (max-width: 700px) {
  .home-intro {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
    margin-bottom: 24px;
  }
  .home-intro .button {
    min-height: 44px;
  }
  .day-banner {
    padding: 28px;
    min-height: 230px;
  }
  .banner-art {
    right: -125px;
    opacity: 0.65;
  }
  .banner-copy {
    max-width: 65%;
  }
  .banner-copy .eyebrow {
    max-width: 160px;
    font-size: 0.625rem;
    line-height: 1.8;
  }
  .banner-copy > p:last-child {
    font-size: 0.8125rem;
  }
  .floating-note {
    display: none;
  }
  .stats-grid {
    gap: 10px;
    margin: 18px 0 24px;
  }
  .stat-card {
    align-items: flex-start;
    flex-direction: column;
    padding: 16px;
    gap: 12px;
  }
  .stat-icon {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    font-size: 0.875rem;
  }
  .stat-number {
    font-size: 1.65rem;
  }
  .stat-label {
    font-size: 0.8125rem;
  }
  .day-aside {
    grid-template-columns: 1fr;
  }
  .week-card {
    padding: 22px;
  }
  .week-day {
    gap: 14px;
  }
  .progress-card {
    grid-template-columns: 110px 1fr;
  }
  .gentle-note {
    padding: 0 8px;
  }
  .notification {
    bottom: 90px;
  }
}
@media (max-width: 420px) {
  .home-intro .muted {
    font-size: 0.875rem;
  }
  .day-banner {
    padding: 24px;
  }
  .banner-copy {
    max-width: 75%;
  }
  .banner-art {
    right: -180px;
    opacity: 0.42;
  }
  .stat-card {
    padding: 14px 12px;
  }
  .stat-label {
    font-size: 0.75rem;
  }
  .panel-heading {
    padding: 22px 18px 18px;
  }
  .panel-heading p {
    font-size: 0.8125rem;
  }
  .task-tools {
    padding: 0 18px 16px;
    gap: 8px;
  }
  .sort-field select {
    font-size: 0.75rem;
    padding-left: 9px;
    padding-right: 26px;
    max-width: 120px;
  }
  .search-field {
    padding: 0 10px;
    gap: 8px;
  }
  .search-field input {
    font-size: 1rem;
  }
  .task-filters {
    padding: 0 18px;
    justify-content: space-between;
    gap: 9px;
  }
  .task-filters button {
    font-size: 0.75rem;
    gap: 4px;
  }
  .task-filters button > span {
    padding: 1px 4px;
  }
  .task-row {
    padding: 18px;
    gap: 12px;
  }
  .list-footer {
    padding: 16px 18px;
    font-size: 0.6875rem;
  }
  .empty-state {
    padding: 32px 20px;
  }
}
</style>
