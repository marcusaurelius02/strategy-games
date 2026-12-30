# Auction House

Bid on things whose true value nobody knows. The highest bidder is usually the one whose guess was most too high, so winning often means overpaying (the winner's curse). It comes in two parts: one to learn, one to play.

## How to run

Open either HTML file in any modern browser. Double-clicking is enough: no install, no server and no internet connection needed.

- `index.html`: **Learn**. Six short guided rounds. The coach explains each rule and word when it first comes up.
- `play.html`: **Play**. Evenings of 6, 10 or 15 lots against 2 to 6 rivals, three skill levels, sealed and open auctions, a coach, second opinions, a review of every decision and a saved record.

## Rules

- Each lot has one true value, the same for everybody, spread evenly between ₹50,000 and ₹1,50,000.
- Every bidder gets a different expert's estimate, off by up to the lot's margin of error (₹10,000, ₹20,000 or ₹30,000), with every error equally likely.
- **Sealed:** one secret bid each; the highest wins and pays it. **Open:** the price climbs until one bidder is left, who pays the price at that moment.
- The winner makes the true value minus the price. Most money at the end wins.

## Files

- `engine.js`: rules, the six rivals' habits, and the coach. For a sealed bid the coach imagines the lot 4,000 times with these rivals and picks the bid that earns most on average. In an open auction it stops halfway between the first price anyone left at and your estimate.
- `house.js`: the auction room on screen, the result chart, and the judgement of each decision (kept apart from its result).
- `art.js`, `style.css`, `fonts/`: pictures, look, and Rozha One and Mukta stored locally (SIL Open Font License).
- `guide.js`, `play.js`: the two pages.

## Balance

In 150 simulated ten-lot evenings per skill level, sealed bids only, with four rivals, bidding your full estimate lost about ₹40,000 an evening. Following the coach made about ₹9,000 to ₹19,000 and finished first in 39% to 51% of evenings.
