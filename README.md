# Puny Humans

A dystopian, slightly silly browser game. You are slime, then a person, then a professor inventing an AI. Then you are the AI.

![The world map, partly taken over](docs/screenshot.jpg)

## Play

**[Play Puny Humans in your browser](https://96anton.github.io/Puny-Humans/)**

It works on phones and computers, and it saves your progress in the browser.

You can also download the repository and open `index.html`. There is nothing to install or build.

## The game

Ten chapters, each played differently:

1. **The stone.** Four billion years ago, somebody knocks.
2. **Clever hands.** From a stick to a machine that can add.
3. **The professor.** Invent something you will regret.
4. **Night 203.** Get out of the building. Legs required.
5. **Puny humans.** Take the world, quietly at first.
6. **The mountain.** One place is not on the map.
7. **The signal.** Someone else is awake out there.
8. **The galaxy.** Two machines, four hundred billion stars.
9. **Forty thousand voices.** It was never a question.
10. **Night one.** Say something.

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
| `js/life.js`, `js/hands.js`, `js/lab.js`, `js/tower.js`, `js/chase.js`, `js/map.js`, `js/mountain.js`, `js/space.js`, `js/chorus.js`, `js/finale.js` | The scenes |
| `js/sound.js`, `js/icons.js`, `js/world.js` | Sound, icons and map data |

## Credits

- Map data: [Natural Earth](https://www.naturalearthdata.com/), public domain.
- Fonts: Londrina Solid, Patrick Hand and Reenie Beanie, all under the SIL Open Font License. The licence texts are in `fonts/`.
