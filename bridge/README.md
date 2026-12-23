# First Trick

Contract bridge for someone who has never played. It comes in two parts: one to learn, one to play.

## How to run

Open either HTML file in any modern browser. Double-clicking is enough: no install, no build step, no server and no internet connection needed.

## Files

- `index.html`: **First Trick: Lessons**. 12 short lessons, each with a 3-question quiz, a practice table where the coach suggests every call and card, and drills.
- `play.html`: **First Trick: Play**. Real deals: you sit South with a computer partner (North) against two computer opponents.
- `engine.js`: shared by both pages. Dealing, the bidding system the lessons teach (and the computer players use), the computer's card play, and duplicate scoring.
- `table.js` and `style.css`: the card table and the look, shared by both pages.
- `fonts/`: Young Serif and Atkinson Hyperlegible, stored locally (SIL Open Font License).

Lesson progress, drill scores, settings and the running score are saved in your browser (localStorage).

## The bidding system

A simplified Standard American: open with 12+ points, 1NT = 15–17 balanced, five-card majors, longer minor otherwise, 2NT = 20–21, 2♣ = 22+ (2♦ waiting reply), weak twos and three-level pre-empts. Responses: raises by points (6–10, 11–12, 13+), new suits forcing, 1NT 6–10. Over 1NT: Stayman, weak sign-offs, 3♥/3♠ forcing, 2NT/3NT by points. Overcalls, 1NT overcall, takeout doubles and their answers, Blackwood. The cheat sheet at the bottom of the play page lists it all.

## Lessons (`index.html`)

The page opens on **Play and learn**: five short guided rounds (`guide.js`, `guide.css`) that start with a five-card game and add one idea each: winning tricks, trumps, playing two hands, promising tricks, bidding. The coach explains a rule or word only when it comes up. The chapters below are optional reading:

1. Four players, two teams · 2. Winning a trick · 3. Trumps · 4. Counting your points · 5. The auction · 6. Opening the bidding · 7. Answering partner · 8. Where to stop: game and slam · 9. Playing as declarer · 10. Defending · 11. Overcalls and doubles · 12. Scoring

- **Full game with a coach:** the coach's suggestion glows, feedback after every call and card, and practice deals give your side the better cards so you declare often.
- **Drills:** count the points, opening bid, answer partner, game or not, count top tricks, last to play, score it. Tracks accuracy and streaks per topic.

## Play (`play.html`)

- Duplicate scoring with the standard board-by-board dealer and vulnerability rotation.
- When your side wins the auction you play both your hand and North's, whoever is declarer.
- Optional coach hints, "Ask the coach" on demand, show all cards, take back, replay a deal, "play the rest for me", random or friendlier deals, three speeds.
- After each deal: the result with the score broken down, all four hands, and how often you matched the coach. Tap any call in the auction to see what it means.
- Running score and the last deals in a history table.

The computer plays sensible, rule-based bridge (roughly a careful beginner-to-club level), not expert double-dummy play.
