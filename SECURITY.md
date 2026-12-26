# Security

Found a way to read or change a kitchen that is not yours, or to make a card say something the drawing does not?
Please open an issue that says only that you have a security report, with no details. We will arrange a private way to send them.

## What protects a kitchen

- Row level security in Postgres: a signed-in owner reaches only their own rows. `tests/db/access.test.ts` tries to get around it.
- The browser cannot set a card's result, a share link or an owner. Column grants refuse it.
- The pass card is worked out by a trigger inside the database.
- A shared link holds 244 random bits after the `#`, so it is never sent to the page host in a request.
- The publishable key in the page is public by design. It opens nothing that the policies do not allow.

## Known limits

- Email addresses are not confirmed at sign-up.
- Anyone who has a shared link can read that card until the owner stops sharing.
