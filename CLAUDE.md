# Working on Same Tongs

Same Tongs shows a small kitchen how an allergen travels by shared tools, and which change frees the most dishes. Start with `README.md`. `docs/plan.md` has the design decisions and `docs/tests.md` explains the tests.

## Commands (Node 24, see `.nvmrc`)

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build
npx next start --hostname localhost -p 3000 &     # after the build
npx playwright test sample start landing accessibility  # the browser tests that need no backend
```

- `npm run test:db` and the `account` browser tests need the local Amplify backend (`aws amplifygen3 local run`). If you cannot run them, say so in the pull request.
- Set `CHROME_PATH` if Chrome is not in its usual place.
- Without a graphics card the front page shows a picture instead of the 3D tongs. That is on purpose, so a machine without one cannot check how the 3D looks.

## Rules of the product

- Never call a dish or a kitchen safe. Say "route found" or "no route found in what you drew". `tests/words.test.ts` checks it.
- Never offer a change that opens a route for another allergen.
- The engine exists twice: `src/engine/` in TypeScript and a recursive query in `migrations/`. They must give the same answer. A migration that was applied is never edited; add a new one.
- The sample cafe must work without an account and without the backend.
- Keep the page light: no new dependency when a few lines will do, no trackers, and a layout shift of 0.
- Invent no users, results or test numbers. Sources are in `docs/evidence.md`.

## Pull requests

- One pull request per improvement, with its tests. Update the README and `docs/tests.md` when a fact or a number in them changes.
- CI must be green before a merge. Merging does not deploy: the owner deploys with `aws amplifygen3 deploy --env production --yes`.
