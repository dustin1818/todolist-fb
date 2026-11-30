# Daylight

Daylight is a responsive Vue task planner. It uses Firebase Authentication for email, Google, and GitHub sign-in, Firestore for task storage, and OpenWeather for current conditions.

## Run locally

Install the locked dependencies with `npm ci`, then run `npm run dev`.

## How tasks work

`src/tasks.ts` owns the Firestore query and writes. It converts documents into a small TypeScript `Task` interface so views never need to understand Firestore timestamps. The exported `selectTasks` function filters and sorts without mutating the original list. No global task store is needed: only the home view subscribes to the list, and Firestore delivers updates after writes from either screen.

The home view owns its search, filter, dialogs, and feedback. The overview only takes counts as props. Login and registration share one form, and the router waits for Firebase to restore the session before entering a protected view.

## Verify

- `npm run typecheck` checks typed task code and Vue components. Existing JavaScript is supported.
- `npm run build` produces the production site in `dist/`.
- `npm run lint` checks and fixes lint issues. Use `npx eslint .` for a read-only check.
- With the development server running and Chrome installed, `npm run test:browser` exercises the authentication, task, and weather screens with mocked services. Set `QA_URL` if the server is not at `http://127.0.0.1:5173`. Screenshots go to the system temporary directory under `daylight-qa`.

The browser checks do not cover deployed Firebase provider settings, Firestore permissions, or live weather API availability. Use an authorized test account against the intended Firebase project to verify those integrations before deployment.
