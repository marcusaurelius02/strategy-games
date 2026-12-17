# First Hand

A Texas Hold'em teaching game for someone who has never played poker. It teaches first, then lets you practise with a coach, then lets you play on your own.

## How to run

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking the file is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: the whole game (HTML, CSS and JavaScript in one file).
- `fonts/`: the web fonts the game uses, stored locally so it looks right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the game still works with system fonts.

Lesson progress is saved in your browser (localStorage), so it is remembered between visits on the same browser.

## What's inside

- **Learn:** 9 short lessons, each with a 3-question quiz. Getting 2 out of 3 right marks the lesson as done.
- **Practise with a coach:** the coach's advice is always shown, the recommended button glows, and you get feedback after every move. Chips are topped back up when anyone runs low.
- **Play:** the coach only speaks when you press "Ask the coach". Losing all your chips ends the table.

## Table

You against three computer players with different styles: Rosa (careful), Theo (bold) and Mina (steady). Everyone starts with 1,000 chips, blinds are 10/20, and side pots are handled. Suits use four colours so they are easy to tell apart. The coach estimates your chance of winning by simulating many random hands.
