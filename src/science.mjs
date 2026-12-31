// How the science world reads: its kinds of item, its short property list, and the examples. The facts are in world.json (tools/pull.py).
export const WORLD = {
  // kind: [one, many, what its year means]
  kinds: {
    person: ["person", "people", "born"], element: ["element", "elements", "discovered"], particle: ["particle", "particles", "discovered"], chemical: ["chemical", "chemicals", "discovered"],
    disease: ["disease", "diseases", "described"], theory: ["theory or theorem", "theories and theorems", "stated"], math: ["idea in maths", "ideas in maths", "introduced"],
    algorithm: ["algorithm", "algorithms", "invented"], phenomenon: ["phenomenon", "phenomena", "discovered"], experiment: ["experiment", "experiments", "first done"], finding: ["withdrawn finding", "withdrawn findings", "claimed"],
    event: ["event", "events", "in"], grave: ["burial place", "burial places", ""], crater: ["crater", "craters", ""],
    world: ["planet, moon or comet", "planets, moons and comets", "discovered"], asteroid: ["asteroid", "asteroids", "discovered"], mission: ["space mission", "space missions", "launched"], observatory: ["observatory", "observatories", "founded"],
    invention: ["invention", "inventions", "invented"], unit: ["unit", "units", ""], work: ["written work", "written works", "published"],
    prize: ["prize", "prizes", "first given"], field: ["field", "fields", ""], org: ["university or organization", "universities and organizations", "founded"], country: ["country", "countries", ""]
  },
  // Sections inside a kind that Wikidata doesn't split. [name, words in the description, words in the fields they worked in (only used when the description says nothing)]. Someone can be in several; rest catches the others.
  groups: { person: { rest: "other people", in: {
    mathematician: ["mathematicians", /mathematic|statistic|geomet|logician|computer scien|cryptog|cryptolog|programmer/, /mathemat|algebra|analysis|number theory|topology|geometry|probability|statistic|combinator|group theory|logic|computer/],
    thinker: ["thinkers", /philosoph|writer|\bpoet|author|theolog|historian|linguist|playwright|novelist|econom|sociolog|orientalist|philolog|essayist|journalist|humanist|jurist|lawyer|scholar|egyptolog|archaeolog|anthropolog|rabbi|priest|bishop|jesuit|\bmonk|friar|reformer|rhetor|political theorist/, /philosoph|econom|history|linguist|theolog|literature|law|archaeolog/],
    doctor: ["life scientists", /physician|doctor|biolog|botan|zoolog|anatom|surgeon|patholog|neuro|psych|physiolog|medic|pharmac|naturalist|genetic|dermatolog|ophthalm|pediatric|entomolog|immunolog|oncolog|virolog|cardiolog|internist|nurse|paleont|epidemiolog|endocrin/, /medicine|biolog|botan|zoolog|anatom|physiolog|genetic|neuro|psych|patholog/],
    physicist: ["physicists", /physicist|physicien/, /physics|mechanics|optics|electro|thermo|relativity/],
    astronomer: ["astronomers", /astronom|astrophys|cosmolog|astrolog|planetary|selenograph/, /astronom|astrophys|cosmolog/],
    astronaut: ["astronauts", /astronaut|cosmonaut|taikonaut/, /^$/],
    chemist: ["chemists", /chemi|alchem|metallurg/, /chemi/],
    inventor: ["inventors", /engineer|invent|industrialist|architect|instrument maker|optician|watchmaker|clockmaker|business|entrepreneur|manufactur|designer/, /engineer/],
    artist: ["artists", /painter|sculptor|composer|\bartist|engraver|photographer|musician|\bactor|actress|singer|dancer|illustrator/, /painting|sculpture|music/],
    explorer: ["earth scientists", /geolog|geograph|explor|meteorolog|mineralog|cartograph|navigator|geophys|ocean|seismolog|climat|geodes|travell?er|crystallograph/, /geolog|geograph|meteorolog|mineralog/],
    ruler: ["leaders", /politician|\bking\b|queen|emperor|empress|statesman|diplomat|president|monarch|\bpope\b|duke|prince|revolutionary|general\b|military|officer|minister/, /politic/]
  } } },
  start: [["People", ["person"]], ["Matter and life", ["element", "particle", "chemical", "disease"]], ["Ideas", ["theory", "math", "algorithm", "phenomenon", "experiment", "finding"]],
    ["Space", ["world", "crater", "asteroid", "mission", "observatory"]], ["Made and written", ["invention", "work", "unit"]], ["Moments and places", ["prize", "event", "org", "grave", "country", "field"]]],
  // property: says forward, says backward, and the heading each way sits under. hub: so many items share it that going straight back is noise.
  props: {
    found_by: { says: ["was {found} by", "{found}"], group: ["Who discovered or invented it?", "What did they discover or invent?"] },
    written_by: { says: ["was written by", "wrote"], group: ["Who wrote it?", "What did they write?"] },
    student_of: { says: ["studied under", "taught or supervised"], group: ["Who trained them, or whom did they train?", "Who trained them, or whom did they train?"] },
    child_of: { says: ["is a child of", "is a parent of"], group: ["Who were they related to?", "Who were they related to?"] },
    spouse: { says: ["married", "married"], group: ["Who were they related to?", "Who were they related to?"], both: true },
    sibling_of: { says: ["was a sibling of", "was a sibling of"], group: ["Who were they related to?", "Who were they related to?"], both: true },
    worked_with: { says: ["worked closely with", "worked closely with"], group: ["Who did they work with?", "Who did they work with?"], both: true },
    shared_prize: { says: ["won the same prize in the same year as", "won the same prize in the same year as"], group: ["Who did they work with?", "Who did they work with?"], both: true },
    known_for: { says: ["is known for", "made {} famous"], group: ["What are they known for?", "Who is known for it?"] },
    flew_on: { says: ["flew on", "carried"], group: ["What were they part of?", "Who was part of it?"] },
    took_part_in: { says: ["took part in", "was attended by"], group: ["What were they part of?", "Who was part of it?"], hub: true },
    buried_at: { says: ["is buried at", "is the resting place of"], group: ["How did they die, and where are they buried?", "Who is buried there?"], hub: true },
    died_of: { says: ["died of", "killed"], group: ["How did they die, and where are they buried?", "Who died of it?"], hub: true },
    is_on: { says: ["is on", "has {}"], group: ["Where is it?", "What is based there?"], hub: true },
    part_of: { says: ["is part of", "includes"], group: ["What does it belong to?", "What does it include?"] },
    kind_of: { says: ["is a kind of", "includes"], group: ["What does it belong to?", "What does it include?"] },
    based_on: { says: ["builds on", "led to"], group: ["What does it build on?", "What came from it?"] },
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
  order: ["Who discovered or invented it?", "What did they discover or invent?", "Who wrote it?", "Who won it?", "Who trained them, or whom did they train?", "Who were they related to?", "Who did they work with?", "What are they known for?", "Who is known for it?", "Which prizes did they win?", "What carries their name?", "What were they part of?", "Who was part of it?", "How did they die, and where are they buried?", "Who died of it?", "Who is buried there?", "What does it build on?", "What came from it?", "What does it belong to?", "What does it include?", "Who is it named after?", "Whose ideas shaped them, or whom did they shape?", "What did they write?", "Where did they study and work, and on what?", "Who studied or worked there?", "Who worked in it?", "Where were they born?", "Who was born there?", "Where is it?", "What is based there?"],
  // what the builder calls an unnamed one, where "a person" would sound stiff
  anyone: { person: "someone", org: "a university or organization" },
  pinFirst: ["prize", "event", "grave", "field", "org", "country"],
  // At every joint of a thread the choice starts broad again, always in this order: [heading, the links under it].
  broad: [["Discoveries and work", ["found_by", "known_for", "written_by"]], ["Names and honors", ["named_after", "won"]], ["People", ["student_of", "worked_with", "shared_prize", "spouse", "child_of", "sibling_of", "influenced_by"]],
    ["Ideas", ["based_on", "part_of", "kind_of"]], ["Life, places and fields", ["flew_on", "took_part_in", "died_of", "buried_at", "is_on", "born_in", "is_in", "studied_at", "worked_at", "works_in"]]],
  // the verb on its own, forward and backward
  verb: { found_by: ["was discovered by", "discovered"], written_by: ["was written by", "wrote"], student_of: ["studied under", "taught"], child_of: ["was a child of", "was a parent of"], sibling_of: ["was a sibling of", "was a sibling of"], spouse: ["married", "married"],
    influenced_by: ["was influenced by", "influenced"], won: ["won", "was won by"], works_in: ["worked in", "was worked on by"], studied_at: ["studied at", "taught students like"], worked_at: ["worked at", "employed"], named_after: ["is named after", "gave a name to"],
    born_in: ["was born in what is now", "is the birthplace of"], is_in: ["is in", "is home to"], worked_with: ["worked closely with", "worked closely with"], shared_prize: ["won the same prize as", "won the same prize as"], known_for: ["is known for", "was made famous by"],
    flew_on: ["flew on", "carried"], took_part_in: ["took part in", "was attended by"], buried_at: ["is buried at", "is the resting place of"], died_of: ["died of", "killed"], is_on: ["is on", "has the crater"], part_of: ["is part of", "includes"], kind_of: ["is a kind of", "includes the kind"], based_on: ["builds on", "led to"] },
  // How dull each link is in a chain: the lower, the sooner it is used. again: the extra price of the same link twice running. Kinds in skip are only ever the ends.
  dull: { spouse: 1, sibling_of: 1, child_of: 1, worked_with: 1, found_by: 1, known_for: 1.2, named_after: 1.3, influenced_by: 1.2, based_on: 1.2, part_of: 1.5, kind_of: 2, written_by: 1.2, shared_prize: 1.3, flew_on: 1.1, took_part_in: 1.5, died_of: 1.8, buried_at: 1.8, is_on: 3, student_of: 2.6, born_in: 6, is_in: 7, studied_at: 6, worked_at: 6 },
  // The widest route: points for each new category, link type and century it touches, minus a little per step.
  wide: { cats: 12, links: 1.5, ages: 0.6, step: 1.2 },
  // The ways to connect two things: [name, what it means]. {kinds}, {all}, {steps}, {rare} and {links} are filled in for the story on screen.
  routes: { widest: ["Most variety", "Crosses the most categories: {kinds} of {all}, in {steps}."], strangest: ["Rarest links", "Uses unusual links. One appears {rare} in {links}."], shortest: ["Fewest steps", "Takes the most direct way: {steps}."] },
  again: 1.4, skip: ["field", "prize"],
  // Pairs that "Show me another" picks from, already connected.
  openers: [["Higgs boson", "Marie Curie"], ["Isaac Newton", "aspirin"], ["mass–energy equivalence", "Tycho"], ["zipper", "Uranus"], ["Turing test", "hydrogen"], ["malaria", "gravity"], ["Nikola Tesla", "Fibonacci number"], ["William Shakespeare", "electron"], ["Halley's Comet", "computer"], ["Charles Darwin", "Neptune"]],
  examples: [
    ["Elements found by a student of another element's finder", "element", [["found_by", "student_of", "~found_by:element"]]],
    ["Prize winners taught by a prize winner", "person", [["won"], ["student_of", "won"]]],
    ["Who has both a unit and an asteroid?", "person", [["~named_after:unit"], ["~named_after:asteroid"]]],
    ["Space missions named after someone who found a moon, planet or comet", "mission", [["named_after", "~found_by:world"]]],
    ["Inventors whose teacher found an element", "person", [["~found_by:invention"], ["student_of", "~found_by:element"]]],
    ["People with a withdrawn finding", "person", [["~found_by:finding"]]],
    ["Astronauts with an asteroid named after them", "person", [["flew_on"], ["~named_after:asteroid"]]],
    ["Prize winners with a child who won one too", "person", [["won"], ["~child_of:person", "won"]]],
    ["Prize winners who taught two generations of winners", "person", [["won"], ["~student_of:person", "won"], ["~student_of:person", "~student_of:person", "won"]]],
    ["Diseases that killed someone who won a prize", "disease", [["~died_of:person", "won"]]]
  ],
  // Written by hand: Wikidata doesn't record these. [kind, name, year, property, target, withdrawn, note]
  extra: [
    ["finding", "a new element, number 118", 1999, "found_by", "Victor Ninov", true, "Withdrawn in 2002 after an investigation found the data had been fabricated."],
    ["finding", "a run of breakthroughs in molecular transistors", 2001, "found_by", "Jan Hendrik Schön", true, "Withdrawn after a 2002 investigation found the data had been fabricated."]
  ]
};
