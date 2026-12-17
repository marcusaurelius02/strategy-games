# Supply Lines

A turn-based war game on a 15 x 9 grid. You are Blue, the computer is Red. The idea: armies that run out of supply starve, so cutting the enemy's roads is often better than fighting their army.

## How to run

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking the file is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: the whole game (HTML, CSS and JavaScript in one file).
- `fonts/`: the web fonts the game uses, stored locally so it looks right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the game still works with system fonts.

There is also a **Watch a demo game** button where the computer plays Blue and explains each move.

## Rules summary

- **Winning:** knock down Red's base (5 bars, repairs 1 a turn), or hold more towns when turn 30 ends.
- **Supply:** your base supplies the tiles around it; depots and roads extend that zone. Each unit eats 1 supply a turn. A unit outside your zone loses 1 strength a turn and dies after 3 turns; back in supply it heals 1 a turn.
- **Income:** 3 a turn from your base, plus 2 for each town you own inside your zone. Walk onto a town to take it.
- **Actions:** 5 action points a turn. Move (up to 3 steps; hills and rivers cost 2, your own roads 1), attack, raid, build or recruit each cost 1. A unit can move once and act once per turn.
- **Costs:** depot 4 supply, road 1, recruit 5.
- **Depots:** a unit at least 3 tiles from your other depots can build one. It lays a road back to your network (up to 4 tiles) and supplies 2 tiles around it.
- **Raids:** a unit on or next to an enemy road cuts it, and everything past the cut loses supply. Step onto an enemy depot to burn it and loot 3 supply.
- **Combat:** attackers deal 2 (only 1 into hills or towns), defenders hit back 1. Starving units hit softer.
- Each game uses a new random, mirror-symmetric map.
