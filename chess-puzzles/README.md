# Chess puzzles (3D)

Two browser chess puzzle games with a 3D board, built with three.js r128 and chess.js 0.10.3 (both loaded from a CDN).

| Folder | Game | Puzzles |
|---|---|---|
| `mate-in-one/` | Find the move that mates at once | 180 (basic / hard / very hard × White / Black × 30) |
| `mate-in-two/` | Find the first move that forces mate in two | 180 (same split) |

## Play

Open `mate-in-one/mate-in-one.html` or `mate-in-two/mate-in-two.html` in any modern browser. Each page is self-contained (the puzzles are embedded); it only needs internet access to load three.js and chess.js from the CDN.

## How the pages are built

Each page is `template.html` with the puzzle set injected at the `/*PUZZLES*/null` placeholder. The puzzles are computer-generated random positions, then checked by an exhaustive search.

You need Python 3 and Node.js. Install the generator/verifier dependencies once in each folder:

```bash
npm install chess.js@1.0.0                  # used by the generators
npm install chess010@npm:chess.js@0.10.3    # mate-in-two verifier (same version as the page)
npm install chess.js@0.10.3                 # mate-in-one verifier (install in a separate folder, or swap versions)
```

### Mate in one (`mate-in-one/`)

```bash
node gen.mjs > puzzles.json                                 # generate 180 puzzles (exactly one mating move each)
node verify.cjs ./puzzles.json                              # re-check with chess.js 0.10.3
python3 build.py template.html puzzles.json mate-in-one.html
```

### Mate in two (`mate-in-two/`)

```bash
# node gen2.mjs <level> <seed> <count> <maxTries> <sides>  -> JSON on stdout
node gen2.mjs basic 12345 40 300000 wb > out_basic_wb.json
node gen2.mjs hard  12345 40 300000 wb > out_hard_wb.json
node gen2.mjs vhard 12345 40 300000 w  > out_vhard_w.json
node gen2.mjs vhard 12345 40 300000 b  > out_vhard_b.json

python3 build2.py template.html mate-in-two.html            # reads out_*.json, writes puzzles2.json and the page
node verify2.cjs puzzles2.json                              # full mate-in-two search: no mate in one, every key listed
```

Seeds above are examples; the committed `out_*.json` files are the ones used for the current page. Generation for the harder levels can take a long time.

To change the look or behaviour, edit `template.html` and rerun the build step only. Passing any extra third/fourth argument to the build scripts makes a local test build that loads three.js and chess.js from `node_modules/` instead of the CDN.
