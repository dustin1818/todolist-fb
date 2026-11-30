<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { onAuthStateChanged } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { selectTasks, watchTasks, setTaskCompleted, removeTask } from '@/tasks'
import type { Task, TaskFilter, TaskSort } from '@/tasks'
import TaskOverview from '@/components/TaskOverview.vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faCheck,
  faCircleCheck,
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
import { auth } from '@/firebase'

const user = shallowRef(auth.currentUser)
const todoList = ref<Task[]>([])
const loading = ref(true)
const loadError = ref('')
const actionError = ref('')
const search = ref('')
const filter = ref<TaskFilter>('all')
const sort = ref<TaskSort>('newest')
const pendingIds = ref(new Set<string>())
const taskComposer = ref<InstanceType<typeof AddTodo> | null>(null)
const deleteDialog = ref<HTMLDialogElement | null>(null)
const taskToDelete = ref<Task | null>(null)
const notification = ref('')
const today = new Date()
let stopAuth: (() => void) | undefined
let stopTodos: (() => void) | undefined
let notificationTimer: ReturnType<typeof setTimeout> | undefined

const firstName = computed(() => {
  const name = user.value?.displayName || user.value?.email?.split('@')[0] || 'friend'
  return name.split(' ')[0]
})
const greeting =
  today.getHours() < 12 ? 'Good morning' : today.getHours() < 18 ? 'Good afternoon' : 'Good evening'
const activeTodos = computed(() => todoList.value.filter((todo) => !todo.completed))
const completedTodos = computed(() => todoList.value.filter((todo) => todo.completed))
const filters = computed<{ value: TaskFilter; label: string; count: number }[]>(() => [
  { value: 'all', label: 'All tasks', count: todoList.value.length },
  { value: 'active', label: 'In progress', count: activeTodos.value.length },
  { value: 'completed', label: 'Completed', count: completedTodos.value.length },
])
const visibleTodos = computed(() =>
  selectTasks(todoList.value, filter.value, search.value, sort.value),
)
const emptyTitle = computed(() => {
  if (search.value.trim()) return 'No matching tasks.'
  if (filter.value === 'completed') return 'No completed tasks yet.'
  if (filter.value === 'active' && todoList.value.length) return 'You’re all caught up.'
  return 'Start your list.'
})

function subscribeToTodos(currentUser: User | null) {
  stopTodos?.()
  todoList.value = []
  loadError.value = ''
  if (!currentUser) {
    loading.value = false
    return
  }

  loading.value = true
  stopTodos = watchTasks(
    currentUser.uid,
    (tasks) => {
      todoList.value = tasks
      loading.value = false
    },
    () => {
      loading.value = false
      loadError.value = 'Your tasks couldn’t be loaded. Check your connection and try again.'
    },
  )
}

function announce(message: string) {
  notification.value = message
  clearTimeout(notificationTimer)
  notificationTimer = setTimeout(() => {
    notification.value = ''
  }, 4000)
}

async function toggleCompleted(todo: Task) {
  if (pendingIds.value.has(todo.id)) return
  pendingIds.value.add(todo.id)
  actionError.value = ''
  const completed = !todo.completed
  try {
    await setTaskCompleted(todo.id, completed)
    announce(completed ? 'Task completed.' : 'Task moved back to in progress.')
  } catch {
    actionError.value = 'That change couldn’t be saved. Please try again.'
  } finally {
    pendingIds.value.delete(todo.id)
  }
}

function confirmDelete(todo: Task) {
  taskToDelete.value = todo
  actionError.value = ''
  deleteDialog.value?.showModal()
}

function closeDelete() {
  if (!pendingIds.value.has(taskToDelete.value?.id ?? '')) {
    deleteDialog.value?.close()
    taskToDelete.value = null
  }
}

async function deleteTodo() {
  const todo = taskToDelete.value
  if (!todo || pendingIds.value.has(todo.id)) return
  pendingIds.value.add(todo.id)
  actionError.value = ''
  try {
    await removeTask(todo.id)
    deleteDialog.value?.close()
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
  announce('Task added.')
}

function formatDate(timestamp: number | null) {
  if (timestamp === null) return ''
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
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
        <p class="welcome-label"><FontAwesomeIcon :icon="faSun" /> PERSONAL WORKSPACE</p>
        <h1>{{ greeting }}, {{ firstName }}<span class="coral-period">.</span></h1>
      </div>
      <AddTodo ref="taskComposer" @added="taskAdded" />
    </div>

    <TaskOverview
      :total="todoList.length"
      :completed="completedTodos.length"
      :available="!loading && !loadError"
    />

    <section class="tasks-panel" aria-labelledby="tasks-title">
      <div class="panel-heading">
        <div>
          <h2 id="tasks-title">Your tasks</h2>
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
          :class="{ 'is-completed': todo.completed }"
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
              ><span v-if="todo.createdAt !== null" class="meta-divider">·</span
              >{{ formatDate(todo.createdAt) }}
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
        <h3>{{ emptyTitle }}</h3>
        <p v-if="search.trim()">Try another word or clear your search.</p>
        <button v-if="search" class="button button-secondary" type="button" @click="search = ''">
          Clear search
        </button>
        <button
          v-else-if="filter !== 'completed'"
          class="button button-secondary"
          type="button"
          @click="taskComposer?.open()"
        >
          <FontAwesomeIcon :icon="faPlus" /> Add a task
        </button>
      </div>
    </section>

    <Footer />

    <Teleport to="body">
      <dialog
        ref="deleteDialog"
        class="app-dialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        @cancel.prevent="closeDelete"
      >
        <div class="dialog-heading">
          <h2 id="delete-title">Let this task go?</h2>
          <button
            class="icon-button"
            type="button"
            aria-label="Close delete confirmation"
            :disabled="pendingIds.has(taskToDelete?.id ?? '')"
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
            :disabled="pendingIds.has(taskToDelete?.id ?? '')"
            @click="closeDelete"
          >
            Keep task
          </button>
          <button
            class="button button-danger"
            type="button"
            :disabled="pendingIds.has(taskToDelete?.id ?? '')"
            @click="deleteTodo"
          >
            {{ pendingIds.has(taskToDelete?.id ?? '') ? 'Deleting…' : 'Delete task' }}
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
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
@media (max-width: 1250px) {
  .task-filters {
    gap: 16px;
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
  .notification {
    bottom: 90px;
  }
}
@media (max-width: 420px) {
  .home-intro .muted {
    font-size: 0.875rem;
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
  .empty-state {
    padding: 32px 20px;
  }
}
</style>
