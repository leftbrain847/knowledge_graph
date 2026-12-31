# Knowledge Graph

Pick any two things in science and read how they connect: "How is the zipper connected to Uranus?" The engine (`src/engine.mjs`) knows nothing about science, so another world can use it.

One split screen. The top half is the sentence and its story; the bottom half drives it live.

- **Sentence:** opens blank. Picking one thing moves you to the next blank. The lit word and the search box share a color: that is what you are changing. Pin a name to set the rest aside; unpin and it rejoins.
- **Routes:** most variety crosses the most categories (`wide`), rarest links uses the least common kinds of link, fewest steps is the shortest. The line underneath says what the chosen one means, with this story's numbers.
- **Filters:** category, then type (people are split by what they did: `groups`), then single things. Suggestions are ready-made questions (`examples`) that work as filters. Only things that connect are offered.
- **Divider:** four stops, and never taller than what is in the top half.

Files: `src/page.html` (the screen), `src/sentence.mjs` (slots, pin, divider and sections as plain data), `src/engine.mjs`, `src/words.mjs`, and:

- `src/world.json`: the facts, a capped slice of Wikidata (CC0). `python3 tools/pull.py` pulls it again; every limit is at the top of that file.
- `src/science.mjs`: how this world reads: kinds, people's sections, the short property list with its headings, examples, and two withdrawn findings added by hand.

## Run
```
node build.mjs   # writes web/knowledge_graph.html; open it in a browser
```

## Test
```
node --test
```

## Deployed
- Day snapshot: `snapshots/2026-12-30 - Knowledge Graph.html` (frozen; never edited)
- Living version: `live/Knowledge Graph.html` (updated by every later change; the homepage tile opens it)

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

## Roll back
Version 1, the first split screen with the smaller world, is commit `76518d4`. To go back: `git checkout 76518d4 -- src web live tests tools`, then `node --test`, and merge that as a PR. Version 1 files a few conspiracy theories (Great Replacement, Jewish Bolshevism and others) as theories. Before merging, take them out of the restored `src/world.json`: every item that is not a person and whose description matches `NOT_SCIENCE` in `tools/pull.py` on `main`. Links point at items by position, so renumber them after removing any. Then rebuild `web` and `live`.
