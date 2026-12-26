# Same Tongs

**The chips have no nuts in them. The tongs do.**

Same Tongs shows a small kitchen how an allergen travels from tool to board to tool, which dishes it
reaches, and which one change frees the most of them.

**Try it: [same-tongs.amplify.app](https://same-tongs.amplify.app)**. The sample cafe opens without an account.

![A kitchen bench under blacklight, with the route of an allergen glowing from dish to dish](src/app/opengraph-image.jpg)

## The problem

In one registry of 2,822 people, 53.9% of restaurant reactions happened after staff had been told about the
allergy. The recipe was often fine. The tongs, the fryer oil or the board had touched something else first, and
nobody could see it. Sources for every number are in [docs/evidence.md](docs/evidence.md).

## What it does

| View | What you get |
| --- | --- |
| **Draw** | Put tools where they live. Tap what each dish touches, in order. |
| **Spread** | Pick an allergen and the lights go off. Everything it can reach glows, and any dish shows its route. |
| **Fix** | Second tools, full washes and swapped morning jobs are tried one at a time. The one that frees the most dishes comes first, with its price. A change that opens a route for any allergen is left out. |
| **Blacklight** | A check for the real kitchen with washable UV powder. A tool that glows but is dark in the drawing points at a touch nobody drew. |
| **Card** | One card for the pass, on paper or on a phone. It says when the kitchen has changed since it was confirmed. |

It never calls a dish safe. It says "route found", or "no route found in what you drew".

## How it works

![Browser, Amplify Hosting, Amplify backend and Postgres](docs/architecture.svg)

- Each job is a list of touches. Whatever is on one thing is then on the other, and only a full wash takes it off.
- The day starts clean: everything washable is assumed to get a full wash after closing. A tool that does not can be
  marked, and then it carries an allergen into tomorrow.
- Prep runs once, in order. Dishes can come in any order all day, so the spread repeats them until nothing changes.
- The same rules run twice: in TypeScript in the browser, and as a recursive query in Postgres. The database's
  answer goes on the shared card, so an edited page cannot publish a kinder one.
- Only the owner can open a kitchen. Row level security in Postgres enforces it, not the page.

## Is the answer right?

| Check | What it compares |
| --- | --- |
| `npm test` | The engine against a separate simulation of every possible day, on random kitchens |
| `npm run test:db` | Postgres against the engine on 1,000 random kitchens, who can read or change what, and two tabs saving at once |
| `npm run test:e2e` | The real pages in a browser, on a desktop and a phone, including sign-up, saving and a shared card |

## Run it

You need Node 24. The sample cafe needs nothing else:

```bash
npm install
npm run dev
```

Accounts and shared cards need a backend. With Docker and the AWS CLI:

```bash
aws amplifygen3 local run   # Postgres, sign-in and a local mailbox
```

To put it on your own AWS account, on the free plan:

```bash
aws amplifygen3 create
aws amplifygen3 deploy --env production --yes
```

## What it cannot do

- It knows only what you draw. A touch you leave out is a route it cannot show.
- It does not measure food, and it is not a promise that a dish is free of an allergen.
- UV powder shows where hands and tools touched. It has not been shown to move the way peanut protein does.
- Email addresses are not confirmed at sign-up yet.
- No cafe has used it for a real service yet, and nobody has tested whether it prevents reactions.

## Built with

Next.js on [AWS Amplify](https://aws.amazon.com/amplify/), Postgres, Three.js and GSAP. Built with Agent Toolkit for
AWS: [what the Amplify skill decided and what we learned](docs/built-with-agent-toolkit.md).

[MIT licence](LICENSE)
