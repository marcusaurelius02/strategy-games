# Five Villages

A simple army-splitting game against the computer. Each round, both sides secretly split their soldiers across five villages. Win more villages than the computer to win the round.

## How to run

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking the file is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: the whole game (HTML, CSS and JavaScript in one file).
- `fonts/`: the web fonts the game uses, stored locally so it looks right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the game still works with system fonts.

## Rules summary

- Both sides start with 20 soldiers and get 5 more at the start of each round.
- Each round, split your soldiers across the five villages. You may leave some unplaced; they are kept for later.
- In each village, the bigger force wins. The winner keeps only as many soldiers as needed (its placed soldiers, capped at the loser's number plus one). The loser loses everything placed there, and a tie loses both sides' soldiers.
- Whoever wins more villages wins the round. First to 3 round wins takes the game (the game stops after 9 rounds at most).
- **The computer** learns how you tend to split, aims at the villages it expects you to leave weak, and sometimes splits randomly so you can't read it.
