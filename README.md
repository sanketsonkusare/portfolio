# sanketsonkusare.me

Personal portfolio, written as one short letter with 3D objects inside its sentences. One centred column. React 19 and Vite 7, plain CSS, no other runtime packages.

## Commands

```bash
npm install
npm run dev       # local dev server
npm run build     # production build into dist/
npm run preview   # serve the build
npm run lint
npm test          # node:test via scripts/test.mjs (uses the esbuild that ships with Vite)
```

## Change the words

- `src/data/letter.js`: the letter, and the story that opens under each phrase.
- `src/data/long.js`: the Long view: about, work, projects, GitHub user name, studies and tools.
- `src/index.css`: the three text sizes are `--text`, `--body` and `--small`, at the top.
- `src/data/contact.js`: name, email and social links.
- `public/resume.pdf`: replace the file to update the résumé.

## How it works

- `src/lib/objectView.js` draws the objects. Each one is a sheet of 25 pre-rendered angles in `public/objects/`, blended so it leans smoothly towards the cursor, or with the scroll on touch. It never bounces, and it stays still for visitors who prefer reduced motion.
- `public/objects/`: `<id>-s.webp` is the small sheet used in the text, `<id>.webp` and `<id>-turn.webp` are the large picture and sheet used in a story.
- `src/components/Paragraph.jsx` handles pressing a phrase and opening its story.
- `src/components/GitHubActivity.jsx` draws the last year of contributions. The visitor's browser loads the numbers from github-contributions-api.jogruber.de shortly after the page opens, so they stay current.
- `src/lib/morph.js` flies the letters and objects between Short (`/`) and Long (`/long`), and between a pressed phrase and its story. It draws them on one canvas, then hands over to the real text.
- The theme is light by default. The toggle saves a visitor's choice in their browser.

`docs/` holds the design record.
