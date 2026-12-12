# Beglium: The Beglian Revolution

*Het moet anders. En beter.* · *Il faut faire autrement. Et mieux.* · *Es geht auch anders. Und besser.*

**Satire. And yet not. As absurd as Belgium itself.**

A peaceful citizens' movement, not a party. When politics deadlocks over the budget,
citizens chosen by lot decide, with independent experts checking the numbers. Parliament votes.

Website: https://beglium.be (Nederlands, Français, Deutsch)

Nobody's. Everybody's. Everything here is in the public domain (CC0).

## What the site does

- **The sky above Beglium.** Every participant puts a bowler hat in the sky, with only a role
  (civil servant, employee, employer, ...) and a region. No names, so nobody can pose as someone else. Every hat is
  connected to a hat of someone with a different role.
- **Citizen poll.** One yes/no question about the emergency brake. Only totals are published;
  per part of the country only from 20 answers.
- **Manifesto, timeline and actions** in three languages.

## What data is stored

- **Hat:** role, region, timestamp. No name, no email, no IP address.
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
  assets/app.js         hat sky, poll, forms
functions/api/
  participants.js       API: list, add and remove hats
  poll.js               API: citizen poll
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

`http://localhost:8788/nl/?demo` shows sample hats and sample poll results, clearly labelled
as a sample.

## Contributing

- A mistake, a better sentence or a translation? Open an issue or a pull request.
- Visitor-facing texts live in `public/nl/`, `public/fr/` and `public/de/`. Keep the three
  languages in step.
- Code, comments and commit messages are in English.

## Licence

Public domain: [CC0 1.0](LICENSE). Copy, translate, improve, put it up.
