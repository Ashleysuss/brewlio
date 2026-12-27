# Brewlio

Brewlio matches people to a coffee style that suits their gear and taste. It's a static site (HTML, CSS and vanilla JS, no build step) hosted on GitHub Pages at [brewlio.com.au](https://brewlio.com.au).

## Pages

- `index.html`: landing page. The first quiz question (how do you brew?) is shown as a list of links to `quiz.html?brew=…` so the answer carries over.
- `vendor/supabase.js`: our own copy of supabase-js 2.119.2. To update it, copy `dist/umd/supabase.js` from the npm package and change the `?v=` in `quiz.html` and `signup.js`.
- `site.js`: copyright year and campaign links.
- `vendor/fonts/`: our own copy of Archivo and IBM Plex Mono.
- `signup.js`: the "first dibs" sign-up on the home page.
- `quiz.html` + `quiz.js`: the quiz and the result screen.
- `coffees.js`: the coffees we can recommend. Edit this when a bag changes.
- `match.js`: the matching rules.
- `gear.js`: 30 grinders and 30 espresso machines, in four levels. The quiz and cheat sheet both use it.
- `cheat-sheet.html`: the gear lists, plus water temperature, a fermentation guide and coffee debugging. People can pick their grinder and machine and take them to the quiz (`quiz.html?machine=…&grinder=…`). After editing `gear.js`, run `node build-cheat-sheet.js`.
- `privacy.html`: privacy policy.

All pages share `brewlio.css`. `Assets/heroimage.jpg` is the Open Graph/Twitter image.

## Quiz flow

1. Seven questions, one per screen: brew method, grinder type, milk, flavour, tang, fermentation style and what's wrong with their coffee now.
2. For an electric or hand grinder, it also asks how good it is, with examples. Basic ones don't get very light roasts. If it isn't made for espresso, it says so and offers a filter coffee or espresso beans ground by the roaster. Anyone who picked their gear on the cheat sheet skips the gear questions.
3. The result is a coffee style, why it fits, three real coffees (one best match), any trade-offs, and the water temperature.

We aren't affiliated with any roaster. Prices and stock can change.

Answers and session IDs are kept in `localStorage`/`sessionStorage`, so a refresh doesn't lose progress.

## Data

`quiz.js` talks to Supabase (the JS client is in `vendor/`) using the public anon key. It only inserts rows:

- `quiz_events`: funnel events (start, view_question, answer, nav_next/prev, complete, roaster_click, share, email_*; the "own beans" question is a view_question and an answer with question `own_beans`) along with the answers and match details.
- `email_signups`: emails from the result-screen signup form, with session/submission IDs, the matched style and coffee, the quiz answers, and what they agreed to.
- `visits`: page views and where they came from (`visits.js`).
- `signup_details`: the two optional questions after a sign-up (`visits.js`).

## Analytics

No outside service. Page views go to `visits` and funnel events go to `quiz_events`. Any new outside service also needs adding to the Content-Security-Policy line in each page.

## Other files

- `ig/`, `tt/`, `yt/`: short links for social profiles. Each goes to the home page with its `utm_source`.
- `CNAME`: custom domain for GitHub Pages.
- `robots.txt`, `sitemap.xml`: crawler and sitemap info.

## Running locally

Open `index.html` in a browser, or serve the folder (e.g. `npx serve .`) so query strings and storage behave like they do in production.
