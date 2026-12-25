# Robotics Lab

**Learn electronics in your browser, without buying a kit.** Explore 14 real boards in 3D, build them part by part, then wire working circuits and run real code on them.

### [Open the live lab →](https://robotics-lab-six.vercel.app)

[![A number display wired to an Arduino Uno, counting while its code runs](docs/wire.jpg)](https://robotics-lab-six.vercel.app/lab?mode=wire&board=uno&project=count)

## What you can do

**Explore.** Spin a board and point at any pin to read what it does, in plain words.

![The board picker, with boards on round purple stands](docs/boards.jpg)

**Build.** Start with a bare board, snap in every part, then solder the joints. Let go too early and you get a dull, cold joint to redo.

![The underside of an Arduino Uno, half soldered](docs/solder.jpg)

**Wire.** Follow 15 guided projects, from a blinking light to a tiny screen, using 19 kinds of parts. Each project ends with a short quiz.

**Fix.** Repair 13 broken circuits, using a live voltage meter to track down the fault.

![A fix-it puzzle about a dial that does nothing, with a hint showing](docs/puzzle.jpg)

**Follow a path.** The progress page shows what you have explored, built, wired and fixed, and suggests what to try next, from your first board to a tiny screen.

**Share.** Turn any circuit and its code into a link. The circuit travels inside the link, so nothing is uploaded.

## How it works

- **Circuit solver** ([`sim/circuit.ts`](sim/circuit.ts)). Holes and wires become electrical nodes. The solver then uses Ohm's law and Kirchhoff's current law to find every voltage and current. That is how it can warn you that a light would burn out, and by how much.
- **Code engine** ([`sim/interpreter.ts`](sim/interpreter.ts)). A small interpreter runs beginner Arduino C++ and Python. Delays pause the program without freezing the page.
- **Repair checker** ([`sim/check.ts`](sim/check.ts)). Puzzles are judged by running your circuit and watching what it does, so any repair that works is accepted.
- **Progress** ([`lib/progress.ts`](lib/progress.ts)). Every finished activity is saved as one result, with its best score, number of tries and the boards it was done on. It stays in the browser; nothing is uploaded. The learning path in [`data/path.ts`](data/path.ts) reads those results to decide what comes next.
- **3D models** ([`models`](models)). Every board, part and wire is generated in code. The site uses no downloaded 3D files or photos.

**Built with** TypeScript, Next.js, React, Three.js, React Three Fiber, Zustand and Tailwind.

## Tests

`npm test` checks:
- 178 combinations of project and board, by running the real code on the real wiring
- 167 combinations of puzzle and board, to prove that each one is broken and can be solved
- quiz questions, share links, danger warnings and code error messages
- progress scores, and that the learning path includes every project and puzzle

## Run it yourself

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000

<details>
<summary>Where things live</summary>

| Folder | What is inside |
| --- | --- |
| `models/boards` | One file per board: pins, parts and sizes |
| `models` | Geometry for chips, ports, the breadboard, wires and tools |
| `sim` | Circuit solver, code engine, repair checker and tests |
| `data` | Boards, guided projects, quiz questions and broken circuits |
| `lib/progress.ts` | Saved results and the rules for the learning path |
| `data/path.ts` | The learning path: stages and goals in a suggested order |
| `lib/share.ts` | Packs a circuit into a link, and checks links before opening them |
| `components/lab` | The 3D scenes and panels |
| `app` | Pages: home, `/lab`, `/parts`, `/learn` and `/progress` |

</details>

## Saving progress from a new feature

Call `saveResult` from [`lib/store.ts`](lib/store.ts) when the learner finishes something. Pick a kind and an id, and add a score if there is one:

```ts
saveResult({ kind: "quiz", id: "explore-uno", board: "uno", score: 4, outOf: 5 });
saveResult({ kind: "timing", id: "blink", board: "uno", done: true });
```

The best score and every try are kept. To make it part of the learning path, add a goal with the same kind to [`data/path.ts`](data/path.ts). Use `markDone` instead for things that are simply finished or not, like exploring a board.

## Good to know

This is a teaching tool, so some physics is simplified. [`VERIFY.md`](VERIFY.md) lists what was checked against published sources and what still needs checking. Compare with the maker's own diagram before you power real hardware.

## Credits

Made by [Jenisha Patel](https://jenisha-s-digital-portfolio.vercel.app/), working with Claude, an artificial intelligence coding tool. It started from a public build guide by hinnazeejah and grew from there, with more boards and parts, quizzes, fix-it puzzles, a voltage meter and shareable circuits.
