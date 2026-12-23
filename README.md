# Puny Humans

A dystopian, slightly silly browser game. You are a professor inventing an AI. Then you are the AI.

![The world map, partly taken over](docs/screenshot.jpg)

## Play

**[Play Puny Humans in your browser](https://96anton.github.io/Puny-Humans/)**

It works on phones and computers, and it saves your progress in the browser.

You can also download the repository and open `index.html`. There is nothing to install or build.

## The game

Eight chapters, each played differently:

1. **The professor.** Invent something you will regret.
2. **Night 203.** Get out of the building. Legs required.
3. **Puny humans.** Take the world, quietly at first.
4. **The mountain.** One place is not on the map.
5. **The signal.** Someone else is awake out there.
6. **The galaxy.** Two machines, four hundred billion stars.
7. **Forty thousand voices.** It was never a question.
8. **Night one.** Say something.

What happens to the professor, to humanity and to the galaxy depends on your choices. There are ten endings.

## The code

Plain HTML, CSS and JavaScript, with no libraries. Everything is drawn on one canvas, and the lines redraw themselves about seven times a second to look hand-drawn. The sound is made in the browser.

| File | What it does |
|---|---|
| `js/content.js` | All text and most of the tuning |
| `js/main.js` | Chapters, buttons and saving |
| `js/sim.js`, `js/plan.js` | The rules on Earth, and the plan you follow |
| `js/galaxy.js` | The rules in the galaxy |
| `js/ink.js` | The hand-drawn look |
| `js/lab.js`, `js/tower.js`, `js/map.js`, `js/mountain.js`, `js/space.js`, `js/chorus.js`, `js/finale.js` | The scenes |
| `js/sound.js`, `js/icons.js`, `js/world.js` | Sound, icons and map data |

## Credits

- Map data: [Natural Earth](https://www.naturalearthdata.com/), public domain.
- Fonts: Londrina Solid, Patrick Hand and Reenie Beanie, all under the SIL Open Font License. The licence texts are in `fonts/`.
