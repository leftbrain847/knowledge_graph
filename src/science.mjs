// Hand-written starter world (2026-12-30): well-known facts from general knowledge, not pulled from Wikidata.
// One line per item: name | year | link: target, target; link: target. "?" after a target marks a withdrawn claim.
const RAW = {
person: `
Marie Curie|1867|student_of: Gabriel Lippmann; spouse: Pierre Curie; won: Nobel Prize in Physics@1903, Nobel Prize in Chemistry@1911
Pierre Curie|1859|spouse: Marie Curie; won: Nobel Prize in Physics@1903
Irène Joliot-Curie|1897|child_of: Marie Curie, Pierre Curie; student_of: Paul Langevin; spouse: Frédéric Joliot-Curie; won: Nobel Prize in Chemistry@1935
Frédéric Joliot-Curie|1900|spouse: Irène Joliot-Curie; won: Nobel Prize in Chemistry@1935
Paul Langevin|1872|student_of: Pierre Curie
Louis de Broglie|1892|student_of: Paul Langevin; won: Nobel Prize in Physics@1929
Gabriel Lippmann|1845|won: Nobel Prize in Physics@1908
Marguerite Perey|1909|student_of: Marie Curie
Henri Becquerel|1852|won: Nobel Prize in Physics@1903
Lord Rayleigh|1842|won: Nobel Prize in Physics@1904
J. J. Thomson|1856|student_of: Lord Rayleigh; won: Nobel Prize in Physics@1906
George Paget Thomson|1892|child_of: J. J. Thomson; won: Nobel Prize in Physics@1937
Ernest Rutherford|1871|student_of: J. J. Thomson; won: Nobel Prize in Chemistry@1908
James Chadwick|1891|student_of: Ernest Rutherford; won: Nobel Prize in Physics@1935
William Henry Bragg|1862|student_of: J. J. Thomson; won: Nobel Prize in Physics@1915
Lawrence Bragg|1890|child_of: William Henry Bragg; student_of: J. J. Thomson; won: Nobel Prize in Physics@1915
Niels Bohr|1885|won: Nobel Prize in Physics@1922
Aage Bohr|1922|child_of: Niels Bohr; won: Nobel Prize in Physics@1975
William Ramsay|1852|won: Nobel Prize in Chemistry@1904
Otto Hahn|1879|student_of: William Ramsay, Ernest Rutherford; won: Nobel Prize in Chemistry@1944
Lise Meitner|1878|
Wilhelm Röntgen|1845|won: Nobel Prize in Physics@1901
Max Planck|1858|won: Nobel Prize in Physics@1918
Max von Laue|1879|student_of: Max Planck; won: Nobel Prize in Physics@1914
Walther Bothe|1891|student_of: Max Planck; won: Nobel Prize in Physics@1954
Albert Einstein|1879|won: Nobel Prize in Physics@1921
Enrico Fermi|1901|won: Nobel Prize in Physics@1938
Emilio Segrè|1905|student_of: Enrico Fermi; won: Nobel Prize in Physics@1959
Owen Chamberlain|1920|student_of: Enrico Fermi; won: Nobel Prize in Physics@1959
Glenn Seaborg|1912|won: Nobel Prize in Chemistry@1951
Edwin McMillan|1907|won: Nobel Prize in Chemistry@1951
Albert Ghiorso|1915|
Ernest Lawrence|1901|won: Nobel Prize in Physics@1939
Sigurd Hofmann|1944|
Victor Ninov|1959|
Yuri Oganessian|1933|student_of: Georgy Flyorov
Georgy Flyorov|1913|
Jan Hendrik Schön|1970|
Alfred Nobel|1833|
Dmitri Mendeleev|1834|
Nicolaus Copernicus|1473|
Humphry Davy|1778|
Andrés Manuel del Río|1764|
Michael Faraday|1791|student_of: Humphry Davy
Jöns Jacob Berzelius|1779|
Carl Gustaf Mosander|1797|student_of: Jöns Jacob Berzelius
Nils Gabriel Sefström|1787|student_of: Jöns Jacob Berzelius
Per Teodor Cleve|1840|student_of: Carl Gustaf Mosander
Robert Bunsen|1811|
Gustav Kirchhoff|1824|
Carl Auer von Welsbach|1858|student_of: Robert Bunsen
Hermann von Helmholtz|1821|
Heinrich Hertz|1857|student_of: Hermann von Helmholtz
Wilhelm Wien|1864|student_of: Hermann von Helmholtz; won: Nobel Prize in Physics@1911
Isaac Newton|1643|
Carl Friedrich Gauss|1777|
Bernhard Riemann|1826|student_of: Carl Friedrich Gauss
Richard Dedekind|1831|student_of: Carl Friedrich Gauss
Lord Kelvin|1824|
Nikola Tesla|1856|
Alessandro Volta|1745|
André-Marie Ampère|1775|
Georg Ohm|1789|
James Watt|1736|
James Prescott Joule|1818|
Blaise Pascal|1623|
Galileo Galilei|1564|
Johannes Kepler|1571|
Christiaan Huygens|1629|
Giovanni Domenico Cassini|1625|
William Herschel|1738|
Caroline Herschel|1750|
John Herschel|1792|child_of: William Herschel
William Lassell|1799|
Asaph Hall|1829|
Giuseppe Piazzi|1746|
Clyde Tombaugh|1906|
Gerard Kuiper|1905|
Carl Sagan|1934|student_of: Gerard Kuiper
Edwin Hubble|1889|
Ralph Fowler|1889|
Paul Dirac|1902|student_of: Ralph Fowler; won: Nobel Prize in Physics@1933
Subrahmanyan Chandrasekhar|1910|student_of: Ralph Fowler; won: Nobel Prize in Physics@1983`,
element: `
Polonium|1898|found_by: Marie Curie, Pierre Curie
Radium|1898|found_by: Marie Curie, Pierre Curie
Francium|1939|found_by: Marguerite Perey
Argon|1894|found_by: Lord Rayleigh, William Ramsay
Neon|1898|found_by: William Ramsay
Krypton|1898|found_by: William Ramsay
Xenon|1898|found_by: William Ramsay
Protactinium|1917|found_by: Lise Meitner, Otto Hahn
Technetium|1937|found_by: Emilio Segrè
Astatine|1940|found_by: Emilio Segrè
Neptunium|1940|found_by: Edwin McMillan
Plutonium|1940|found_by: Glenn Seaborg, Edwin McMillan
Americium|1944|found_by: Glenn Seaborg, Albert Ghiorso
Curium|1944|found_by: Glenn Seaborg, Albert Ghiorso; named_after: Marie Curie, Pierre Curie
Einsteinium|1952|found_by: Albert Ghiorso; named_after: Albert Einstein
Fermium|1952|found_by: Albert Ghiorso; named_after: Enrico Fermi
Mendelevium|1955|found_by: Albert Ghiorso, Glenn Seaborg; named_after: Dmitri Mendeleev
Nobelium||named_after: Alfred Nobel
Lawrencium|1961|found_by: Albert Ghiorso; named_after: Ernest Lawrence
Rutherfordium||named_after: Ernest Rutherford
Seaborgium|1974|found_by: Albert Ghiorso; named_after: Glenn Seaborg
Bohrium|1981|named_after: Niels Bohr
Meitnerium|1982|named_after: Lise Meitner
Darmstadtium|1994|found_by: Sigurd Hofmann, Victor Ninov
Roentgenium|1994|found_by: Sigurd Hofmann, Victor Ninov; named_after: Wilhelm Röntgen
Copernicium|1996|found_by: Sigurd Hofmann, Victor Ninov; named_after: Nicolaus Copernicus
Oganesson|2002|found_by: Yuri Oganessian; named_after: Yuri Oganessian
Sodium|1807|found_by: Humphry Davy
Potassium|1807|found_by: Humphry Davy
Calcium|1808|found_by: Humphry Davy
Barium|1808|found_by: Humphry Davy
Selenium|1817|found_by: Jöns Jacob Berzelius
Cerium|1803|found_by: Jöns Jacob Berzelius
Lanthanum|1839|found_by: Carl Gustaf Mosander
Erbium|1843|found_by: Carl Gustaf Mosander
Terbium|1843|found_by: Carl Gustaf Mosander
Vanadium|1801|found_by: Andrés Manuel del Río, Nils Gabriel Sefström
Holmium|1879|found_by: Per Teodor Cleve
Thulium|1879|found_by: Per Teodor Cleve
Caesium|1860|found_by: Robert Bunsen, Gustav Kirchhoff
Rubidium|1861|found_by: Robert Bunsen, Gustav Kirchhoff
Praseodymium|1885|found_by: Carl Auer von Welsbach
Neodymium|1885|found_by: Carl Auer von Welsbach`,
finding: `
Electron|1897|found_by: J. J. Thomson
Neutron|1932|found_by: James Chadwick
Antiproton|1955|found_by: Emilio Segrè, Owen Chamberlain
X-rays|1895|found_by: Wilhelm Röntgen
Radioactivity|1896|found_by: Henri Becquerel
Nuclear fission|1938|found_by: Otto Hahn, Lise Meitner
Artificial radioactivity|1934|found_by: Irène Joliot-Curie, Frédéric Joliot-Curie
Electromagnetic induction|1831|found_by: Michael Faraday
Benzene|1825|found_by: Michael Faraday
Radio waves|1887|found_by: Heinrich Hertz
General relativity|1915|found_by: Albert Einstein
First claim of element 118|1999|found_by: Victor Ninov?
Molecular transistor results|2001|found_by: Jan Hendrik Schön?`,
world: `
Io|1610|found_by: Galileo Galilei
Europa|1610|found_by: Galileo Galilei
Ganymede|1610|found_by: Galileo Galilei
Callisto|1610|found_by: Galileo Galilei
Titan|1655|found_by: Christiaan Huygens
Iapetus|1671|found_by: Giovanni Domenico Cassini
Rhea|1672|found_by: Giovanni Domenico Cassini
Tethys|1684|found_by: Giovanni Domenico Cassini
Dione|1684|found_by: Giovanni Domenico Cassini
Uranus|1781|found_by: William Herschel
Titania|1787|found_by: William Herschel
Oberon|1787|found_by: William Herschel
Enceladus|1789|found_by: William Herschel
Mimas|1789|found_by: William Herschel
Comet Herschel–Rigollet|1788|found_by: Caroline Herschel; named_after: Caroline Herschel
Triton|1846|found_by: William Lassell
Ariel|1851|found_by: William Lassell
Umbriel|1851|found_by: William Lassell
Phobos|1877|found_by: Asaph Hall
Deimos|1877|found_by: Asaph Hall
Ceres|1801|found_by: Giuseppe Piazzi
Pluto|1930|found_by: Clyde Tombaugh
Miranda|1948|found_by: Gerard Kuiper
Nereid|1949|found_by: Gerard Kuiper`,
asteroid: `
281 Lucretia||named_after: Caroline Herschel
697 Galilea||named_after: Galileo Galilei
1000 Piazzia||named_after: Giuseppe Piazzi
1001 Gaussia||named_after: Carl Friedrich Gauss
1069 Planckia||named_after: Max Planck
1134 Kepler||named_after: Johannes Kepler
1604 Tombaugh||named_after: Clyde Tombaugh
1776 Kuiper||named_after: Gerard Kuiper
1958 Chandra||named_after: Subrahmanyan Chandrasekhar
2000 Herschel||named_after: William Herschel
2001 Einstein||named_after: Albert Einstein
2069 Hubble||named_after: Edwin Hubble
2244 Tesla||named_after: Nikola Tesla
2709 Sagan||named_after: Carl Sagan
2801 Huygens||named_after: Christiaan Huygens
3299 Hall||named_after: Asaph Hall
3948 Bohr||named_after: Niels Bohr
4856 Seaborg||named_after: Glenn Seaborg
6999 Meitner||named_after: Lise Meitner
7000 Curie||named_after: Marie Curie
8000 Isaac Newton||named_after: Isaac Newton
8103 Fermi||named_after: Enrico Fermi
24101 Cassini||named_after: Giovanni Domenico Cassini
37582 Faraday||named_after: Michael Faraday`,
mission: `
Galileo|1989|named_after: Galileo Galilei
Cassini–Huygens|1997|named_after: Giovanni Domenico Cassini, Christiaan Huygens
Einstein Observatory|1978|named_after: Albert Einstein
Hubble Space Telescope|1990|named_after: Edwin Hubble
Chandra X-ray Observatory|1999|named_after: Subrahmanyan Chandrasekhar
Fermi Space Telescope|2008|named_after: Enrico Fermi
Kepler Space Telescope|2009|named_after: Johannes Kepler
Herschel Space Observatory|2009|named_after: William Herschel, Caroline Herschel
Planck|2009|named_after: Max Planck`,
unit: `
curie||named_after: Pierre Curie
becquerel||named_after: Henri Becquerel
newton||named_after: Isaac Newton
gauss||named_after: Carl Friedrich Gauss
hertz||named_after: Heinrich Hertz
kelvin||named_after: Lord Kelvin
tesla||named_after: Nikola Tesla
volt||named_after: Alessandro Volta
ampere||named_after: André-Marie Ampère
ohm||named_after: Georg Ohm
watt||named_after: James Watt
joule||named_after: James Prescott Joule
pascal||named_after: Blaise Pascal
farad||named_after: Michael Faraday`,
prize: `
Nobel Prize in Physics|1901|named_after: Alfred Nobel
Nobel Prize in Chemistry|1901|named_after: Alfred Nobel`
};
const things = ["element", "finding", "world", "asteroid", "mission", "unit", "prize"];
export const WORLD = {
  title: "Knowledge Graph",
  types: { person: ["person", "people", "born"], element: ["element", "elements", "found"], finding: ["discovery", "discoveries", "found"], world: ["moon, planet or comet", "moons, planets and comets", "found"], asteroid: ["asteroid", "asteroids", ""], mission: ["space mission", "space missions", "launched"], unit: ["unit", "units", ""], prize: ["prize", "prizes", "first given"] },
  // the short property list: [says forward, says backward, from types, to types]
  props: {
    student_of: ["studied under", "taught", ["person"], ["person"]],
    child_of: ["is a child of", "is a parent of", ["person"], ["person"]],
    spouse: ["married", "married", ["person"], ["person"]],
    won: ["won", "was won by", ["person"], ["prize"]],
    found_by: ["was found by", "found", ["element", "finding", "world"], ["person"]],
    named_after: ["is named after", "gave their name to", things, ["person"]]
  },
  examples: [
    ["Elements found by a student of another element's finder", { type: "element", all: [["found_by", "student_of", "~found_by:element"]] }],
    ["Children of prize winners who won too", { type: "person", all: [["won"], ["child_of", "won"]] }],
    ["Who has both a unit and an asteroid?", { type: "person", all: [["~named_after:unit"], ["~named_after:asteroid"]] }],
    ["Missions named after someone who found a moon or planet", { type: "mission", all: [["named_after", "~found_by:world"]] }],
    ["People with a withdrawn discovery", { type: "person", all: [["~found_by!"]] }]
  ],
  raw: RAW
};
