# Beglium: The Beglian Revolution

*Betere spelregels voor de politiek.* · *De meilleures règles du jeu pour la politique.* · *Bessere Spielregeln für die Politik.*

A peaceful citizens' movement, not a party. We don't want power; we want better rules of the game.
Beglium takes no position on policy (taxes, migration, the structure of the state), only on how
decisions are made. Three open proposals, written by citizens, free for any member of parliament to adopt:

1. **The emergency brake.** No budget after 60 days? A panel of citizens chosen by lot drafts one,
   the Planning Bureau and the Court of Audit check the numbers, Parliament votes.
2. **The Citizens' Chamber.** Don't just abolish the Senate; turn it into a chamber of citizens chosen by lot.
3. **The open path for big choices.** A fixed procedure, with citizens' assemblies and a consultation in
   every part of the country, before any far-reaching state reform. Beglium does not choose the outcome.

Website: https://beglium.be (Nederlands, Français, Deutsch)

Nobody's. Everybody's. Everything here is in the public domain (CC0).

## What the site does

- **The three proposals** with draft texts (v0.1, open for improvement) and how they could become law:
  improve the texts, help the G1000 petition for a permanent Citizens' Council past 25,000 signatures (no petition of our own),
  then the list of constitutional articles open for revision.
- **A countdown** to day 60 without a full government: the day the emergency brake would kick in.
- **Join in, three ways:** put a bowler hat in the sky (only a role and a region, no names, so nobody can
  pose as someone else), write to your MPs with a ready-made letter, or send criticism of a proposal.
  Criticism is read to improve the drafts and is never published; only totals per proposal are kept.
- **Timeline and FAQ** in three languages.
- The citizen poll API (`functions/api/poll.js`) still exists but is no longer on the page.

## What data is stored

- **Hat:** role, region, timestamp. No name, no email, no IP address.
- **Hat register:** per Begl number the day, whether it was removed, and a public key. Public,
  append-only and published nightly as a hash chain in [`register/`](register/). The secret key stays in the browser.
- **Criticism:** the chosen proposal and the text, timestamp. No name, no IP address. Not published.
- **Poll:** yes or no, optionally the region, timestamp. Individual answers are never published.
- Whoever places a hat or an answer gets a token in their own browser and can remove it again.
- Against abuse, a one-way hash of the connection address is kept for one day and deleted the
  day after.

## How it is built

```
public/                 the website (static)
  index.html            language chooser
  nl/ fr/ de/           the three language versions
  assets/style.css      styles
  assets/app.js         hat sky, forms, copy/share buttons
functions/api/
  participants.js       API: list, add and remove hats
  critique.js           API: send criticism, count per proposal
  poll.js               API: citizen poll (not used on the page at the moment)
lib/server.js           shared helpers (input checks, abuse limit, cache)
schema.sql              database tables
brand/                  logo (bowler hat with a tricolour band)
```

## Run it locally

You need Node.js.

```
npm install
npm run db:local        # once: create a local test database
npm run dev             # http://localhost:8788
```

After changing `assets/app.js` or `assets/style.css`, run `npm run stamp` so browsers fetch the new version.

`http://localhost:8788/nl/?demo` shows sample hats, clearly labelled as a sample.

An existing database from before the actions were added needs one extra column:
`ALTER TABLE participants ADD COLUMN pledges TEXT NOT NULL DEFAULT '';`

## Contributing

- A mistake, a better sentence, a translation or a better draft text? Open an issue or a pull request.
  Legal improvements to the draft texts are especially welcome.
- Visitor-facing texts live in `public/nl/`, `public/fr/` and `public/de/`. Keep the three
  languages in step.
- Code, comments and commit messages are in English.

## Licence

Public domain: [CC0 1.0](LICENSE). Copy, translate, improve, put it up.
