# Bombadil property-based UI testing

[Bombadil](https://antithesishq.github.io/bombadil/) is property-based
testing for web UIs from Antithesis. Instead of scripted Playwright paths,
you state properties that must always hold, and Bombadil drives Chrome
randomly through the app (clicks, typing, scroll, back/forward/reload,
viewport resizing, odd timings) checking every property on every state it
captures. It complements the unit and e2e suites; it does not replace them.

Adopted Jan 2027 after an evaluation run (27 minutes, roughly 6,900
actions, public and authenticated) found zero real bugs and one minor
accessibility defect, fixed in PR #594.

## What's here

- `specification.ts` — the properties and actions. Default properties
  (no uncaught exceptions, no unhandled promise rejections, no console
  errors, no HTTP 4xx/5xx) plus three PatternSpell invariants: the global
  error boundary never renders, every page ends up with a non-empty title,
  and every pattern chart column has a non-empty header. Actions are the
  defaults with Sign out, Privacy, Terms, and external-site clicks
  filtered out (the evaluation showed footer links eating 31-48% of clicks
  and Sign out truncating authenticated coverage).
- `seed.mjs` — seeds the e2e teacher and a few word lists into DynamoDB
  Local and prints the session cookie Bombadil should start with. Same
  minted-JWT approach as `e2e/helpers/auth.ts`; no auth bypass in app code.

## CI

`.github/workflows/bombadil.yml` runs on every PR (3 minutes), nightly
(15 minutes), and on manual dispatch (15 minutes), authenticated from
`/home` against a production build with DynamoDB Local. On failure it
uploads the Bombadil trace and server log as an artifact; inspect a trace
locally with `npx bombadil browser inspect <trace.bin>`. The job is a
required check on `main` (Donray made it one on Jan 1, 2027): a
property violation blocks the merge like any other required check.

## Running locally

Prerequisites:

- Chrome or Chromium on your `PATH` as `google-chrome` or `chromium`.
  Bombadil does not bundle a browser. (On the dev VM, Playwright's
  Chromium works: symlink `~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome`
  as `google-chrome` somewhere on `PATH`.)
- DynamoDB Local on port 8000 (`docker run -p 8000:8000 amazon/dynamodb-local`,
  or dynalite where docker is unavailable), tables created with
  `npm run create-tables`.
- The app running on port 3200 with the test environment, e.g.:

  ```sh
  export DYNAMODB_ENDPOINT=http://localhost:8000
  export AUTH_DYNAMODB_ID=e2edummyid0000000001
  export AUTH_DYNAMODB_SECRET=e2edummysecret00000000000000000000000001
  export NEXTAUTH_SECRET=bombadil-local-secret
  export NEXTAUTH_URL=http://localhost:3200
  export GOOGLE_CLIENT_ID=e2e-dummy GOOGLE_CLIENT_SECRET=e2e-dummy
  export COGNITO_CLIENT_ID=e2e-dummy COGNITO_CLIENT_SECRET=e2e-dummy
  export COGNITO_ISSUER=https://cognito-idp.us-east-1.amazonaws.com/e2e-dummy
  npm run build && npm run start -- -p 3200
  ```

Then seed and run:

```sh
COOKIE=$(BASE_URL=http://localhost:3200 node bombadil/seed.mjs)
BOMBADIL_COOKIE="$COOKIE" npm run test:bombadil
```

`test:bombadil` runs 3 minutes authenticated from `/home` with
`--exit-on-violation`. Override the duration with `BOMBADIL_TIME_LIMIT`
(e.g. `15m`). Exit codes: 0 clean, 2 violations found, 1 setup error.

**Never point Bombadil at production.** It clicks and types randomly and
mutates data: the evaluation run deleted and created word lists. Local or
CI only, against throwaway data.
