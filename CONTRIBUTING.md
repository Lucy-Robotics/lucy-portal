# Contributing to lucy-portal

The [Lucy Robotics contributing guide](https://github.com/Lucy-Robotics/.github/blob/master/CONTRIBUTING.md) covers work packages (OpenProject), branches, commits, pull requests and reviews. This page adds what is specific to the portal.

## Setup

You need Node 22.18 or later (CI uses 22) and npm.

```sh
npm ci
cp .env.example .env
npm run dev
```

See the [README](README.md) for the environment variables.

## Checks

Run what CI runs before you push:

```sh
npm run lint
npm test
npm run build
npm run test:a11y
```

The accessibility scan needs Google Chrome. `.lucy/checks.json` holds the same list for tools.

## UI changes

CI captures every route in `tests/routes.ts` on desktop and phone and comments them on the pull request. Pull requests from forks get no comment: download the `screenshots` artifact of the CI run instead.

Attach before screenshots, and any state the capture does not reach, to the pull request.
