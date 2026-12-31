# Knowledge Graph

Build a question by tapping ("elements that were found by a person who studied under a person who found an element") and see the answer with the links that prove it. The engine (`src/engine.mjs`) knows nothing about science, so another world can use it.

A connection is a sentence. Search or drill down to a starting point, then add links one at a time: a broad kind of connection, then the verb, then who or what. Every joint starts broad again (`broad` in `src/science.mjs`). Jumping to something far away fills the gap with the liveliest chain, not the shortest: `dull` sets what each link costs, and universities cost the most. You can pick another route: widest (most categories, scored by `wide`), strangest (rarest kinds of link) or shortest, each drawn as a strip of category colors.

- `src/world.json`: the facts, a capped slice of Wikidata (CC0). `python3 tools/pull.py` pulls it again; every limit is at the top of that file.
- `src/science.mjs`: how this world reads: kinds, the short property list with its headings, examples, and two withdrawn findings added by hand.

## Run
```
node build.mjs   # writes web/knowledge_graph.html; open it in a browser
```

## Test
```
node --test
```

## Deployed
- Live: (link)
- Day snapshot: `YYYY-MM-DD - Project` (frozen; never edited)
- Living version: `live/Project.html` (updated by every later change)

## Ship a sprint day
Set `project` in `sprint.config.json`, then freeze the day's page:
```
node scripts/snapshot.mjs <page.html>            # private
node scripts/snapshot.mjs <page.html> --public   # opts in to the public sprint site
```
Commit `snapshots/` and merge the PR to `main` the same day, before midnight ET: the index's nightly refresh reads only `main`, so a snapshot left in an open PR is a lost day. Then prove it landed from an index_engine checkout: `python tools/check_day.py OWNER/REPO --project "Project" --public` must say `OK`. Public pages still have to pass the refresh's UAT and secret scan.

After the day, changes refresh the living version instead (never a new snapshot):
```
node scripts/snapshot.mjs <page.html> --live    # live/<Project>.html; the homepage tile opens it
```
