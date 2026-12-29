<p align="center">
  <img src="docs/brand/icon.png" alt="Same Tongs logo: a pair of tongs with glowing tips" width="112">
</p>

<h1 align="center">Same Tongs</h1>

<p align="center">
  <b>The chips have no nuts in them. The tongs do.</b><br>
  See how an allergen travels through a small kitchen, and the one change that frees the most dishes.
</p>

<p align="center">
  <img alt="Live on AWS Amplify" src="https://img.shields.io/badge/AWS%20Amplify%20Gen%203-live-7b4dff?style=for-the-badge&labelColor=1d1230">
  <a href="docs/tests.md"><img alt="95 tests" src="https://img.shields.io/badge/tests-95-a5cc1f?style=for-the-badge&labelColor=1d1230"></a>
  <a href="https://github.com/LSUDOKO/same-tongs/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/LSUDOKO/same-tongs/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=1d1230"></a>
  <a href="#fast-and-open-to-everyone"><img alt="Lighthouse accessibility 100" src="https://img.shields.io/badge/accessibility-100-a5cc1f?style=for-the-badge&labelColor=1d1230"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-ff5a3c?style=for-the-badge&labelColor=1d1230"></a>
</p>

<p align="center">
  <a href="https://same-tongs.amplify.app"><b>Website</b></a> ·
  <a href="https://same-tongs.amplify.app/kitchen"><b>Open the sample cafe</b></a> ·
  <a href="#try-it-in-two-minutes">Two-minute tour</a> ·
  <a href="#how-it-runs-on-aws">AWS architecture</a> ·
  <a href="docs/tests.md">Every test</a> ·
  <a href="docs/proof/README.md">Screenshots</a> ·
  <a href="docs/evidence.md">Evidence</a>
</p>

<p align="center">
  <img src="docs/brand/banner.jpg" alt="Same Tongs. See where an allergen travels, and the one change that stops it." width="100%">
</p>

Built for the **Amplify Your Ideas** competition with **Agent Toolkit for AWS** and **AWS Amplify**. The sample cafe
opens without an account.

<p align="center">
  <a href="https://same-tongs.amplify.app/kitchen"><img src="docs/media/trailer.webp" alt="Trailer: tongs turn the satay and then lift the chips, the lights go off, everything peanuts can reach glows, and the route from satay to tongs to chips lights up" width="100%"></a><br>
  <sub>Pieces of the film. The kitchen is drawn in code. Every app screen in it is a recording of the working app.</sub>
</p>

## Links

| What | Where |
| --- | --- |
| **Live app**, on Amplify Hosting | [same-tongs.amplify.app](https://same-tongs.amplify.app) |
| **Sample cafe**, no account needed | [same-tongs.amplify.app/kitchen](https://same-tongs.amplify.app/kitchen) |
| Draw your own kitchen, no account needed | [same-tongs.amplify.app/start](https://same-tongs.amplify.app/start) |
| Keep it in a free account and share cards | [same-tongs.amplify.app/mine](https://same-tongs.amplify.app/mine) |
| What we keep about you | [same-tongs.amplify.app/privacy](https://same-tongs.amplify.app/privacy) |
| The AWS part, with real command output | [docs/aws.md](docs/aws.md) |
| How Agent Toolkit for AWS was used | [docs/built-with-agent-toolkit.md](docs/built-with-agent-toolkit.md) |
| All 95 tests, by name | [docs/tests.md](docs/tests.md) |
| 21 screenshots with captions | [docs/proof](docs/proof/README.md) |
| A source for every research number | [docs/evidence.md](docs/evidence.md) |
| Security policy | [SECURITY.md](SECURITY.md) |

## In one minute

**The problem.** A guest says they are allergic to peanuts and asks for chips. Potato, oil, salt: no nuts, so the
kitchen says yes. But the tongs that lift the chips have just turned the satay. In one registry of 2,822 people,
**53.9% of restaurant reactions happened after staff had been told** about the allergy. Allergen charts list recipes.
They do not show the tongs.

**What Same Tongs does.** You draw your kitchen once: the tools, and what each dish touches. Pick an allergen and the
lights go off. Everything it can reach glows, and every dish shows its route. Then the app tries changes one at a time
and puts the one that frees the most dishes first.

| Claim | Result | Check it |
| --- | --- | --- |
| It finds routes a recipe hides | In the sample cafe, peanuts are in 1 dish and reach **6 more** | [Open the cafe](https://same-tongs.amplify.app/kitchen), press Peanuts |
| It finds the change that matters | A second pair of tongs, **$6**, frees **4 of the 6**. Three changes free all 6 | [Results for every allergen](#what-it-finds-in-the-sample-cafe) |
| The answer is worked out twice | Browser and database agree on **1,000 of 1,000** random kitchens | [The test](tests/db/spread.test.ts) |
| The rules match real days | The engine matches acting out every possible day in **1,500 random kitchens** | [The test](tests/spread.test.ts) |
| It sees when one change is not enough | Pairs match trying **every** two changes in random kitchens | [The test](tests/changes.test.ts) |
| A fix never opens a new route | A change or pair that would open one for any other allergen is left out | [The test](tests/changes.test.ts) |
| An edited page cannot soften a card | The card is worked out inside Postgres by a trigger | [The migration](migrations/20261226204005_pass_cards_and_sharing.sql) |
| It never calls a dish safe | A test fails if a screen, card or sentence says so | [The test](tests/words.test.ts) |
| Anyone can use it | Lighthouse accessibility **100** on phone and desktop | [The scores](#fast-and-open-to-everyone) |

## Try it in two minutes

1. Open the [sample cafe](https://same-tongs.amplify.app/kitchen) and press **Peanuts**. The lights go off and six dishes glow.
2. Tap **Chips** on the rail. Read the route: satay, tongs, chips.
3. Press **Find the change that stops it**, then **Make this change** three times. No routes are left.
4. Open **Blacklight** and tap the side towel. It glows, and nobody drew it. The app asks which touch is missing.
5. Open **Card**. That is what a server sees at the pass.
6. Press **Draw yours**. Pick the made-up sandwich bar or food truck, press an allergen, and change it until it is your kitchen.

## See it working

Recorded from the live site on 27 December 2026. Real clicks, real answers.

### Spread: the lights go off

<img src="docs/media/spread.webp" alt="Pressing Peanuts turns the lights off. Tools and dishes glow, a six appears, and tapping the chips draws the route through the tongs" width="100%">

### Fix: one change at a time

<img src="docs/media/fix.webp" alt="The Fix view: a second pair of tongs frees four dishes, swapping two morning jobs frees one, a second spoon frees the last. No routes left for peanuts" width="100%">

<table>
<tr>
<td width="50%"><b>Draw your bench</b><br><img src="docs/media/draw.webp" alt="Dragging the tongs next to the fryer, then tapping the tools that the chips touch"></td>
<td width="50%"><b>Catch the touch nobody drew</b><br><img src="docs/media/towel.webp" alt="Marking the side towel as glowing. The app says nothing drawn explains it and offers the missing touch"></td>
</tr>
</table>

<table>
<tr>
<td width="25%"><b>A server's phone</b><br><img src="docs/media/pass.webp" alt="A phone opens the shared card and picks Peanuts"></td>
<td width="25%"><b>The kitchen changed</b><br><img src="docs/media/stale.webp" alt="The same card with a red notice: out of date, the kitchen changed after this card was confirmed"></td>
<td width="50%"><b>Confirmed by a person, shared by a link</b><br><a href="docs/proof/18-card-confirmed-and-shared.jpg"><img src="docs/proof/18-card-confirmed-and-shared.jpg" alt="The Card view with a confirmed card, a QR code and the team link"></a></td>
</tr>
</table>

<sub>Sharing needs an account, so the phone recordings and the card on the right use the same build on a laptop, with a throwaway test account.</sub>

### Before you trust a drawing, check the kitchen

<img src="docs/media/powder-simulation.webp" alt="Simulation: UV powder on a practice plate of satay, tongs lift it, and with the lights off the tongs and a towel glow" width="100%">

<sub>This scene is a **simulation**, drawn in code. The method is real: washable UV powder on a practice plate, one normal round, lights off. We have not filmed it in a working kitchen yet.</sub>

## All features

| Feature | What it does | Code | Proof |
| --- | --- | --- | --- |
| **Start without an account** | Two made-up kitchens and an empty bench. The first answer takes three presses. The drawing stays in the browser until you copy it to an account | [starts.ts](src/engine/starts.ts) | [Screen](docs/proof/20-start-without-account.jpg) |
| **Draw** | Paste a menu, bullets and prices are left out. Drag tools, tap touches in order, add full washes, undo with a button or Ctrl+Z | [Draw.tsx](src/components/workspace/Draw.tsx) | [Screen](docs/proof/09-draw.jpg) |
| **Spread** | Everything an allergen can reach, and the shortest route to any dish, for the 14 allergens on EU menus | [spread.ts](src/engine/spread.ts) | [Screen](docs/proof/06-route-to-the-chips.jpg) |
| **Fix** | Tries second tools, full washes and swapped morning jobs. Ranks by dishes freed, then by effort. When no single change helps, it finds two that work together | [changes.ts](src/engine/changes.ts) | [Screen](docs/proof/07-fix-ranked.jpg) |
| **Blacklight** | Compares a real powder check with the drawing. A glow can add a route. A dark tool never removes one | [blacklight.ts](src/engine/blacklight.ts) | [Screen](docs/proof/10-blacklight.jpg) |
| **Card** | One card per allergen, on paper or by link and QR code, signed with a first name | [CardView.tsx](src/components/workspace/CardView.tsx) | [Screen](docs/proof/18-card-confirmed-and-shared.jpg) |
| **Out of date** | A card says so when a route could have changed. An open phone checks again every minute | [pass.tsx](src/app/pass/pass.tsx) | [Screen](docs/proof/16-phone-card-out-of-date.jpg) |
| **My kitchens** | Up to 20 kitchens an account, with copy, delete and "Copy the sample" | [mine.tsx](src/app/mine/mine.tsx) | [Screen](docs/proof/19-my-kitchens.jpg) |
| **Nothing gets lost** | Saves again after a dropped connection, and warns when two tabs edit the same kitchen | [use-kitchen.ts](src/lib/use-kitchen.ts) | [Test](e2e/account.spec.ts) |
| **Keep a copy** | Save the drawing as a file and open it again. A file that is not a drawing is refused | [file.ts](src/lib/file.ts) | [Test](tests/file.test.ts) |
| **Keyboard and screen reader** | Move tools and walk the views with arrow keys. The answer is announced and focused | [Bench.tsx](src/components/Bench.tsx) | [Test](e2e/accessibility.spec.ts) |

## What it finds in the sample cafe

The sample is a made-up cafe: 12 tools, 9 dishes, 2 morning jobs. These are the engine's own answers, not
measurements of food.

| Allergen | Dishes it reaches without being in the recipe | Changes tried | Best changes, in order | Left |
| --- | ---: | ---: | --- | ---: |
| **Peanuts** | 6 | 23 | Second tongs (frees 4), cut the salad before the peanuts (1), second spoon (1) | **0** |
| **Milk** | 4 | 21 | Second tongs (3), second tray (1) | **0** |
| **Soya** | 5 | 22 | Second tongs (4), second spoon (1) | **0** |
| **Celery** | 1 | 20 | Second spoon (1) | **0** |
| **Gluten** | 5 | 23 | Wash the spoon (1), then second tongs **and** a second fryer together (3), second tray (1) | **0** |
| **Crustaceans** | 5 | 22 | Wash the spoon (1), then second tongs **and** a second fryer together (3), second tray (1) | **0** |
| Tree nuts, eggs, sesame | 0 | – | Nothing to fix | 0 |

Look at gluten and crustaceans. The prawns share the fryer oil, the tongs and the tray with other dishes. A second fryer
alone frees nothing, because the tongs still carry the gluten. Second tongs alone free nothing either, because the oil does.
Together they free three dishes for $96. When no single change helps, the app looks for such a pair.

Trying every two changes would be slow in a big kitchen. So the app follows one dish at a time: a pair that frees it has to
break the route we know, and then the next route that turns up behind it. A test compares this with trying every pair in
random kitchens, acted out day by day. In the largest kitchen the app accepts, 60 tools and 80 jobs, ranking single changes
took about 0.05 s and looking for pairs about 0.6 s (Node 24, one cloud computer). That is why the bench can answer with no network.

## How it runs on AWS

<img src="docs/architecture.svg" alt="The owner's browser gets pages from Amplify Hosting and saves through the Amplify backend to Postgres. A server's phone reads one card. Agent Toolkit for AWS deploys all of it" width="100%">

| AWS piece | What it does here | Where to look |
| --- | --- | --- |
| **Amplify Hosting** (Gen 3) | Serves the Next.js 16 app through CloudFront, with production and preview environments | [amplify.jsonc](amplify.jsonc), [next.config.ts](next.config.ts) |
| **Amplify backend: sign-in** | Email and password accounts, with sessions in the browser | [backend.ts](src/lib/backend.ts), [SignIn.tsx](src/components/SignIn.tsx) |
| **Amplify backend: Postgres** | Kitchens, cards and checks, behind row level security | [migrations/](migrations) |
| **Amplify backend: Data API** | The browser talks to Postgres with a key that is public by design. The policies are the guard | [use-kitchen.ts](src/lib/use-kitchen.ts) |
| **Agent Toolkit for AWS** | The Amplify skill chose Gen 3, ran the local backend, the migrations and every deploy | [How it was used](docs/built-with-agent-toolkit.md) |

Everything runs on Amplify's free plan. There is no server code of our own to keep alive: routes are worked out in the
visitor's browser, and the card inside the database.

<img src="docs/media/architecture.webp" alt="Animation: a glowing line runs from your browser to Amplify Hosting, through the locked gate of the Amplify backend, to Postgres. Only the owner can open it" width="100%">

### Why the database does the sum

The easy way to make a card is to save whatever the page worked out. But a page can be edited. So the browser may
only say *who* confirmed the card. A trigger fills in the rest.

```mermaid
sequenceDiagram
    actor Owner
    participant Page as Browser
    participant API as Amplify Data API
    participant DB as Postgres
    actor Server as Server's phone
    Owner->>Page: Confirm the card as "Meera"
    Page->>API: insert card (kitchen, name)
    API->>DB: row level security: is this the owner?
    DB->>DB: recursive query follows every touch
    DB->>DB: trigger writes result, revision and time
    DB-->>Page: the finished card
    Owner->>Page: Share it
    Page->>DB: share_kitchen()
    DB-->>Page: a random 64-character token
    Server->>DB: shared_card(token)
    DB-->>Server: the card and "out of date?", never the drawing
```

### Data model

```mermaid
erDiagram
    USER ||--o{ KITCHENS : "owns, at most 20"
    KITCHENS ||--o{ CARDS : "confirmed as"
    KITCHENS ||--o{ CHECKS : "checked by"
    KITCHENS {
        uuid id PK
        text owner_id FK "from the session, never from the page"
        text name
        jsonb doc "refused unless it is a valid kitchen"
        int version "two tabs cannot overwrite each other"
        int revision "grows when a route could change"
        text share_token "null until shared"
    }
    CARDS {
        uuid id PK
        uuid kitchen_id FK
        text confirmed_by
        timestamptz confirmed_at
        int revision "differs from the kitchen: out of date"
        jsonb result "written by the trigger"
    }
    CHECKS {
        uuid id PK
        uuid kitchen_id FK
        text dusted
        jsonb marks "glow or dark"
    }
```

### Live on AWS

```text
$ aws amplifygen3 migration list --env production
Migrations for environment 'production' of app 'same-tongs': 4 applied, 0 pending
  kitchens                applied
  spread_over_a_kitchen   applied
  pass_cards_and_sharing  applied
  blacklight_checks       applied
```

Deployments, environments, response headers and limits are in [docs/aws.md](docs/aws.md).

## Tested

<img src="docs/media/thousand-kitchens.webp" alt="Animation: two walls fill up with 1,000 random kitchens, one worked out in the browser and one inside the database. All agree" width="100%">

**95 tests.** The 83 that need no backend passed on 29 December 2026. The 10 database tests and the 2 account journeys need the local backend, and last passed on 27 December 2026. [Every one by name](docs/tests.md).

| Suite | Passing | What it proves |
| --- | ---: | --- |
| `npm test` | **31** | The engine against a separate simulation of every possible day in 1,500 random kitchens. Ranking, files, blacklight, wording |
| `npm run test:db` | **10** | Postgres against the engine on 1,000 random kitchens. Seven tests cover who can read, change and share what |
| `npm run test:e2e` | **54** | The real pages in Chrome, on a desktop and a phone: sign-up, saving, sharing, a lost connection, accessibility |

GitHub Actions runs lint, types, the unit tests, the build and the browser tests that need no backend on every pull
request. The database tests and the account journeys run against the local Amplify backend before a deploy.

### Fast and open to everyone

Lighthouse 12 on the live site, 27 December 2026, from a home connection in India. Speed depends on the connection.
The other three do not.

| Page | Speed | Accessibility | Best practices | SEO | Layout shift |
| --- | ---: | ---: | ---: | ---: | ---: |
| Front page, desktop | 98 | **100** | **100** | **100** | 0 |
| Sample cafe, desktop | 86 | **100** | **100** | **100** | 0 |
| Front page, phone | 81 | **100** | **100** | **100** | 0 |
| Sample cafe, phone | 82 | **100** | **100** | **100** | 0 |

Phones have since got much less to download. On one cloud machine, before and after, the sample cafe went from about 72
to 94 and the front page from about 80 to 88. The live site has not been measured again yet, so the table keeps the old
numbers.

The desktop front page was measured with the graphics card on, because it draws the tongs in 3D. More in
[docs/tests.md](docs/tests.md#lighthouse).

Automatic WCAG 2.2 A and AA checks also run on every page and every view, lights on and off. They do not replace a
person with a screen reader.

### Bugs the tests and reviews caught

- **A fix for peanuts could open a route for milk.** Such a change is no longer offered. [Test](tests/changes.test.ts)
- **An early press on "Turn the lights off" could get lost**, for three reasons: the page had not woken up yet, a headline word was flying over the button, or a computer without a graphics card was busy drawing the 3D tongs. Each has its own fix and test. [Tests](e2e/landing.spec.ts)
- **The front page jumped while it loaded**, by 0.231 on a phone. It is 0 now. [Pull request 14](https://github.com/LSUDOKO/same-tongs/pull/14)
- **A save whose answer got lost looked like a conflict.** The app now checks what was stored. [Test](e2e/account.spec.ts)

## Security

- **Row level security** on all three tables. A signed-in owner reaches only their own rows.
- **Column grants.** The browser cannot set an owner, a version, a share link or a card's result.
- **Private links** carry 244 random bits after the `#`, so the page host never sees them.
- **A strict content security policy**, no third-party scripts, no analytics and no adverts.
- **No guest data.** The app has no place for a guest's name or allergy.

The [security policy](SECURITY.md) lists what is protected, the known limits and how to report a problem.

## Why it matters

| What is known | Source |
| --- | --- |
| 53.9% of restaurant reactions happened although staff had been told. Registry of 2,822 people | [Oriel and others, 2020](https://www.jaci-inpractice.org/article/S2213-2198(20)31350-7/abstract) |
| 78.0% of 277 restaurant managers in the United States had no dedicated utensils for allergen-free food | [CDC, 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5687189/) |
| 23 of 106 restaurant reactions came from contamination, mainly shared cooking and serving supplies | [Furlong and others, 2001](https://www.jacionline.org/article/S0091-6749(01)33891-5/fulltext) |
| After a brief scrub, 32 of 35 samples of cooking equipment had no peanut protein that could be measured | [Remington and others, 2020](https://doi.org/10.1016/j.anai.2020.07.030) |

The [evidence page](docs/evidence.md) has every study we use, and which rule of the app each one shaped.

**Who would pay.** Cafes, food trucks and small caterers that cannot afford a consultant. Our starting prices are $9 a
month for one kitchen and $49 for up to twenty. We have not tested them with anyone yet.

## How it meets the competition's criteria

| Criterion | What to look at |
| --- | --- |
| **Technical innovation** | The same graph rules in TypeScript and in a recursive Postgres query, compared on 1,000 random kitchens. The backend is part of the answer, not only storage |
| **Craft** | 95 tests, accessibility 100, a 3D front page that steps aside for reduced motion, and saves that survive a dropped connection |
| **Usefulness** | The next thing to change, with its price, instead of a list of every risk. It works before you sign up |
| **Creativity and storytelling** | An invisible problem becomes visible: turn the lights off and look at the tongs |

## Run it yourself

You need Node 24. The sample cafe needs nothing else.

```bash
git clone https://github.com/LSUDOKO/same-tongs && cd same-tongs
npm install
npm run dev                 # http://localhost:3000
```

Accounts and shared cards need a backend. With Docker and the AWS CLI:

```bash
aws amplifygen3 local run   # Postgres, sign-in and a local mailbox
npm run test:db             # tests against it
```

On your own AWS account, on the free plan:

```bash
aws amplifygen3 create
aws amplifygen3 deploy --env production --yes
```

<details>
<summary><b>Where things are</b></summary>

```text
src/engine/       the rules: spread, changes, blacklight. No network, no React
src/components/   the bench, the five views, the front page
src/lib/          saving, sessions, files, QR codes
src/app/          pages
migrations/       tables, policies, the recursive query, the card trigger
tests/            unit tests, and tests/db against Postgres
e2e/              browser tests
docs/             AWS, tests, evidence, screenshots
```

</details>

## What it cannot do

- It knows only what you draw. A touch you leave out is a route it cannot show.
- It looks for one change, then for two together. Three changes that only help as a set are not found.
- It does not measure food, and it is not a promise that a dish is free of an allergen.
- UV powder shows where hands and tools touched. It has not been shown to move the way peanut protein does.
- Email addresses are not confirmed at sign-up, and the app cannot delete a whole account yet.
- On the free plan AWS pauses a backend that nobody has used for 7 days. Accounts and shared cards then stop until we
  resume it with one command. The sample cafe keeps working, because it needs no backend.
- No cafe has used it for a real service yet, and nobody has tested whether it prevents reactions.

## About the pictures

App screens are recordings and screenshots of the working app. The kitchen, the tongs and the UV scene in the film are
drawn in code. The food, tools and characters in the app were generated for this project. Meera and the sample cafe are made up.

---

<p align="center">
  <b>Same Tongs</b> · <a href="https://same-tongs.amplify.app">same-tongs.amplify.app</a> · <a href="LICENSE">MIT licence</a><br>
  <sub>It says "route found", or "no route found in what you drew". It never calls a dish safe.</sub>
</p>
