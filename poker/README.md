# First Hand

A Texas Hold'em game for someone who has never played poker. It comes in two parts: one to learn, one to play.

## How to run

Open either HTML file in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: **First Hand: Lessons**. 9 short lessons, each with a 3-question quiz, and a practice table where the coach advises every move.
- `play.html`: **First Hand: Play**. Real games against three computer players.
- `fonts/`: the web fonts both pages use, stored locally so they look right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the games still work with system fonts.

Each page links to the other. Lesson progress, play settings and play stats are saved in your browser (localStorage).

## Lessons (`index.html`)

- **Learn:** 9 lessons. Getting 2 out of 3 quiz questions right marks a lesson as done.
- **Practise with a coach:** the coach's advice is always shown, the recommended button glows, and you get feedback after every move. Chips are topped back up when anyone runs low.

## Play (`play.html`)

- **Cash table or tournament.** Cash: blinds stay at 10/20 and the table ends if you run out. Tournament: everyone starts with 1,000, blinds rise every 5 hands (10/20, 15/30, 25/50, 40/80 and up), last player with chips wins.
- **Three difficulty levels.** Easy opponents call too much and rarely bet. Normal are the practice-table players (Rosa careful, Theo bold, Mina steady). Hard opponents steal blinds, follow up their raises, read big bets as strength, semi-bluff draws, bluff and slow-play; Kai replaces Mina and bluffs most.
- **Live odds.** On your turn: your win chance (simulated against random hands), the pot odds and the chance you need to call profitably, with a plain verdict and your outs. Can be switched off.
- **Show their cards.** A switch above the table turns all opponents' cards face-up, just for fun.
- **Coach on request.** "Ask the coach" shows the advice and reasoning for the current decision.
- **Hand review.** After each hand, step through it with every player's cards face-up. Each of your decisions is marked: same as the coach, a different but reasonable choice, or a clear mistake (folding when the price was right, or paying when it was too expensive), with the numbers behind it. A running "mistakes this session" count sits above the table.
- **Your stats.** Hands played and won, chips won or lost at cash tables, how often you choose to play a hand (VPIP), showdowns won, coach agreement, the two kinds of mistakes, tournament results, and a "what to work on" tip based on your biggest leak.
