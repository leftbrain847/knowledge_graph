// How the science world reads: its kinds of item, its short property list, and the examples. The facts are in world.json (tools/pull.py).
export const WORLD = {
  // kind: [one, many, what its year means]
  kinds: {
    person: ["person", "people", "born"], element: ["element", "elements", "found"], particle: ["particle", "particles", "found"], chemical: ["chemical", "chemicals", "found"],
    disease: ["disease", "diseases", "described"], theory: ["theory or theorem", "theories and theorems", "stated"], math: ["idea in maths", "ideas in maths", "introduced"],
    algorithm: ["algorithm", "algorithms", "invented"], phenomenon: ["phenomenon", "phenomena", "found"], experiment: ["experiment", "experiments", "first done"], finding: ["withdrawn finding", "withdrawn findings", "claimed"],
    world: ["planet, moon or comet", "planets, moons and comets", "found"], asteroid: ["asteroid", "asteroids", "found"], mission: ["space mission", "space missions", "launched"], observatory: ["observatory", "observatories", "founded"],
    invention: ["invention", "inventions", "invented"], unit: ["unit", "units", ""], work: ["written work", "written works", "published"],
    prize: ["prize", "prizes", "first given"], field: ["field", "fields", ""], org: ["university or organization", "universities and organizations", "founded"], country: ["country", "countries", ""]
  },
  start: [["People", ["person"]], ["Matter and life", ["element", "particle", "chemical", "disease"]], ["Ideas", ["theory", "math", "algorithm", "phenomenon", "experiment", "finding"]],
    ["Space", ["world", "asteroid", "mission", "observatory"]], ["Made and written", ["invention", "work", "unit"]], ["Prizes and places", ["prize", "org", "country", "field"]]],
  // property: says forward, says backward, and the heading each way sits under. hub: so many items share it that going straight back is noise.
  props: {
    found_by: { says: ["was found by", "found"], group: ["Who found it", "What they found"] },
    written_by: { says: ["was written by", "wrote"], group: ["Who wrote it", "What they wrote"] },
    student_of: { says: ["studied under", "taught"], group: ["Teachers and students", "Teachers and students"] },
    child_of: { says: ["is a child of", "is a parent of"], group: ["Family", "Family"] },
    spouse: { says: ["married", "married"], group: ["Family", "Family"], both: true },
    influenced_by: { says: ["was influenced by", "influenced"], group: ["Influence", "Influence"] },
    won: { says: ["won", "was won by"], group: ["Prizes", "Who won it"], hub: true },
    works_in: { says: ["worked in the field of", "was the field of"], group: ["Study and work", "Whose field"], hub: true },
    studied_at: { says: ["studied at", "was attended by"], group: ["Study and work", "Who was there"], hub: true },
    worked_at: { says: ["worked at", "employed"], group: ["Study and work", "Who was there"], hub: true },
    named_after: { says: ["is named after", "gave their name to"], group: ["Named after", "Named after them"] },
    born_in: { says: ["was born in what is now", "is the birthplace of"], group: ["Where from", "Who was born there"], hub: true },
    is_in: { says: ["is in", "is home to"], group: ["Where", "What is there"], hub: true }
  },
  // The builder leads with the headings that make the best chains. "Which" and "When" are its own.
  order: ["Who found it", "What they found", "Who wrote it", "Who won it", "Teachers and students", "Family", "Prizes", "Named after them", "Named after", "Influence", "What they wrote", "Study and work", "Who was there", "Whose field", "Where from", "Who was born there", "Where", "What is there"],
  pinFirst: ["prize", "field", "org", "country"],
  examples: [
    ["Elements found by a student of another element's finder", "element", [["found_by", "student_of", "~found_by:element"]]],
    ["Prize winners taught by a prize winner", "person", [["won"], ["student_of", "won"]]],
    ["Who has both a unit and an asteroid?", "person", [["~named_after:unit"], ["~named_after:asteroid"]]],
    ["Space missions named after someone who found a moon, planet or comet", "mission", [["named_after", "~found_by:world"]]],
    ["Inventors whose teacher found an element", "person", [["~found_by:invention"], ["student_of", "~found_by:element"]]],
    ["People with a withdrawn finding", "person", [["~found_by:finding"]]]
  ],
  // Written by hand: Wikidata doesn't record these. [kind, name, year, property, target, withdrawn, note]
  extra: [
    ["finding", "First claim of element 118", 1999, "found_by", "Victor Ninov", true, "Withdrawn in 2002 after an investigation found the data had been fabricated."],
    ["finding", "Molecular transistor results", 2001, "found_by", "Jan Hendrik Schön", true, "Withdrawn after a 2002 investigation found the data had been fabricated."]
  ]
};
