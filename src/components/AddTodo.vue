<script setup>
import { ref } from 'vue'
import { auth, db } from '@/firebase'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { faPlus, faXmark, faLeaf } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

const emit = defineEmits(['added'])
const dialog = ref(null)
const newTodo = ref('')
const saving = ref(false)
const error = ref('')

function open() {
  error.value = ''
  dialog.value.showModal()
}

function close() {
  if (!saving.value) dialog.value.close()
}

async function onSubmit() {
  if (saving.value) return
  const text = newTodo.value.trim()
  if (!text) {
    error.value = 'Give your task a name to get started.'
    return
  }
  if (!auth.currentUser) {
    error.value = 'Your session has ended. Please sign in again.'
    return
  }

  saving.value = true
  error.value = ''
  try {
    await addDoc(collection(db, 'todos'), {
      text,
      createdAt: serverTimestamp(),
      userId: auth.currentUser.uid,
      completed: false,
    })
    newTodo.value = ''
    dialog.value.close()
    emit('added')
  } catch {
    error.value = 'We couldn’t save your task. Check your connection and try again.'
  } finally {
    saving.value = false
  }
}

defineExpose({ open })
</script>

<template>
  <button class="button button-coral" type="button" @click="open">
    <FontAwesomeIcon :icon="faPlus" /> New task
  </button>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog"
      aria-labelledby="new-task-title"
      @cancel.prevent="close"
      @click="$event.target === dialog && close()"
    >
      <div class="task-dialog-icon"><FontAwesomeIcon :icon="faLeaf" /></div>
      <div class="dialog-heading">
        <h2 id="new-task-title">One small step.</h2>
        <button
          class="icon-button"
          type="button"
          aria-label="Close new task"
          :disabled="saving"
          @click="close"
        >
          <FontAwesomeIcon :icon="faXmark" />
        </button>
      </div>
      <p class="muted dialog-description">Clear your mind. Give that thought a place to land.</p>
      <form @submit.prevent="onSubmit">
        <div class="field">
          <label for="todoInput">What would you like to do?</label>
          <textarea
            id="todoInput"
            v-model="newTodo"
            placeholder="e.g. Make time for a little creativity"
            maxlength="500"
            rows="3"
            required
            autofocus
            :disabled="saving"
            :aria-invalid="!!error"
            :aria-describedby="error ? 'task-error' : 'task-hint'"
          ></textarea>
          <div id="task-hint" class="input-hint">
            <span>Big ideas start with small tasks.</span><span>{{ newTodo.length }}/500</span>
          </div>
        </div>
        <p v-if="error" id="task-error" class="form-message error" role="alert">{{ error }}</p>
        <div class="dialog-actions">
          <button class="button button-secondary" type="button" :disabled="saving" @click="close">
            Cancel
          </button>
          <button class="button button-primary" type="submit" :disabled="saving">
            <span v-if="saving" class="spinner" aria-hidden="true"></span
            >{{ saving ? 'Saving…' : 'Add task' }}
          </button>
        </div>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.task-dialog-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 16px;
  background: #edf3e9;
  color: #416844;
  margin-bottom: 20px;
}
.dialog-description {
  margin-bottom: 28px;
}
textarea {
  resize: vertical;
  min-height: 110px;
  max-height: 35dvh;
  line-height: 1.6;
}
.input-hint {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--color-muted);
  font-size: 0.75rem;
}
.form-message {
  margin-top: 16px;
}
</style>
