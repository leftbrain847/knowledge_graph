// How the science world reads: its kinds of item, its short property list, and the examples. The facts are in world.json (tools/pull.py).
export const WORLD = {
  // kind: [one, many, what its year means]
  kinds: {
    person: ["person", "people", "born"], element: ["element", "elements", "discovered"], particle: ["particle", "particles", "discovered"], chemical: ["chemical", "chemicals", "discovered"],
    disease: ["disease", "diseases", "described"], theory: ["theory or theorem", "theories and theorems", "stated"], math: ["idea in maths", "ideas in maths", "introduced"],
    algorithm: ["algorithm", "algorithms", "invented"], phenomenon: ["phenomenon", "phenomena", "discovered"], experiment: ["experiment", "experiments", "first done"], finding: ["withdrawn finding", "withdrawn findings", "claimed"],
    world: ["planet, moon or comet", "planets, moons and comets", "discovered"], asteroid: ["asteroid", "asteroids", "discovered"], mission: ["space mission", "space missions", "launched"], observatory: ["observatory", "observatories", "founded"],
    invention: ["invention", "inventions", "invented"], unit: ["unit", "units", ""], work: ["written work", "written works", "published"],
    prize: ["prize", "prizes", "first given"], field: ["field", "fields", ""], org: ["university or organization", "universities and organizations", "founded"], country: ["country", "countries", ""]
  },
  start: [["People", ["person"]], ["Matter and life", ["element", "particle", "chemical", "disease"]], ["Ideas", ["theory", "math", "algorithm", "phenomenon", "experiment", "finding"]],
    ["Space", ["world", "asteroid", "mission", "observatory"]], ["Made and written", ["invention", "work", "unit"]], ["Prizes and places", ["prize", "org", "country", "field"]]],
  // property: says forward, says backward, and the heading each way sits under. hub: so many items share it that going straight back is noise.
  props: {
    found_by: { says: ["was {found} by", "{found}"], group: ["Who discovered or invented it?", "What did they discover or invent?"] },
    written_by: { says: ["was written by", "wrote"], group: ["Who wrote it?", "What did they write?"] },
    student_of: { says: ["studied under", "taught or supervised"], group: ["Who trained them, or whom did they train?", "Who trained them, or whom did they train?"] },
    child_of: { says: ["is a child of", "is a parent of"], group: ["Who were they related to?", "Who were they related to?"] },
    spouse: { says: ["married", "married"], group: ["Who were they related to?", "Who were they related to?"], both: true },
    influenced_by: { says: ["was influenced by", "influenced"], group: ["Whose ideas shaped them, or whom did they shape?", "Whose ideas shaped them, or whom did they shape?"] },
    won: { says: ["won", "was won by"], group: ["Which prizes did they win?", "Who won it?"], hub: true },
    works_in: { says: ["worked in the field of", "was the field of"], group: ["Where did they study and work, and on what?", "Who worked in it?"], hub: true },
    studied_at: { says: ["studied at", "was where {} studied"], group: ["Where did they study and work, and on what?", "Who studied or worked there?"], hub: true },
    worked_at: { says: ["worked at", "was the workplace of"], group: ["Where did they study and work, and on what?", "Who studied or worked there?"], hub: true },
    named_after: { says: ["is named after", "has {} named after them"], group: ["Who is it named after?", "What carries their name?"] },
    born_in: { says: ["was born in what is now", "is the birthplace of"], group: ["Where were they born?", "Who was born there?"], hub: true },
    is_in: { says: ["is in", "is home to"], group: ["Where is it?", "What is based there?"], hub: true }
  },
  // how each kind of thing gets found: [verb, how the builder names one]. Anything else is "discovered".
  found: { invention: ["invented", "something"], algorithm: ["devised"], theory: ["worked out"], math: ["introduced"], experiment: ["devised"], finding: ["claimed", "a finding that was later withdrawn"] },
  // The builder leads with the headings that make the best chains. "Which" and "When" are its own.
  order: ["Who discovered or invented it?", "What did they discover or invent?", "Who wrote it?", "Who won it?", "Who trained them, or whom did they train?", "Who were they related to?", "Which prizes did they win?", "What carries their name?", "Who is it named after?", "Whose ideas shaped them, or whom did they shape?", "What did they write?", "Where did they study and work, and on what?", "Who studied or worked there?", "Who worked in it?", "Where were they born?", "Who was born there?", "Where is it?", "What is based there?"],
  // what the builder calls an unnamed one, where "a person" would sound stiff
  anyone: { person: "someone", org: "a university or organization" },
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
    ["finding", "a new element, number 118", 1999, "found_by", "Victor Ninov", true, "Withdrawn in 2002 after an investigation found the data had been fabricated."],
    ["finding", "a run of breakthroughs in molecular transistors", 2001, "found_by", "Jan Hendrik Schön", true, "Withdrawn after a 2002 investigation found the data had been fabricated."]
  ]
};
