# First Hand

A Texas Hold'em game for someone who has never played poker. It comes in two parts: one to learn, one to play.

## How to run

Open either HTML file in any modern browser (Chrome, Edge, Firefox, Safari). Double-clicking is enough: no install, no build step, no server, and no internet connection needed.

## Files

- `index.html`: **First Hand: Lessons**. 9 short lessons, each with a 3-question quiz, a practice table where the coach advises every move, and scenario drills.
- `play.html`: **First Hand: Play**. Real games against 1 to 8 computer players.
- `fonts/`: the web fonts both pages use, stored locally so they look right offline. `fonts.css` loads them. The fonts come from Google Fonts under the SIL Open Font License. If the folder is missing, the games still work with system fonts.

Each page links to the other. Lesson progress, play settings and play stats are saved in your browser (localStorage).

## Lessons (`index.html`)

- **Learn:** 9 lessons. Getting 2 out of 3 quiz questions right marks a lesson as done.
- **Practise with a coach:** the coach's advice is always shown, the recommended button glows, and you get feedback after every move. Chips are topped back up when anyone runs low.
- **Drills:** quick decisions with instant feedback in five topics: before the flop, draws and pot odds, counting outs, calling on the river, and reading hands. Tracks your streak and accuracy per topic.

## Play (`play.html`)

- **Table size from 2 to 9 players.** The coach's starting-hand advice adapts: tighter from early seats at a full table, looser at a short table, and heads-up rules for two players.
- **Your own settings:** starting chips (500 to 5,000), starting blinds (5/10 up to 50/100) and, in tournaments, how often the blinds rise (every 3, 5, 8 or 10 hands).
- **Cash table or tournament.** Cash: blinds stay at 10/20 and the table ends if you run out. Tournament: everyone starts with 1,000, blinds rise on a fixed schedule, last player with chips wins.
- **Three difficulty levels.** Easy opponents call too much and rarely bet. Normal opponents each have one simple habit (careful, bold or steady). Hard opponents steal blinds, follow up their raises, read big bets as strength, semi-bluff draws, bluff and slow-play; Kai and Zara bluff the most.
- **Live odds.** On your turn: your win chance (simulated against random hands), the pot odds and the chance you need to call profitably, with a plain verdict and your outs. Can be switched off.
- **Show their cards.** A switch above the table turns all opponents' cards face-up, just for fun.
- **Coach on request.** "Ask the coach" shows the advice and reasoning for the current decision.
- **All-in replay.** When no more betting is possible, everyone's cards turn face-up and each player's chance to win is shown as each card comes.
- **Reads on your opponents.** The game keeps notes on each computer player across your games: how often they play and raise, how often they fold to a bet, and how often their river bets turn out to be bluffs, with a plain-English read.
- **Hand review.** After each hand, step through it with every player's cards face-up. Each of your decisions is marked: same as the coach, a different but reasonable choice, or a clear mistake (folding when the price was right, or paying when it was too expensive), with the numbers behind it. A running "mistakes this session" count sits above the table.
- **Your stats.** Hands played and won, chips won or lost at cash tables, how often you choose to play a hand (VPIP), showdowns won, coach agreement, the two kinds of mistakes, tournament results, and a "what to work on" tip based on your biggest leak.
