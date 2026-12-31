# A bigger world (2026-12-31)

J asked for a big expansion, live once it passed its checks, with a way back (see Roll back in the README).

- From 11,531 things and 37,779 links to 20,501 and 75,623. Added: every winner of the 11 prizes with some coverage, well-known scientists, astronauts and the flights they were on (`flew_on`), and the writers and thinkers who shaped them, two steps back.
- A thing needs a minimum of Wikipedia coverage (`LEAST`), and one person keeps at most 12 inventions. Before this, an Egyptologist ranked second in the whole world for pots he dug up.
- A scientist is someone whose own description names a science job. The listed job alone let in presidents, painters, serial killers and war criminals. People tied to a thing in the graph (a disease named after them, say) stay, whoever they were.
- Conspiracy theories and racist diagnoses stay out (`NOT_SCIENCE`): Wikidata files them as theories and diseases. Version 1 still has a few, so clean them out if it is ever restored.
- Dates have to allow a link: a finder is born before the find, teacher and student or two colleagues overlap in life, and a flight has to have launched. Known errors in Wikidata are listed by hand (`NOT_TRUE`, `MISFILED`).
- Diamonds no longer count as elements, and a cause of death only counts as a disease if Wikidata says it is one.
- Descriptions end on a whole word, and math letters the query service breaks are read again from the Wikidata API.
- The list still sorts by number of links. Coverage only breaks ties.
- Finding routes was sped up to make room: same length and same score as before on 120 random pairs, in under half the time.
