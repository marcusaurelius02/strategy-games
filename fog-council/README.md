# Fog Council

A two-player hidden-information duel against the computer. Each side has six face-down pieces. Find and capture the enemy Leader before they find yours.

## How to run

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking the file is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: the whole game (HTML, CSS and JavaScript in one file).
- `fonts/`: the web fonts the game uses, stored locally so it looks right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the game still works with system fonts.

## Rules summary

- **Setup:** arrange your six pieces in your two home rows (tap a piece, then a square to move or swap it).
- **Pieces:** 2 Guards, 2 Scouts, 1 Spy, 1 Leader. You see your own pieces; the enemy's stay face-down until they fight.
- **Moving:** one piece per turn, one square up, down, left or right. Scouts may move two squares in a straight line (not through pieces), but doing so reveals that they are Scouts.
- **Challenges:** moving onto an enemy piece reveals both for the rest of the game. Guard beats Scout, Spy and Leader. Scout beats Spy and Leader. Spy beats the Leader, but only when the Spy attacks. The Leader beats nothing. Same type against same type: both fall.
- **Winning:** capture the enemy Leader. A side with no legal move loses. After 30 rounds, more pieces standing wins; equal is a draw.
- **Notes:** tap (or right-click) a hidden enemy piece to cycle a guess label (L, G, S, Y, blank).
- **The computer** reads your movement to guess your pieces, and bluffs with its own.
