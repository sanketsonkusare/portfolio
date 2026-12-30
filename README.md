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
- `src/data/work.js`: the detailed page for each company, at `/work/devrev`, `/work/scrobits` and `/work/manastik`. To add one, add it here with a matching `work: "<id>"` in its story and its job in Long, and put its id in the address check near the end of `index.html`.
- `src/index.css`: the three text sizes are `--text`, `--body` and `--small`, at the top.
- `src/data/contact.js`: name, email and social links.
- `public/resume.pdf`: replace the file to update the résumé.

## How it works

- `src/lib/objectView.js` draws the objects. Each one is a sheet of 25 pre-rendered angles in `public/objects/`, blended so it leans smoothly towards the cursor, or with the scroll on touch. It never bounces, and it stays still for visitors who prefer reduced motion.
- `public/objects/`: `<id>-s.webp` is the small sheet used in the text, `<id>.webp` and `<id>-turn.webp` are the large picture and sheet used in a story.
- `src/components/Paragraph.jsx` handles pressing a phrase and opening its story.
- `src/components/GitHubActivity.jsx` draws the last year of contributions. The visitor's browser loads the numbers from github-contributions-api.jogruber.de shortly after the page opens, so they stay current.
- `src/lib/eggs/`: the hidden things. Type a word anywhere (`words.js` lists the ones that do more), hold the logo, tap the dumbbell twelve times, play the flute with A to K or by touch, press and hold the yoga figure without moving, pull the seal off the envelope, pull the two links apart, shake the phone (on a computer: press on an empty spot and shake the mouse, or shake the window), open the console, drag the résumé and throw it, flip the theme switch five times fast, tap the Aroven logo in a rhythm, press AutoVoyce's button and ask it things (`src/data/questions.js` holds every question and answer), play the GitHub graph on the long page. Each of these has its own file there; the last three are only fetched when their place on the page opens. `sound.js` is the quiet room they all play in.
- `src/lib/eggs/nest.js` lists them all with their names and hints, and remembers finds in the visitor's browser. After the first find the eggs show in the footer (`src/components/Nest.jsx`): broken when found, whole when not, a hint when pressed. A phone leaves out the two that need a keyboard. To start over: `localStorage.removeItem("eggs")`.
- `src/lib/pieces.js` takes the page apart for the animations: letters, objects, icons and lines.
- `src/lib/pace.js` keeps those animations in step with the clock on any screen (30 to 144 Hz) and any computer. When frames come late it draws a little coarser and leaves out some blur; the opening gives way to the page if even that is far too slow.
- `src/lib/night.js`: from midnight to six in Bengaluru the footer says I am probably asleep.
- `src/lib/morph.js` flies the letters and objects between Short (`/`), Long (`/long`) and the work pages, and between a pressed phrase and its story. The large object of an open story shrinks into the small one on the next page, and grows again on the way back. `src/App.jsx` sends every link between these pages, and the browser's Back and Forward, through it, and brings you back to where you were scrolled. It draws them on one canvas, then hands over to the real text.
- `scripts/prerender.mjs` runs at the end of `npm run build`. It writes the text and styles into an `index.html` for every page, so the words show before any script has run. The work pages also get their own title, summary and address for search engines.
- `src/lib/pictures.js`: the front views of all objects share one small file, `public/objects/fronts.webp`, which loads first. The sheets with every angle follow one at a time. If you change an object, rebuild `fronts.webp` too (middle angle of each `<id>-s.webp`, 132 px each, in the order listed there).
- `src/lib/intro.js` is the opening: the logo spins up with real motion blur, shakes because it is out of balance (a small physics simulation), the page's letters fly off it to their places, and it glides to the header, all in one movement. It plays once per visit on the front page, any key, tap or scroll skips it, and pressing the logo plays it again. The timings are at the top of the file.
- `src/lib/arrive.js` lets all objects settle in together once they can be shown.
- Changing the theme fades the whole page as one picture (`src/hooks/useTheme.js`).
- The theme is dark by default. The toggle saves a visitor's choice in their browser.

`docs/` holds the design record.
