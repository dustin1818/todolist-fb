const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const base = process.env.QA_URL || 'http://127.0.0.1:5173'
const output = process.env.QA_SCREENSHOTS || path.join(require('node:os').tmpdir(), 'daylight-qa')
fs.mkdirSync(output, { recursive: true })
const user = { uid: 'qa-user', displayName: 'Alex Morgan', email: 'alex@example.com' }
const fixtures = [
  {
    id: 'task-1',
    text: 'Plan a little creative time',
    completed: false,
    userId: user.uid,
    createdAt: { seconds: 1795900000 },
  },
  {
    id: 'task-2',
    text: 'Take a walk outside',
    completed: false,
    userId: user.uid,
    createdAt: { seconds: 1795800000 },
  },
  {
    id: 'task-3',
    text: 'Make room for new ideas',
    completed: true,
    userId: user.uid,
    createdAt: { seconds: 1795700000 },
  },
  { id: 'legacy-bad', userId: user.uid, text: null },
  {
    id: 'private',
    text: 'ANOTHER USERS PRIVATE TASK',
    completed: false,
    userId: 'other-user',
    createdAt: { seconds: 1795600000 },
  },
]

function initializeMock({ initialUser, fixtures }) {
  const state = {
    auth: { currentUser: initialUser, authStateReady: async () => {} },
    tasks: structuredClone(fixtures),
    authListeners: new Set(),
    taskListeners: new Set(),
    calls: [],
    failure: '',
    delay: 0,
    snapshotFailure: false,
  }
  state.before = async (operation) => {
    state.calls.push(operation)
    if (state.delay) await new Promise((resolve) => setTimeout(resolve, state.delay))
    if (
      state.failure === operation ||
      (operation.startsWith('auth:') && state.failure.startsWith('auth/'))
    ) {
      const failure = state.failure
      state.failure = ''
      throw Object.assign(new Error(failure), { code: failure })
    }
  }
  state.setUser = (newUser) => {
    state.auth.currentUser = newUser
    state.authListeners.forEach((callback) => callback(newUser))
  }
  state.snapshot = (query) => {
    let tasks = state.tasks
    for (const constraint of query.constraints || []) {
      if (constraint.kind === 'where')
        tasks = tasks.filter((task) => task[constraint.field] === constraint.value)
    }
    const docs = tasks.map((task) => ({
      id: task.id,
      data: () => ({
        ...task,
        createdAt: task.createdAt
          ? {
              ...task.createdAt,
              toDate: () => new Date(task.createdAt.seconds * 1000),
              toMillis: () => task.createdAt.seconds * 1000,
            }
          : null,
      }),
    }))
    return {
      docs,
      empty: docs.length === 0,
      size: docs.length,
      forEach: (callback) => docs.forEach(callback),
    }
  }
  state.emitTasks = () =>
    state.taskListeners.forEach(({ query, callback }) => callback(state.snapshot(query)))
  window.__qa = state
}

const firebaseSource = `export const auth = window.__qa.auth; export const app = {};`
const authSource = `
const state = window.__qa;
export const getAuth = () => state.auth;
export const onAuthStateChanged = (auth, callback) => { state.authListeners.add(callback); queueMicrotask(() => { if(state.authListeners.has(callback)) callback(auth.currentUser) }); return () => state.authListeners.delete(callback) };
export const signInWithEmailAndPassword = async (auth, email, password) => { await state.before('auth:login'); const user = { uid:'qa-user', displayName:'Alex Morgan', email }; state.setUser(user); return { user } };
export const createUserWithEmailAndPassword = async (auth, email, password) => { await state.before('auth:signup'); const user = { uid:'qa-user', displayName:null, email }; state.setUser(user); return { user } };
export const updateProfile = async (user, profile) => { await state.before('auth:profile'); Object.assign(user, profile); state.setUser(user) };
export class GoogleAuthProvider { providerId = 'google.com' };
export class GithubAuthProvider { providerId = 'github.com' };
export const signInWithPopup = async (auth, provider) => { await state.before('auth:'+provider.providerId); const user = { uid:'qa-user', displayName:'Alex Morgan', email:'alex@example.com' }; state.setUser(user); return { user } };
export const sendPasswordResetEmail = async () => { await state.before('auth:reset') };
export const signOut = async () => { await state.before('auth:logout'); state.setUser(null) };
`
const firestoreSource = `
const state = window.__qa;
export const getFirestore = () => ({});
export const collection = (db, name) => ({ name, constraints: [] });
export const where = (field, operator, value) => ({ kind:'where', field, operator, value });
export const orderBy = (field, direction) => ({ kind:'orderBy', field, direction });
export const query = (collection, ...constraints) => ({ ...collection, constraints });
export const doc = (db, collection, id) => ({ id });
export const serverTimestamp = () => ({ seconds: Math.floor(Date.now()/1000) });
export const onSnapshot = (query, callback, error) => { const listener = { query, callback, error }; state.taskListeners.add(listener); state.calls.push({ operation:'subscribe', query }); queueMicrotask(() => { if(state.taskListeners.has(listener)) { if(state.snapshotFailure) error({code:'permission-denied'}); else callback(state.snapshot(query)); } }); return () => state.taskListeners.delete(listener); };
export const addDoc = async (collection, data) => { await state.before('add'); const id = 'new-'+Date.now(); state.tasks.push({id, ...data}); state.emitTasks(); return { id } };
export const updateDoc = async (doc, data) => { await state.before('update'); Object.assign(state.tasks.find(task => task.id === doc.id), data); state.emitTasks() };
export const deleteDoc = async (doc) => { await state.before('delete'); state.tasks = state.tasks.filter(task => task.id !== doc.id); state.emitTasks() };
`

async function createPage(browser, initialUser = null, viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
  await context.addInitScript(initializeMock, { initialUser, fixtures })
  await context.route('**/src/firebase.js*', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: firebaseSource }),
  )
  await context.route('**/firebase_auth.js*', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: authSource }),
  )
  await context.route('**/firebase_firestore.js*', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: firestoreSource }),
  )
  await context.route('**/api.openweathermap.org/**', (route) => {
    const query = new URL(route.request().url()).searchParams.get('q')
    if (query?.includes('Missing'))
      return route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'city not found' }),
      })
    return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        id: 1701668,
        name: query?.includes('Tokyo') ? 'Tokyo' : 'Makati',
        sys: { country: query?.includes('Tokyo') ? 'JP' : 'PH' },
        main: { temp: 29, feels_like: 31, humidity: 72 },
        wind: { speed: 3 },
        clouds: { all: 24 },
        weather: [{ main: 'Clear', description: 'clear sky' }],
        dt: 1795900000,
      }),
    })
  })
  // Block any accidental calls to production authentication or Firestore.
  await context.route(
    /https:\/\/(identitytoolkit|securetoken|firestore)\.googleapis\.com\//,
    (route) => route.abort(),
  )
  await context.route('https://fonts.googleapis.com/**', (route) => route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  return { page, context, errors }
}

async function assertNoOverflow(page, label) {
  const measurements = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
  }))
  assert.ok(
    measurements.scrollWidth <= measurements.width + 1,
    `${label}: ${JSON.stringify(measurements)}`,
  )
}

async function authTests(browser) {
  const { page, context, errors } = await createPage(browser)
  await page.goto(base + '/login')
  await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  assert.equal(
    await page.evaluate(() => window.__qa.calls.includes('auth:login')),
    false,
    'Empty login must not submit',
  )
  await page.locator('#auth-email').fill('alex@example.com')
  await page.locator('#auth-password').fill('secure-password')
  await page.getByRole('button', { name: 'Show password' }).click()
  assert.equal(await page.locator('#auth-password').getAttribute('type'), 'text')
  await page.getByRole('button', { name: 'Hide password' }).click()
  assert.equal(await page.locator('#auth-password').getAttribute('type'), 'password')
  await page.evaluate(() => {
    window.__qa.failure = 'auth/invalid-credential'
  })
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'do not match' }).waitFor()
  assert.equal(await page.locator('#auth-password').inputValue(), 'secure-password')
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await page.getByRole('status').filter({ hasText: 'password reset link' }).waitFor()
  await page.evaluate(() => {
    window.__qa.failure = 'auth/popup-closed-by-user'
  })
  await page.getByRole('button', { name: 'Google', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'window was closed' }).waitFor()
  await page.evaluate(() => {
    window.__qa.delay = 350
  })
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  assert.equal(await page.getByRole('button', { name: 'Google', exact: true }).isDisabled(), true)
  await page.waitForURL('**/home')
  assert.equal(await page.evaluate(() => window.__qa.auth.currentUser.email), 'alex@example.com')
  await page
    .getByRole('button', { name: 'Sign out', exact: true })
    .filter({ visible: true })
    .click()
  await page.waitForURL('**/login')
  await page.evaluate(() => {
    localStorage.setItem('user', JSON.stringify({ uid: 'stale' }))
  })
  await page.goto(base + '/home')
  await page.waitForURL('**/login')
  assert.deepEqual(errors, [], 'Login page JavaScript errors')
  await context.close()

  const signup = await createPage(browser)
  await signup.page.goto(base + '/signup')
  await signup.page.locator('#auth-name').fill('  Alex Morgan  ')
  await signup.page.locator('#auth-email').fill('alex@example.com')
  await signup.page.locator('#auth-password').fill('secure-password')
  await signup.page.getByRole('button', { name: 'Create your account', exact: true }).click()
  await signup.page.waitForURL('**/home')
  assert.equal(
    await signup.page.evaluate(() => window.__qa.auth.currentUser.displayName),
    'Alex Morgan',
  )
  assert.deepEqual(signup.errors, [])
  await signup.context.close()

  for (const provider of ['Google', 'GitHub']) {
    const social = await createPage(browser)
    await social.page.goto(base + '/login')
    await social.page.getByRole('button', { name: provider, exact: true }).click()
    await social.page.waitForURL('**/home')
    assert.equal(
      await social.page.evaluate(() => window.__qa.calls.at(0)),
      'auth:' + provider.toLowerCase() + '.com',
    )
    assert.deepEqual(social.errors, [])
    await social.context.close()
  }
  console.log(
    'PASS authentication: validation, reveal, errors, reset, popup cancellation, loading, sign-in, signup name, logout, stale cache protection',
  )
}

// Vue keeps leaving rows in the DOM until their transitions finish.
async function waitForTaskCount(page, count) {
  await page.waitForFunction(
    (expected) => document.querySelectorAll('.task-list .task-row').length === expected,
    count,
  )
}

async function taskTests(browser) {
  const { page, context, errors } = await createPage(browser, user)
  await page.goto(base + '/home')
  const list = page.getByRole('list', { name: 'Tasks', exact: true })
  await list.waitFor()
  assert.equal(await page.getByText('ANOTHER USERS PRIVATE TASK').count(), 0)
  await waitForTaskCount(page, 3)
  await page.getByRole('button', { name: 'New task', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'One small step.' })
  await dialog.waitFor()
  assert.equal(
    await page.locator('#todoInput').evaluate((element) => element === document.activeElement),
    true,
  )
  await page.locator('#todoInput').fill('  A brand new idea  ')
  await page.evaluate(() => {
    window.__qa.failure = 'add'
  })
  await dialog.getByRole('button', { name: 'Add task', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  assert.equal(await page.locator('#todoInput').inputValue(), '  A brand new idea  ')
  await dialog.getByRole('button', { name: 'Add task', exact: true }).click()
  await dialog.waitFor({ state: 'hidden' })
  await list.getByText('A brand new idea', { exact: true }).waitFor()
  await waitForTaskCount(page, 4)
  const checkbox = page.getByRole('checkbox', { name: 'Complete A brand new idea', exact: true })
  await checkbox.click()
  await page.getByRole('checkbox', { name: 'Reopen A brand new idea', exact: true }).waitFor()
  assert.equal(
    await page.evaluate(
      () => window.__qa.tasks.find((task) => task.text === 'A brand new idea').completed,
    ),
    true,
  )
  await page.getByRole('checkbox', { name: 'Reopen A brand new idea', exact: true }).click()
  await checkbox.waitFor()
  assert.equal(
    await page.evaluate(
      () => window.__qa.tasks.find((task) => task.text === 'A brand new idea').completed,
    ),
    false,
  )
  await page.getByRole('searchbox', { name: 'Search tasks' }).fill('creative')
  await waitForTaskCount(page, 1)
  await page.getByRole('searchbox', { name: 'Search tasks' }).fill('nothing matches this')
  await list.waitFor({ state: 'hidden' })
  await page.getByRole('searchbox', { name: 'Search tasks' }).fill('')
  await page
    .getByRole('group', { name: 'Filter tasks' })
    .getByRole('button', { name: /Completed/ })
    .click()
  await waitForTaskCount(page, 1)
  await page
    .getByRole('group', { name: 'Filter tasks' })
    .getByRole('button', { name: /In progress/ })
    .click()
  await waitForTaskCount(page, 3)
  await page
    .getByRole('group', { name: 'Filter tasks' })
    .getByRole('button', { name: /All tasks/ })
    .click()
  await page.getByRole('combobox', { name: 'Sort tasks' }).selectOption('oldest')
  assert.equal(
    await list
      .locator('.task-row')
      .first()
      .getByText('Make room for new ideas', { exact: true })
      .count(),
    1,
  )
  await page.getByRole('button', { name: 'Delete A brand new idea', exact: true }).click()
  const deletion = page.getByRole('dialog', { name: 'Let this task go?' })
  await deletion.getByRole('button', { name: 'Keep task', exact: true }).click()
  assert.equal(await list.getByText('A brand new idea', { exact: true }).count(), 1)
  await page.getByRole('button', { name: 'Delete A brand new idea', exact: true }).click()
  await deletion.getByRole('button', { name: 'Delete task', exact: true }).click()
  await deletion.waitFor({ state: 'hidden' })
  await list.getByText('A brand new idea', { exact: true }).waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'New task', exact: true }).click()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(
    await page
      .getByRole('button', { name: 'New task', exact: true })
      .evaluate((element) => element === document.activeElement),
    true,
  )
  assert.deepEqual(errors, [], 'Task page JavaScript errors')
  await context.close()
  console.log(
    'PASS tasks: user scope, create/error recovery, complete/reopen, search, filters, sorting, delete/cancel, dialog focus/Escape',
  )
}

async function responsiveTests(browser) {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 820 },
  ]) {
    const auth = await createPage(browser, null, viewport)
    for (const route of ['login', 'signup']) {
      await auth.page.goto(base + '/' + route)
      await auth.page.locator('#auth-email').waitFor()
      await assertNoOverflow(auth.page, route + ' ' + viewport.width)
      await auth.page.screenshot({
        path: path.join(output, route + '-' + viewport.width + '.png'),
        fullPage: true,
      })
    }
    assert.deepEqual(auth.errors, [])
    await auth.context.close()
    const workspace = await createPage(browser, user, viewport)
    await workspace.page.goto(base + '/home')
    await workspace.page.getByRole('list', { name: 'Tasks', exact: true }).waitFor()
    await assertNoOverflow(workspace.page, 'home ' + viewport.width)
    await workspace.page.screenshot({
      path: path.join(output, 'home-' + viewport.width + '.png'),
      fullPage: true,
    })
    await workspace.page.getByRole('button', { name: 'New task', exact: true }).click()
    await assertNoOverflow(workspace.page, 'dialog ' + viewport.width)
    await workspace.page.screenshot({
      path: path.join(output, 'dialog-' + viewport.width + '.png'),
      fullPage: true,
    })
    await workspace.page.keyboard.press('Escape')
    await workspace.page.getByRole('link', { name: 'Weather', exact: true }).click()
    await workspace.page.getByRole('region', { name: 'Current weather' }).waitFor()
    await assertNoOverflow(workspace.page, 'weather ' + viewport.width)
    assert.match(await workspace.page.locator('.weather-metrics').innerText(), /11\s*km\/h/)
    await workspace.page.screenshot({
      path: path.join(output, 'weather-' + viewport.width + '.png'),
      fullPage: true,
    })
    if (viewport.width === 1440) {
      await workspace.page.getByRole('textbox', { name: 'Find your city' }).fill('Missing city')
      await workspace.page.getByRole('button', { name: 'Check weather', exact: true }).click()
      await workspace.page.getByRole('alert').filter({ hasText: 'find that city' }).waitFor()
      assert.match(await workspace.page.locator('.location-name').innerText(), /Makati/)
      await workspace.page.getByRole('textbox', { name: 'Find your city' }).fill('Tokyo, JP')
      await workspace.page.getByRole('button', { name: 'Check weather', exact: true }).click()
      await workspace.page.locator('.location-name').filter({ hasText: 'Tokyo' }).waitFor()
      await workspace.page.getByRole('link', { name: 'My tasks', exact: true }).click()
      await workspace.page.getByRole('list', { name: 'Tasks', exact: true }).waitFor()
      assert.equal(
        await workspace.page.evaluate(() => window.__qa.taskListeners.size),
        1,
        'Exactly one task listener after navigation',
      )
    }
    assert.deepEqual(workspace.errors, [])
    await workspace.context.close()
    console.log('PASS responsive ' + viewport.width + 'px: login, signup, home, dialog, weather')
  }
}

;(async () => {
  const browser = await chromium.launch({
    channel: process.env.QA_BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  try {
    await authTests(browser)
    await taskTests(browser)
    await responsiveTests(browser)
    console.log('ALL CHECKS PASSED. Screenshots: ' + output)
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
