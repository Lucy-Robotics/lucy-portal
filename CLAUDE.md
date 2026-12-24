# lucy-portal

Public website of Lucy Robotics: React, TypeScript and Vite. It presents the project and publishes the roadmap, blog and feedback forms, edited by maintainers signed in through Keycloak.

Team rules (branches, commits, PRs, reviews) come from the `lucy-guidelines` plugin enabled in `.claude/settings.json`.

## Commands

CI runs Node 22 and npm:

```sh
npm ci
npm run lint
npm test
npm run build
npm run test:a11y
npm run screenshots
npm run test:e2e
npm run dev
```

`test:a11y`, `screenshots` and `test:e2e` use the installed Google Chrome. CI does not run `test:e2e`.

`.lucy/checks.json` lists the checks to run before a push.

## Layout

- `src/pages`, `src/layouts`, `src/components`: routes and UI
- `src/lib`: API client, diagrams and the 3D robot scenes (`src/lib/robots`)
- `src/config`: environment and sign-in settings
- `src/types`: backend request and response types
- `tests/a11y`: axe scan against a mocked backend
- `tests/screenshots`, `scripts/screenshots`: PR screenshots and their publication
- `backend`: example token proxy for the backend

## Always

- Never move, torque-enable or take control of a real robot.
- The API paths and types in `src/lib/api.ts` and `src/types` are shared with [lucy-portal-backend](https://github.com/Lucy-Robotics/lucy-portal-backend). Check it before changing one.
- Never expose `KEYCLOAK_CLIENT_SECRET` to the client bundle.
- A new route goes in `tests/routes.ts`, so it is scanned and captured.
