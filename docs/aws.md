# Same Tongs on AWS

One Amplify Gen 3 app in `us-east-1`, with one managed backend, on the free plan. The command output on this page is
from 27 December 2026. It is shortened, and account numbers and keys are left out.

![Browser, Amplify Hosting, Amplify backend and Postgres](architecture.svg)

## The app

```text
$ aws amplifygen3 app get --app same-tongs
App overview
  App name:         same-tongs
  Install command:  npm ci
  Build command:    npx @aws-amplifygen3/adapter-nextjs
  Output dir:       .amplify

Backend
  Status:  READY
  Database usage:
    BCU-hours this month: 0.44

  ENVIRONMENT  BRANCH         MAX CAPACITY (BCU)  BACKUP RETENTION DAYS  AUTH
  preview      source-upload  1                   1                      set
  production   production     1                   1                      set

Environments
  NAME        TYPE        URL
  preview     PREVIEW     https://preview-5gzx--same-tongs.amplify.app
  production  PRODUCTION  https://same-tongs.amplify.app
```

The whole configuration is one file: [amplify.jsonc](../amplify.jsonc).

## Production deployments

```text
$ aws amplifygen3 deployment list --env production
DEPLOYMENT ID        ENVIRONMENT  STATUS     CREATED AT
8kpv6itjp0           production   SUCCEEDED  2026-12-27 12:24 IST
vtbhif5bhw           production   SUCCEEDED  2026-12-27 11:58 IST
nboiw5ao7d           production   SUCCEEDED  2026-12-27 04:07 IST
z6vor0mzs0           production   SUCCEEDED  2026-12-27 03:11 IST
kj7mquxwfi           production   SUCCEEDED  2026-12-27 02:57 IST
```

One deploy takes about half a minute: migrations first, then the build, then the pages.

```text
  ✓ Migrations applied in 7.0s (0 applied, 4 skipped)
  ✓ Built in 11s
  ✓ Deployed in 6.7s
  ✓ Deployment succeeded! (27s)
```

## The database

| Migration | What it adds |
| --- | --- |
| [`kitchens`](../migrations/20261226204000_kitchens.sql) | The kitchens table, a check that refuses a broken drawing, version and revision numbers, the limit of 20, row level security |
| [`spread_over_a_kitchen`](../migrations/20261226204002_spread_over_a_kitchen.sql) | The recursive query that follows an allergen through a kitchen, and the card built from it |
| [`pass_cards_and_sharing`](../migrations/20261226204005_pass_cards_and_sharing.sql) | Cards filled in by a trigger, share links, and the one function a visitor without an account may call |
| [`blacklight_checks`](../migrations/20261226204007_blacklight_checks.sql) | Saved powder checks |

```text
$ aws amplifygen3 migration list --env production
Migrations for environment 'production' of app 'same-tongs': 4 applied, 0 pending
```

The database linter (`aws amplifygen3 db lint`) reports nothing, but it skips the checks inside functions, because the
extension it needs for them is not installed. The database tests cover the functions instead.

### Who can do what

| | Visitor without an account | Signed-in owner | Another signed-in owner |
| --- | --- | --- | --- |
| Read a kitchen | No | Yes | No |
| Change a kitchen | No | Name and drawing only | No |
| Read a card | Only with its private link | Yes | Only with its private link |
| Write a card's result | No | No, the trigger does | No |
| Turn a share link on or off | No | Yes | No |

[`tests/db/access.test.ts`](../tests/db/access.test.ts) checks these rules against a real Postgres.

## What the pages send

```text
$ curl -sI https://same-tongs.amplify.app
HTTP/2 200
server: CloudFront
content-security-policy: default-src 'self'; script-src 'self' 'unsafe-inline'; … object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
strict-transport-security: max-age=63072000; includeSubDomains
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=(), geolocation=()
```

`'unsafe-inline'` stays for scripts because Next.js puts small start-up scripts into pages that are built ahead of time.

## What it costs

Nothing today. Hosting, sign-in and the database fit in the free plan. Routes are worked out in the visitor's browser, so a
busy day on the sample cafe costs no database time. When nobody has used the backend for 7 days, the free plan pauses it. The data is
kept, but a visit does not wake it. The same happens when the month's free database hours run out, and then it stays paused
until the first of the next month. After 7 quiet days, one command wakes it:

```bash
aws amplifygen3 backend resume --app same-tongs
```

## Agent Toolkit for AWS

Claude Code built and deployed this with the Amplify skill from Agent Toolkit for AWS.
[What it decided, what it ran and what we learned](built-with-agent-toolkit.md).
