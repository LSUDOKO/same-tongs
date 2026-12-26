# Plan

## Goal

A cafe owner draws their kitchen once, taps an allergen, and sees which dishes it can reach,
by what route, and which single change frees the most of them. The server gets a card for the pass.

## Words we use

| Word | Meaning |
| --- | --- |
| Tool | Anything food or hands touch: tongs, board, fryer oil, tray, towel. |
| Prep job | Runs once each morning, in list order. |
| Dish | Can be called in any order, any number of times. |
| Touch | Two things meet. Whatever is on one is now on the other. |
| Full wash | Takes everything off a tool. A rinse or a dry wipe is not a full wash. |
| Route | The chain of touches from a recipe that holds the allergen to a dish that does not. |

The product never calls a dish safe. It says "route found" or "no route found in what you drew".

## Parts

1. **Engine** (`src/engine`). Pure TypeScript, no network. Spread, change finder, blacklight reading.
2. **Database** (`migrations`). Postgres on Amplify. Owner's kitchens under row level security.
   The same spread as a recursive query, which computes the pass card so a phone cannot forge it.
3. **App** (`src/app`). Sample cafe with no login, editor, 3D bench, card, blacklight check, shared pass view.
4. **Landing page**. Shows the problem with the same 3D bench the app uses.

## Checks that must hold

- Engine equals an independent simulation of every possible day on random kitchens.
- Postgres equals the engine on random kitchens.
- Owner A cannot read or write owner B's rows, and neither can a signed-out visitor.
- The sample cafe works with no backend at all.
