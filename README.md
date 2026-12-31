# Knowledge Graph

Build a question by tapping ("elements that were found by a person who studied under a person who found an element") and see the answer with the links that prove it. The engine (`src/engine.mjs`) knows nothing about science, so another world can use it.

`src/science.mjs` is a **hand-written starter set** of well-known facts, with no source per fact yet and its own IDs. Next: replace it with a capped pull from Wikidata.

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
