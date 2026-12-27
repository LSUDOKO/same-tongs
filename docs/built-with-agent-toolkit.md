# Built with Agent Toolkit for AWS

Same Tongs was built by Claude Code with the **AWS Amplify skill** from Agent Toolkit for AWS.
This page says what the skill decided, what it ran, and what we learned.

## What the skill decided

| Question | Its answer | Where to see it |
| --- | --- | --- |
| Which generation of Amplify? | Gen 3, for any new web app. | `amplify.jsonc` in the project root |
| Where do accounts and data go? | The managed backend: Postgres and email sign-in on the free Basic plan. | `amplify.jsonc`, `migrations/` |
| How does the browser reach data? | Straight to the backend with a publishable key. Row level security is the guard. | `src/lib/backend.ts`, the policies in `migrations/` |
| How do schema changes ship? | Migration files, never edited once applied. | `migrations/*.sql` |

## What it ran

```bash
aws amplifygen3 create                       # the app and its backend
aws amplifygen3 local run                    # Postgres, sign-in and mail on a laptop
aws amplifygen3 local db query --file q.sql  # database tests, compared with the TypeScript engine
aws amplifygen3 deploy --env preview --yes   # a shareable copy
aws amplifygen3 db lint --env preview        # checks on the live schema
aws amplifygen3 deploy --env production --yes
```

## What we learned

- **Test the sign-in the way it runs in production.** On a laptop the page and the backend share a host, so
  cookies just work. On Amplify they do not. We now run the browser tests with the backend on another host.
- **Let the database do the sum.** The pass card is worked out inside Postgres, so an edited page cannot
  publish a card that says less than the drawing does.
- **Plan for a paused backend.** On the free plan AWS pauses a backend that nobody has used for 7 days, and a visit does
  not wake it: someone has to run `aws amplifygen3 backend resume`. The sample cafe needs no backend at all, so it keeps
  working.
