# Ration

A single-player winter survival game about choices whose real cost shows up later. Keep your settlement alive for 20 days.

## How to run

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking the file is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: the whole game (HTML, CSS and JavaScript in one file).
- `fonts/`: the web fonts the game uses, stored locally so it looks right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the game still works with system fonts.

## Rules summary

- **Start:** 42 food, 26 fuel, 20 people, 60 hope.
- **Each night** the settlement eats food (1 per 4 people, rounded up) and burns 3 fuel (2 once the houses are sealed). Any shortfall costs a person and some hope.
- **Each day** you pick one of three cards. One is always a safe choice. The others either give you something now with a hidden cost later, or cost you now and pay off later. Each card shows its immediate effect, a hint, and a warning that something follows. Some days a random event happens too.
- **You lose** if hope reaches 0 or fewer than 8 people remain. **You win** by reaching day 20.
- The end screen shows a ledger of every delayed effect, so you can see what each choice really cost.
