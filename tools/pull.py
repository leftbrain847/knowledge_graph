"""Pull the science world from Wikidata (CC0) into src/world.json. Run: python3 tools/pull.py
Discovery first: things with a discoverer or a namesake, then those people, their teachers going back, then what surrounds them.
Every limit is in LIMITS. A kept item is chosen by how many Wikipedias and sister sites cover it."""
import collections, json, pathlib, re, time, unicodedata, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENDPOINT = "https://query-next.wikidata.org/sparql"
API = "https://www.wikidata.org/w/api.php"
AGENT = "knowledge_graph/0.2 (https://github.com/leftbrain847/knowledge_graph)"
# kind: [Wikidata classes], most to keep. The first kind that fits an item wins.
KINDS = {
    "element": (["Q11344"], 130), "particle": (["Q22675015", "Q177013"], 60), "disease": (["Q112193867", "Q12136"], 700),
    "chemical": (["Q113145171", "Q12140"], 500), "world": (["Q2537", "Q634", "Q3559"], 700), "unit": (["Q47574"], 260),
    "algorithm": (["Q8366"], 500), "theory": (["Q65943", "Q17737", "Q408891"], 2000), "experiment": (["Q101965"], 250),
    "mission": (["Q26529", "Q148578", "Q2133344"], 100), "observatory": (["Q62832"], 180), "math": (["Q24034552"], 1800),
    "phenomenon": (["Q1293220"], 800), "invention": (["Q39546", "Q1183543"], 1200),
}
DIRECT = {"element", "math", "phenomenon"}                    # these classes have odd subclasses (a diamond, a king, a lake): only direct members
FOUND_ONLY = {"invention", "phenomenon"}                      # a namesake alone would bring in clocks and companies
BOTH = {"spouse", "sibling_of", "worked_with", "shared_prize"}       # true in both directions
NOT_ILLNESS = {"Q10737", "Q55588906"}                          # not something to browse by, or not an illness at all
LEAST = {"invention": 5, "disease": 3, "theory": 3, "chemical": 3, "observatory": 3, "algorithm": 2, "unit": 2, "math": 2}   # Wikipedias and sister sites a thing needs, so one museum's pots stay out
MISFILED = {"Q2849638", "Q42423530", "Q2872612", "Q4135593", "Q4949837", "Q73", "Q992460", "Q7706512", "Q115800107", "Q3753782", "Q105095278", "Q18061536"}   # filed as a disease, theory, experiment or invention, but a bone joint, a snail, film tricks, a chat protocol, an anthem, Bible scholarship, two abuses of people, a computer-made model and a record label
NOT_TRUE = {("Q27997172", "Q317521"), ("Q498144", "Q316583")}                          # links Wikidata has wrong: Aristotle's biology was not worked out by Elon Musk, and the Christofides algorithm's Serdyukov is a mathematician, not the politician
MEET = {"student_of": 15, "worked_with": 60, "spouse": 60}     # they have to have been alive at the same time, and the second born at most this many years after the first
NOT_UNITS = {"Q167", "Q2111"}                                 # pi and the speed of light
YEARS = {"person": ["P569"], "mission": ["P619"], "asteroid": ["P575"], "work": ["P577"], "org": ["P571"], "observatory": ["P571"], "prize": ["P571"]}   # anything else: P575
LIMITS = {"together": 20, "event_links": 2, "grave_links": 3, "illness_links": 2, "crater_people": 1, "generations": 12, "teacher_sitelinks": 4, "asteroids": 1200, "works": 1200, "works_sitelinks": 10, "org_links": 4, "field_links": 5, "influence_sitelinks": 20, "influence_steps": 2, "finds": 12, "about": 160}   # finds: inventions kept per person, so one dig full of pots is not a career; about: longest description
PRIZES = {"Q38104": "Nobel Prize in Physics", "Q44585": "Nobel Prize in Chemistry", "Q80061": "Nobel Prize in Physiology or Medicine", "Q35637": "Nobel Peace Prize",
          "Q37922": "Nobel Prize in Literature", "Q28835": "Fields Medal", "Q185667": "Turing Award", "Q188184": "Abel Prize", "Q28003": "Copley Medal", "Q845333": "Wolf Prize in Physics", "Q915604": "Wolf Prize in Mathematics"}
FAMOUS = {"jobs": ["Q169470", "Q593644", "Q170790", "Q11063", "Q864503", "Q205375", "Q82594", "Q520549", "Q2374149", "Q3621491", "Q901", "Q81096", "Q39631", "Q4964182", "Q3126128", "Q350979", "Q2055046"], "sitelinks": 35}   # physicist, chemist, mathematician, astronomer, biologist, inventor, computer scientist, geologist, botanist, archaeologist, scientist, engineer, physician, philosopher, geneticist, zoologist, physiologist
# A listed job is not enough: Wikidata also lists one for presidents, painters and killers. The description itself has to name a science job, and not a crime.
SCIENCE = re.compile(r"ologist|physic|chemi|mathemat|astronom|astrophys|cosmolog|scien|engineer|invent|botan|statistic|logician|naturalist|natural philos|philosoph|anatom|surgeon|medic|geneticist|explorer|geograph|polymath|programmer|psychiatr|metallurg|virolog|nurse|researcher|geodes|crystallograph|alchem", re.I)
CRIME = re.compile(r"killer|murder|war crim|crimes against|terroris|perpetrator|nazi (politician|ss|physician|doctor|officer|figure)|holocaust denier", re.I)
# Wikidata files conspiracy theories next to scientific ones, and old racist diagnoses next to diseases. They stay out, and so does anyone who is only here because of one.
NOT_SCIENCE = re.compile(r"conspiracy|anti-?semit|scientific racism|pejorative|pseudohistor|great replacement", re.I)
WINNER_SITELINKS = 10
FLIGHTS = {"astronaut": "Q11631", "kinds": ["Q752783", "Q18201623", "Q2133344"], "sitelinks": 10}    # human spaceflight, space station expedition, space mission
FLOWN = {"Q21516082", "Q23657248", "Q24022611", "Q24175520", "Q113547549", "Q126454950", "Q130569802", "Q135822263"}   # station expeditions 53-56, 70 and 72-74: flown, but Wikidata has no dates
NOT_FLOWN = re.compile(r"cancel|contingency|never flew|unflown", re.I)
STORY_PEOPLE = ["Jan Hendrik Schön", "Victor Ninov", "Valentina Tereshkova", "Florence Nightingale", "Roger Bruce Chaffee"]          # must be in, whatever the rules say
PREFIX = "".join(f"PREFIX {k}: <{v}> " for k, v in {"wd": "http://www.wikidata.org/entity/", "wdt": "http://www.wikidata.org/prop/direct/", "p": "http://www.wikidata.org/prop/",
    "ps": "http://www.wikidata.org/prop/statement/", "pq": "http://www.wikidata.org/prop/qualifier/", "schema": "http://schema.org/", "rdfs": "http://www.w3.org/2000/01/rdf-schema#", "wikibase": "http://wikiba.se/ontology#"}.items())


def patience(wait, asked):
    """Seconds to wait: ours, or what the server asked for if that is longer."""
    return max(wait, int(asked)) if str(asked or "").isdigit() else wait


def ask(query):
    for wait in (2, 10, 40, None):
        try:
            req = urllib.request.Request(ENDPOINT, urllib.parse.urlencode({"query": PREFIX + query}).encode(), {"User-Agent": AGENT, "Accept": "application/sparql-results+json"})
            rows = json.load(urllib.request.urlopen(req, timeout=120))["results"]["bindings"]
            time.sleep(0.4)
            return [{k: v["value"].replace("http://www.wikidata.org/entity/", "") for k, v in r.items()} for r in rows]
        except TimeoutError:
            if wait is None: raise
            time.sleep(wait)
        except urllib.error.HTTPError as e:
            if wait is None or e.code not in (429, 500, 502, 503, 504):
                raise RuntimeError(e.read()[:400].decode()) from e
            time.sleep(patience(wait, e.headers.get("Retry-After")))


def over(ids, body, head, size=2500):
    """Run one query over many ids, in batches."""
    ids, rows = sorted(set(ids)), []
    for i in range(0, len(ids), size):
        rows += ask(f"SELECT DISTINCT {head} WHERE {{ VALUES ?x {{ {' '.join('wd:' + q for q in ids[i:i + size])} }} {body} }}")
    return rows


def year(v):
    """The year as people say it. Wikidata gives old dates in today's calendar, which can push early January back a year, so before 1582 count back."""
    m = re.match(r"^([+-]?)(\d+)-(\d\d)-(\d\d)", v or "")
    if not m: return None
    y, mo, d = (-1 if m[1] == "-" else 1) * int(m[2]), int(m[3]), int(m[4])
    if y >= 1583 or not mo or not d or (mo, d) == (1, 1): return y
    a = (14 - mo) // 12; yy, mm = y + 4800 - a, mo + 12 * a - 3
    c = d + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - yy // 100 + yy // 400 - 32045 + 32082      # day number, then read it as Julian
    e = (4 * c + 3) // 1461
    return e - 4800 + ((5 * (c - 1461 * e // 4) + 2) // 153) // 10


def shorten(text):
    """At most LIMITS["about"] characters, ending on a whole word."""
    n = LIMITS["about"]
    return text if len(text) <= n else text[:n].rsplit(" ", 1)[0].rstrip(" ,;:(") + "…"


def mend(texts, what="descriptions"):
    """The query service breaks some math letters into U+FFFD. Read those texts again from the Wikidata API, fifty at a time, as plain letters. Drop any that stay broken."""
    bad = sorted(q for q, t in texts.items() if "\ufffd" in t)
    for i in range(0, len(bad), 50):
        q = urllib.parse.urlencode({"action": "wbgetentities", "ids": "|".join(bad[i:i + 50]), "props": what, "languages": "en", "format": "json", "maxlag": 5})
        found = {}
        for wait in (30, 90, None):                             # busy or told to slow down: wait as long as asked, then give up
            try:
                got = json.load(urllib.request.urlopen(urllib.request.Request(API + "?" + q, None, {"User-Agent": AGENT}), timeout=60)); found = got.get("entities", {})
                if "error" not in got: break
                why, asked = got["error"].get("code"), None
                if why != "maxlag": wait = None
            except urllib.error.HTTPError as e: why, asked = e.code, e.headers.get("Retry-After"); wait = wait if e.code in (429, 503) else None
            if wait is None: print("could not mend", what, why); break
            time.sleep(patience(wait, asked))
        for x, e in found.items():
            if "en" in e.get(what, {}): texts[x] = unicodedata.normalize("NFKC", e[what]["en"]["value"])
        time.sleep(1)
    if what == "descriptions" and (ROOT / "src" / "world.json").exists():       # refused: use the last good copy, if there is one
        last = {f"Q{i[0]}": i[4] for i in json.loads((ROOT / "src" / "world.json").read_text())["items"]}
        for q in bad:
            if "\ufffd" in texts[q] and last.get(q) and "\ufffd" not in last[q]: texts[q] = last[q]
    left = [q for q in bad if "\ufffd" in texts[q]]
    for q in left: del texts[q]
    if left: print("dropped, still broken:", what, left)
    if bad: print("mended", len(bad) - len(left), "of", len(bad), what)


def main():
    kind, links = {}, set()                                     # links: (from, property, to, year or None)
    for k, (classes, cap) in KINDS.items():
        cs = " ".join("wd:" + c for c in classes)
        path = "wdt:P31" if k in DIRECT else "wdt:P31/wdt:P279*"; other = "" if k in FOUND_ONLY else "UNION { ?x wdt:P138 ?h }"
        rows = ask(f"SELECT ?x ?s (COUNT(DISTINCT ?h) AS ?n) (SAMPLE(?h) AS ?who) WHERE {{ VALUES ?c {{ {cs} }} ?x {path} ?c . {{ ?x wdt:P61 ?h }} {other} ?h wdt:P31 wd:Q5 . ?x wikibase:sitelinks ?s }} GROUP BY ?x ?s")
        rows.sort(key=lambda r: -int(r["s"]) - LIMITS["together"] * (int(r["n"]) > 1))      # things that join two people make the best links
        rows = [r for r in rows if r["x"] not in kind and r["x"] not in NOT_UNITS | NOT_ILLNESS | MISFILED and int(r["s"]) >= LEAST.get(k, 1)]
        if k == "invention":
            count, few = collections.Counter(), []
            for r in rows:
                count[r["who"]] += 1
                if count[r["who"]] <= LIMITS["finds"]: few.append(r)
            rows = few
        new = [r["x"] for r in rows][:cap]
        kind.update(dict.fromkeys(new, k)); print(k, len(new))
    for r in over(kind, "?x schema:description ?l . FILTER(LANG(?l) = 'en')", "?x ?l", 1500):
        if NOT_SCIENCE.search(r["l"]) and kind.pop(r["x"], None): print("left out:", r["l"][:90])
    things = list(kind)
    for prop, name in (("P61", "found_by"), ("P138", "named_after")):
        for r in over(things, f"?x wdt:{prop} ?h . ?h wdt:P31 wd:Q5", "?x ?h"):
            links.add((r["x"], name, r["h"], None)); kind[r["h"]] = "person"
    for n in STORY_PEOPLE:
        for r in ask(f'SELECT ?x WHERE {{ {{?x rdfs:label "{n}"@en}} UNION {{?x rdfs:label "{n}"@mul}} UNION {{?x rdfs:label "{n}"@de}} ?x wdt:P31 wd:Q5 }}'): kind[r["x"]] = "person"
    people = {q for q, k in kind.items() if k == "person"}; print("people from things", len(people))
    pz = " ".join("wd:" + q for q in PRIZES); jobs = " ".join("wd:" + q for q in FAMOUS["jobs"]); trips = " ".join("wd:" + q for q in FLIGHTS["kinds"])
    people |= {r["x"] for r in ask(f"SELECT DISTINCT ?x WHERE {{ VALUES ?a {{ {pz} }} ?x wdt:P166 ?a ; wdt:P31 wd:Q5 ; wikibase:sitelinks ?s . FILTER(?s >= {WINNER_SITELINKS}) }}")}; print("with prize winners", len(people))
    known = [r["x"] for r in ask(f"SELECT DISTINCT ?x WHERE {{ VALUES ?o {{ {jobs} }} ?x wdt:P106 ?o ; wdt:P31 wd:Q5 ; wikibase:sitelinks ?s . FILTER(?s >= {FAMOUS['sitelinks']}) }}")]
    known = over(known, "?x schema:description ?l . FILTER(LANG(?l) = 'en')", "?x ?l", 1500)
    people |= {r["x"] for r in known if SCIENCE.search(r["l"]) and not CRIME.search(r["l"])}; print("with famous scientists", len(people))
    crew = ask(f"SELECT DISTINCT ?m ?x WHERE {{ VALUES ?c {{ {trips} }} ?m wdt:P31/wdt:P279* ?c ; wdt:P1029 ?x ; wikibase:sitelinks ?s . ?x wdt:P106 wd:{FLIGHTS['astronaut']} ; wdt:P31 wd:Q5 . FILTER(?s >= {FLIGHTS['sitelinks']}) }}")
    flew = {r["x"] for prop in ("P619", "P580", "P582") for r in over({r["m"] for r in crew}, f"?x wdt:{prop} ?d . FILTER(?d < NOW())", "?x")} | FLOWN      # a crew was named for some flights that never left
    flew -= {r["x"] for r in over(flew, "?x schema:description ?l . FILTER(LANG(?l) = 'en')", "?x ?l") if NOT_FLOWN.search(r["l"])}
    for r in [r for r in crew if r["m"] in flew]:
        if kind.setdefault(r["m"], "mission") == "mission": people.add(r["x"]); links.add((r["x"], "flew_on", r["m"], None))
    print("with astronauts", len(people))
    edge = people
    for g in range(LIMITS["generations"]):
        rows = over(edge, f"?x wdt:P184|wdt:P1066 ?t . ?t wdt:P31 wd:Q5 . ?t wikibase:sitelinks ?s . FILTER(?s >= {LIMITS['teacher_sitelinks']})", "?x ?t")
        edge = {r["t"] for r in rows} - people
        if not edge: break
        people |= edge; print(" teachers, step", g + 1, len(edge))
    for _ in range(LIMITS["influence_steps"]):
        for r in over(people, f"?x wdt:P737 ?t . ?t wdt:P31 wd:Q5 . ?t wikibase:sitelinks ?s . FILTER(?s >= {LIMITS['influence_sitelinks']})", "?t"): people.add(r["t"])
    # one more ring of family, if they also won a kept prize
    for r in over(people, f"VALUES ?a {{ {pz} }} ?x wdt:P22|wdt:P25|wdt:P40|wdt:P26 ?t . ?t wdt:P166 ?a", "?t"): people.add(r["t"])
    kind.update(dict.fromkeys(people, "person")); print("people", len(people))
    def pull(prop, name, flip=False, keep=None):
        for r in over(people, f"?x wdt:{prop} ?t", "?x ?t"):
            t = r["t"]
            if re.fullmatch(r"Q\d+", t) and (keep is None or t in keep): links.add((t, name, r["x"], None) if flip else (r["x"], name, t, None))
    for prop, name, flip in (("P184", "student_of", 0), ("P1066", "student_of", 0), ("P802", "student_of", 1), ("P185", "student_of", 1), ("P22", "child_of", 0), ("P25", "child_of", 0),
                             ("P40", "child_of", 1), ("P26", "spouse", 0), ("P737", "influenced_by", 0)):
        pull(prop, name, flip, people)
    kind.update(dict.fromkeys(PRIZES, "prize"))
    for r in over(people, f"VALUES ?a {{ {pz} }} ?x p:P166 ?st . ?st ps:P166 ?a . OPTIONAL {{ ?st pq:P585 ?d }}", "?x ?a ?d"): links.add((r["x"], "won", r["a"], year(r.get("d"))))
    # things around people, kept only when enough of these people share them
    for prop, name, k, least in (("P101", "works_in", "field", LIMITS["field_links"]), ("P69", "studied_at", "org", LIMITS["org_links"]), ("P108", "worked_at", "org", LIMITS["org_links"])):
        rows = [r for r in over(people, f"?x wdt:{prop} ?t", "?x ?t") if re.fullmatch(r"Q\d+", r["t"])]
        n = collections.Counter(r["t"] for r in rows)
        for r in rows:
            if n[r["t"]] >= least and kind.get(r["t"], k) == k: kind[r["t"]] = k; links.add((r["x"], name, r["t"], None))
    for r in over(people, "?x wdt:P19/wdt:P17 ?t . FILTER NOT EXISTS { ?t wdt:P576 ?gone }", "?x ?t"): kind.setdefault(r["t"], "country"); links.add((r["x"], "born_in", r["t"], None))
    for r in over([q for q, k in kind.items() if k == "org"], "?x wdt:P17 ?t . FILTER NOT EXISTS { ?t wdt:P576 ?gone }", "?x ?t"): kind.setdefault(r["t"], "country"); links.add((r["x"], "is_in", r["t"], None))
    rows = over(people, f"?w wdt:P50 ?x . ?w wikibase:sitelinks ?s . FILTER(?s >= {LIMITS['works_sitelinks']}) ?w wdt:P31/wdt:P279* wd:Q47461344", "?x ?w ?s")
    best = [w for w, _ in sorted({(r["w"], int(r["s"])) for r in rows}, key=lambda t: -t[1])][:LIMITS["works"]]
    for r in rows:
        if r["w"] in best and kind.get(r["w"], "work") == "work": kind[r["w"]] = "work"; links.add((r["w"], "written_by", r["x"], None))
    rows = over(people, "?a wdt:P138 ?x . ?a wdt:P31 wd:Q3863 . ?a wikibase:sitelinks ?s", "?x ?a ?s"); seen = set(); fame = collections.Counter(l[2] for l in links)
    for r in sorted(rows, key=lambda r: (-fame[r["x"]], r["a"])):
        if len(seen) < LIMITS["asteroids"]: seen.add(r["a"]); kind[r["a"]] = "asteroid"; links.add((r["a"], "named_after", r["x"], None))
    # the livelier links: family, partners, shared moments, craters, graves, illnesses
    for prop, name in (("P3373", "sibling_of"), ("P1327", "worked_with"), ("P3342", "worked_with"), ("P451", "worked_with")): pull(prop, name, False, people)
    for prop, name, k, least in (("P1344", "took_part_in", "event", LIMITS["event_links"]), ("P119", "buried_at", "grave", LIMITS["grave_links"]), ("P509", "died_of", "disease", LIMITS["illness_links"])):
        only = "{ ?t (wdt:P31|wdt:P279)/wdt:P279* wd:Q12136 } UNION { ?t wdt:P31/wdt:P279* wd:Q112193867 }" if k == "disease" else ""       # a cause of death is not always an illness
        rows = [r for r in over(people, f"?x wdt:{prop} ?t . {only}", "?x ?t") if re.fullmatch(r"Q\d+", r["t"]) and r["t"] not in NOT_ILLNESS | MISFILED]
        n = collections.Counter(r["t"] for r in rows)
        for r in rows:
            if n[r["t"]] >= least and kind.get(r["t"], k) == k: kind[r["t"]] = k; links.add((r["x"], name, r["t"], None))
    had = {(l[0], l[2]) for l in links}
    for r in over(people, "?x wdt:P800 ?t", "?x ?t"):
        if kind.get(r["t"]) in KINDS and (r["t"], r["x"]) not in had: links.add((r["x"], "known_for", r["t"], None))
    kind["Q405"] = "world"; bodies = {q for q, k in kind.items() if k == "world"} | {"Q111", "Q308", "Q313"}; taken = collections.Counter()
    for r in sorted(over(people, "?c wdt:P138 ?x . ?c wdt:P31/wdt:P279* wd:Q55818 . ?c wdt:P376 ?b", "?x ?c ?b"), key=lambda r: r["c"]):
        if r["b"] in bodies and taken[r["x"]] < LIMITS["crater_people"]: taken[r["x"]] += 1; kind[r["b"]] = "world"; kind[r["c"]] = "crater"; links |= {(r["c"], "named_after", r["x"], None), (r["c"], "is_on", r["b"], None)}
    ideas = [q for q, k in kind.items() if k in KINDS]
    for prop, name, flip in (("P361", "part_of", 0), ("P527", "part_of", 1), ("P279", "kind_of", 0), ("P144", "based_on", 0), ("P2283", "based_on", 0), ("P1269", "part_of", 0), ("P138", "named_after", 0)):
        for r in over(ideas, f"?x wdt:{prop} ?t", "?x ?t"):
            if kind.get(r["t"]) in KINDS: links.add((r["t"], name, r["x"], None) if flip else (r["x"], name, r["t"], None))
    share = collections.defaultdict(set)
    for a, pr, b, y in links:
        if pr == "won" and y: share[(b, y)].add(a)
    links |= {(a, "shared_prize", b, y) for (_, y), g in share.items() for a in g for b in g if a < b}
    links = {l for l in links if l[0] in kind and l[2] in kind and l[0] != l[2]}
    links |= {(b, p, a, y) for a, p, b, y in links if p in BOTH}
    used = {l[0] for l in links} | {l[2] for l in links}
    # names, years, and how widely covered
    name, when, site = {}, {}, {}
    for r in over(used, "?x rdfs:label ?l . FILTER(LANG(?l) = 'en' || LANG(?l) = 'mul') BIND(LANG(?l) AS ?g)", "?x ?l ?g", 1500):
        if r["g"] == "en" or r["x"] not in name: name[r["x"]] = r["l"]
    about = {}
    for r in over([q for q in used if kind[q] not in ("asteroid", "crater", "country", "prize", "field")], "?x schema:description ?l . FILTER(LANG(?l) = 'en')", "?x ?l", 1500): about[r["x"]] = r["l"]
    for q in [q for q in about if kind[q] != "person" and NOT_SCIENCE.search(about[q])]: print("left out:", name.pop(q, q))
    mend(about); mend(name, "labels"); about = {q: shorten(t) for q, t in about.items()}
    for prop in ("P569", "P575", "P619", "P577", "P571"):
        for r in over(used, f"?x wdt:{prop} ?d", "?x ?d", 1500):
            y = year(r["d"])
            if y is not None and prop in YEARS.get(kind[r["x"]], ["P575"]): when[r["x"]] = min(y, when.get(r["x"], 9999))
    died = {}
    for r in over([q for q in used if kind[q] == "person"], "?x wdt:P570 ?d", "?x ?d", 1500):
        if year(r["d"]) is not None: died[r["x"]] = max(year(r["d"]), died.get(r["x"], -9999))
    def possible(l):
        """Do the dates allow this link? Unknown dates do."""
        a, p, b, _ = l; ya, yb = when.get(a), when.get(b)
        if (a, b) in NOT_TRUE: return False
        if p == "died_of": return a in died                      # never a cause of death without a death
        if p == "found_by" and kind[a] not in ("element", "world"): return ya is None or yb is None or ya > yb + 5      # an element's or comet's year is its first sighting
        if p not in MEET: return True
        if ya is not None and yb is not None and (yb - ya > MEET[p] or p != "student_of" and ya - yb > MEET[p]): return False
        return not (a in died and yb is not None and died[a] < yb or b in died and ya is not None and died[b] < ya)
    n = len(links); links = {l for l in links if possible(l)}; print("impossible links left out:", n - len(links))
    for r in over(used, "?x wikibase:sitelinks ?s", "?x ?s"): site[r["x"]] = int(r["s"])
    used = {q for l in links if l[0] in name and l[2] in name for q in (l[0], l[2])}
    ids = sorted((q for q in used if q in name), key=lambda q: (list(dict.fromkeys(kind.values())).index(kind[q]), -site.get(q, 0), q)); at = {q: i for i, q in enumerate(ids)}
    kinds = list(dict.fromkeys(kind[q] for q in ids)); props = sorted({l[1] for l in links})
    best = {}
    for a, p, b, y in links:
        if a in at and b in at: best[(at[a], props.index(p), at[b])] = y or best.get((at[a], props.index(p), at[b]))
    flat = [[a, p, b, y] if y else [a, p, b] for (a, p, b), y in sorted(best.items())]
    out = {"pulled": time.strftime("%Y-%m-%d"), "kinds": kinds, "props": props, "items": [[int(q[1:]), kinds.index(kind[q]), name[q], when.get(q), about.get(q, ""), site.get(q, 0)] for q in ids], "links": flat}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")); (ROOT / "src" / "world.json").write_text(text)
    print(len(ids), "items", len(flat), "links", round(len(text.encode()) / 1e6, 2), "MB", dict(collections.Counter(kind[q] for q in ids)), dict(collections.Counter(props[l[1]] for l in flat)))


if __name__ == "__main__": main()
