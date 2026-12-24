# Robotics Lab

A free electronics lab that runs in a browser tab. Explore eight real boards in 3D, build them part by part, and wire working circuits.

**Every 3D model is generated in code.** No downloaded 3D files, photos or image textures. Each board has its own file in `models/boards`.

## Run it
You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```
Open http://localhost:3000

The lab uses light visual effects so it gets going faster on a first visit. Add `&full` to a lab address to try soft contact shadows.

`npm test` checks the pin data, the circuit physics, and every guided project on every board.

## Put it online with Vercel
1. Push this folder to a new GitHub repository.
2. On vercel.com choose Add New Project and import it.
3. Keep the default settings and press Deploy.

## Where things live
| Folder | What is inside |
| --- | --- |
| `models/boards` | One file per board: pins, parts, sizes |
| `models` | The geometry: chips, ports, breadboard, wires, soldering iron |
| `sim` | Circuit solver, code interpreter, tests |
| `data` | Board list and guided projects |
| `components/lab` | The 3D scenes and panels |
| `app` | Pages: home, `/lab`, `/learn` |

## Make it yours
Colours and fonts are in `tailwind.config.ts`. The stand colour is `standMat` in `components/lab/World.tsx`. Read `VERIFY.md` for facts to double-check.
