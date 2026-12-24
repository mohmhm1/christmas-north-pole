# Santa's House at the North Pole

A 3D walk through the North Pole in the browser: nine elf workshops, Santa in his living room, and four Christmas games.

![Santa's log house at night with coloured lights, candy canes and a loaded sleigh, under green northern lights](docs/cover.webp)

Play it: https://demi-ai-christmas-gift.vercel.app

## What you need

Node.js 22 or newer. Nothing to install and no build step.

## Try it

```bash
npm run dev
```

Then open http://localhost:4225. Sign-ins and scores live in memory until you stop the server. `PORT=4300 npm run dev` uses another port.

## Put it online

Any Vercel project works: `vercel deploy --prod`. To keep scores between visits, add an Upstash Redis database to the project; it supplies `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Without them the online version still plays, but scores stay in each visitor's browser.

## How it works

- `index.html`, `style.css`, `world/` the 3D world, built with three.js (in `vendor/`). `main.js` runs the walk; `outside.js` is the village; `house.js` Santa's house; `workshop.js`, `shops.js`, `elf.js`, `toys.js` the workshops; `santa.js`, `figure.js` Santa; `lines.js` what he says.
- `games/` the four games. Edit `jeopardy-questions.js` and `pictionary-prompts.js` freely. Sleigh Run's cities (length, speed, presents needed) are in `world/cities.js`.
- `session.js`, `api/session.js`, `api/_store.js` sign-in and scores. A visitor types an email; there is no password and the email isn't checked, so typing the same one on another device brings back its scores. Everything expires 60 days after the last visit. Your own newsletter tick box: set `NEWS_FROM` in `session.js`; `scripts/news-list.mjs` prints who ticked it.
- `models/` finished 3D models and textures. `prompts/` how they were asked for.
- `voice/` is not included. Santa's words appear as text; `scripts/santa-voice.mjs` records a voice.

### Loading

- Every page shows the same spinner: `NP.loading('Loading Cairo', 'sleigh')` covers the page and `NP.loaded()` uncovers it. After 15 seconds it offers a retry.
- Each page's `<head>` lists its scripts and models so they download together. Add new imports there too.
- `world/ahead.js` fetches the two 3D games' files while someone walks around (not on data saver). Its city lists must match `world/cities.js`.
- `vercel.json` lets browsers keep `models/`, `voice/` and `vendor/` for four hours, so a changed model can take that long to reach returning players.

### Making new 3D models

Only needed to change the look. It costs money at kie.ai: about 92 to 135 credits a model, and 200 credits were $1 in December 2026.

```bash
npm install
python3 -m pip install Pillow numpy
KIE_API_KEY=your-key node scripts/generate.mjs picture elves
KIE_API_KEY=your-key node scripts/generate.mjs model elves
node scripts/bake-town.mjs elves
python3 scripts/bake-town-tex.py elves
```

Look at the picture before making the model. Names are the keys in `prompts/scenery.json`; without a name, the `bake-town` scripts do all five sets and need all five originals in `art/town/`. Landmarks use `scripts/bake-city.py`, Santa `scripts/bake-santa.py`. The cut points and sizes in those scripts fit the original models, so a new model needs its own numbers.

## Tests

```bash
npm test
```

## Limits

- Tested in Chrome on a Mac, at desktop and phone size. Not yet confirmed on a real phone.
- The countdown runs to 10:00 UTC on 24 December, when Christmas starts on Kiritimati. After it, the board reads "On the way!" but Santa stays in the room.
- Pages use Google Fonts, so they need the internet to look right.

## Licence and third-party work

[MIT](LICENSE), copyright 2026 Ahmed Mahmoud. three.js keeps its own licence. See [THIRD_PARTY.md](THIRD_PARTY.md).
