# Tests

**95 tests.** The 83 that need no backend passed on 29 December 2026. The 10 database tests and the 2 account journeys need the local backend, and last passed on 27 December 2026. Node 24: 31 unit, 10 database and 54 browser tests.
One more browser test is skipped on the phone on purpose, because it presses keys on a keyboard.

| Command | Needs | Tests |
| --- | --- | ---: |
| `npm test` | Nothing | 31 |
| `npm run test:db` | The local Amplify backend, `aws amplifygen3 local run` | 10 |
| `npm run test:e2e` | The app on port 3000 and the local backend | 54 |

## The two tests that matter most

**Is the engine right?** `tests/spread.test.ts` builds 1,500 random kitchens. For each one a separate, slower program acts out every possible
day, touch by touch, and writes down every dish the allergen gets to. The engine has to give the same list.

**Does the database agree?** `tests/db/spread.test.ts` builds 1,000 random kitchens and asks Postgres and the browser's engine
about each one. The recursive query and the TypeScript have to give the same answer every time.

## Unit tests (31)

[`tests/art.test.ts`](../tests/art.test.ts)

- Every picture on a bench has its small copy for phones

[`tests/blacklight.test.ts`](../tests/blacklight.test.ts)

- A dark surface never removes a route
- A glow on the side towel points at a contact nobody drew
- Nothing unexpected means nothing to add

[`tests/card.test.ts`](../tests/card.test.ts)

- A card is the same whatever order its keys and tools arrive in
- One more touch makes it a different card

[`tests/changes.test.ts`](../tests/changes.test.ts)

- A second pair of tongs frees four of the six dishes, and nothing else frees more
- After the tongs, cutting the salad first frees the wrap
- Three changes free every dish
- Every change leaves a valid kitchen, and every freed dish is free when acted out
- A change that opens a route for another allergen is never offered
- When no single change frees a gluten dish, a second fryer and second tongs free three
- Following the first answer each time leaves no route in the sample, for any allergen
- Pairs match trying every two changes and acting out every day, in random kitchens

[`tests/file.test.ts`](../tests/file.test.ts)

- A drawing survives a round trip through a file
- Files that are not a drawing are refused

[`tests/spread.test.ts`](../tests/spread.test.ts)

- Spread > a dish cooked before the satay is still reached on the next ticket
- Spread > a full wash after the satay stops it, a wash before does not
- Spread > prep only dirties what comes after it
- Spread > fryer oil carries into tomorrow's prep
- Spread > a route reads from the source to the dish, one contact at a time
- Spread > matches acting out every possible day in 1,500 random kitchens
- The sample cafe > is a valid kitchen
- The sample cafe > peanut reaches six dishes that have no peanut in them

[`tests/starts.test.ts`](../tests/starts.test.ts)

- The made-up sandwich kitchen is valid, has routes to find, and a first change that helps
- The made-up truck kitchen is valid, has routes to find, and a first change that helps
- The empty bench has tools and no dishes, and only known starts open
- A pasted menu loses its bullets and prices, and keeps its dish names

[`tests/words.test.ts`](../tests/words.test.ts)

- Tells the chips route the way you would say it
- No screen, card or sentence calls a dish safe
- A pair is told in order, with one price for both

## Database tests (10)

[`tests/db/access.test.ts`](../tests/db/access.test.ts)

- Only the owner can read, change or delete a kitchen
- Nobody can create a kitchen in someone else's name or set a share link by hand
- A save that names an old version changes nothing
- A card is worked out by the database and goes out of date when a route could change
- A share link shows the card only, and stops working when it is switched off
- Cards and checks of one owner are invisible to another
- One account holds at most 20 kitchens

[`tests/db/spread.test.ts`](../tests/db/spread.test.ts)

- Postgres and the browser agree on 1,000 random kitchens
- The pass card says what the browser says, for every allergen in the sample
- Postgres refuses a broken drawing

## Browser tests (54)

[`e2e/accessibility.spec.ts`](../e2e/accessibility.spec.ts)

- / has no accessibility problems
- /mine has no accessibility problems
- /no-such-page has no accessibility problems
- /pass has no accessibility problems
- /privacy has no accessibility problems
- /start has no accessibility problems
- The kitchen has none in any view, lights on or off

[`e2e/account.spec.ts`](../e2e/account.spec.ts)

- An edit survives a lost answer and a quick exit
- Draw a kitchen, confirm a card, share it, and see it go out of date

[`e2e/landing.spec.ts`](../e2e/landing.spec.ts)

- An unknown address gets a helpful page
- The front page tells the story and its bench works
- The lights button waits until a press can work
- A computer that draws 3D in software gets the picture of the tongs, so presses still work
- The first screen does not wait for pictures it does not show
- The headline never covers the lights button while its words fly in
- The words stay on the plain wall at every width, and nothing jumps
- With reduced motion every section is readable without scrolling effects

[`e2e/sample.spec.ts`](../e2e/sample.spec.ts)

- A drawing can be saved as a file and opened again (desktop and phone)
- A glow nobody drew leads to a missing touch, and dark keeps the route (desktop and phone)
- A job that is full says so instead of dropping the touch (desktop and phone)
- Arrow keys move a tool (desktop and phone)
- Arrow keys walk through the views (desktop and phone)
- Drawing a full wash after the satay changes the answer, and survives a reload (desktop and phone)
- Focus follows the answer when the pressed button goes away
- Marks do not follow you to another dish (desktop and phone)
- Nothing spills sideways (desktop and phone)
- Peanuts reach six dishes, and the chips route goes through the tongs (desktop and phone)
- The card lists what a server may say (desktop and phone)
- The undo key takes back a change (desktop and phone)
- Three changes free every dish, and undo brings the routes back (desktop and phone)
- When one change is not enough, two that work together are offered (desktop and phone)

[`e2e/start.spec.ts`](../e2e/start.spec.ts)

- A food truck gets its first answer in three presses, without an account (desktop and phone)
- A phone gets the small pictures and not the big ones as well (desktop and phone)
- An empty bench walks from a pasted menu to the first route (desktop and phone)
- Changes to a started kitchen stay in the browser and out of the sample cafe (desktop and phone)
- The empty room is on screen before any script runs, and nothing jumps when the tools arrive (desktop and phone)

## What runs when

- **Every pull request**, in [GitHub Actions](../.github/workflows/ci.yml): lint, types, unit tests, the production build, and the browser tests for
  the sample cafe, starting a kitchen, the front page and accessibility.
- **Before a deploy**, on a laptop with the local backend: the database tests and the account journeys as well.

## Lighthouse

Lighthouse 12 on the live site, 27 December 2026, from a home connection in India.

| Page | Speed | Accessibility | Best practices | SEO | Largest paint | Blocking time | Layout shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Front page, desktop | 98 | 100 | 100 | 100 | 0.7 s | 110 ms | 0 |
| Sample cafe, desktop | 86 | 100 | 100 | 100 | 1.3 s | 70 ms | 0 |
| Front page, phone | 81 | 100 | 100 | 100 | 2.2 s | 330 ms | 0 |
| Sample cafe, phone | 82 | 100 | 100 | 100 | 2.8 s | 220 ms | 0 |

The desktop front page was measured with the graphics card on, because it draws the tongs in 3D. Before pull request 14 the
front page on a phone scored 38 for speed, with a layout shift of 0.231. Part of that difference is the connection, which
was slower during the first run.

### Phone speed work, 29 December 2026

Measured on one cloud machine, before and after, with the phone settings of Lighthouse 12. **Do not compare these with the
table above**: the machine and the connection are different. The other columns are the middle
of the three runs. The live site has not been measured again yet.

| Page | Speed before, 3 runs | Speed after, 3 runs | Largest paint | Blocking time | Downloaded |
| --- | ---: | ---: | ---: | ---: | ---: |
| Front page | 80, 80, 79 | 86, 88, 92 | 4.4 s to 3.5 s | 241 to 187 ms | 1,131 to 598 KB |
| Sample cafe | 72, 71, 74 | 94, 93, 95 | 6.4 s to 2.9 s | 272 to 135 ms | 929 to 527 KB |

What cost the most:

- The kitchen drew nothing until every script had run. Its empty room is now in the page itself.
- Every page downloaded the picture of the "not found" page, 87 KB that nobody saw.
- Hidden outlines for the powder fetched their pictures before they were needed.
- Phones got pictures made for a laptop. They now get smaller copies, and only the middle of the kitchen.
- The front page loaded the library that checks drawings, and never used it.

## What the tests do not show

- They check the rules against the drawing, not against food.
- Automatic accessibility checks do not replace a person with a screen reader.
- On a computer that has to paint the whole page without a graphics card, the front page is still slow to answer.
- The account journeys run against the local backend, not the live one.
