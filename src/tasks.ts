import {
  getFirestore,
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { app } from './firebase.js'

const db = getFirestore(app)

/** The UI uses plain data. A pending or legacy task can have no creation date. */
export interface Task {
  id: string
  text: string
  completed: boolean
  createdAt: number | null
}

export type TaskFilter = 'all' | 'active' | 'completed'
export type TaskSort = 'newest' | 'oldest'

export function selectTasks(
  tasks: readonly Task[],
  filter: TaskFilter,
  search: string,
  sort: TaskSort,
): Task[] {
  const term = search.trim().toLowerCase()
  const matching = tasks.filter((task) => {
    if (filter === 'active' && task.completed) return false
    if (filter === 'completed' && !task.completed) return false
    return task.text.toLowerCase().includes(term)
  })
  const direction = sort === 'newest' ? -1 : 1
  return matching.sort((a, b) => direction * ((a.createdAt ?? 0) - (b.createdAt ?? 0)))
}

export function watchTasks(
  userId: string,
  receive: (tasks: Task[]) => void,
  failed: (error: Error) => void,
) {
  const ownedTasks = query(collection(db, 'todos'), where('userId', '==', userId))
  return onSnapshot(
    ownedTasks,
    (snapshot) => {
      const tasks: Task[] = []
      for (const item of snapshot.docs) {
        const data = item.data({ serverTimestamps: 'estimate' })
        // Skip malformed documents without breaking the rest of an existing list.
        if (typeof data.text !== 'string') continue
        tasks.push({
          id: item.id,
          text: data.text,
          completed: data.completed === true,
          createdAt:
            typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : null,
        })
      }
      receive(tasks)
    },
    failed,
  )
}

export function addTask(userId: string, text: string) {
  return addDoc(collection(db, 'todos'), {
    text,
    userId,
    completed: false,
    createdAt: serverTimestamp(),
  })
}

export function setTaskCompleted(id: string, completed: boolean) {
  return updateDoc(doc(db, 'todos', id), { completed })
}

export function removeTask(id: string) {
  return deleteDoc(doc(db, 'todos', id))
}
