"""Career scheme for ruzx.github.io/cv — built with cdxml_kit (ACS 1996, double column 519 pt).
Run:  python build_career.py   ->  career_scheme.cdxml + career_scheme.png
Edit the CONTENT block to change text; structures are SMILES or small hand-built fragments."""
import math
from cdxml_kit import *

CAP = 7.5     # caption size (pt)
COND = 6.5     # arrow conditions size (pt)


# ------------------------------------------------------------------ helpers
def prune(m, drop):
    """Remove atoms (indices) from a Mol and re-index bonds."""
    drop = set(drop); keep = [i for i in range(len(m.atoms)) if i not in drop]
    new = {o: n for n, o in enumerate(keep)}
    m.atoms = [m.atoms[i] for i in keep]
    m.bonds = [Bond(new[b.a], new[b.b], b.order, b.stereo, b.color, b.dashed) for b in m.bonds if b.a in new and b.b in new]
    return m


def abbreviate_tbu(m, label="*t*-Bu"):
    """Replace every C(CH3)3 by a t-Bu label (keeps the drawing compact)."""
    drop = []
    for i, a in enumerate(m.atoms):
        if a.el != "C": continue
        me = [j for j in m.neighbours(i) if m.atoms[j].el == "C" and len(m.neighbours(j)) == 1]
        if len(me) == 3:
            a.label = label; drop += me
    return prune(m, drop)


def bond_between(m, i, j):
    return next(b for b in m.bonds if {b.a, b.b} == {i, j})


def host_guest():
    """Calixarene in the cone conformation drawn as a 'vase' with a guest in the cavity."""
    def ellipse(cx, cy, rx, ry, a0=0, a1=360, n=28, **kw):
        pts = [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / n)),
                cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
        return [Line(pts[k], pts[k + 1], **kw) for k in range(n)]
    objs = []
    top_back = ellipse(0, -20, 27, 7, 180, 360)            # rear half of the upper rim
    top_front = ellipse(0, -20, 27, 7, 0, 180)
    bot = ellipse(0, 18, 12, 3.4, 0, 180)
    sides = [Line((-27, -20), (-12, 18)), Line((27, -20), (12, 18))]
    walls = [Line((x, -20 + 7 * math.sqrt(1 - (x / 27) ** 2)), (x * 12 / 27, 18 + 3.4 * math.sqrt(1 - (x / 27) ** 2)))
             for x in (-13, 13)]
    guest = Circle(0, -17, 7, fill="rose", outline="red")
    gtxt = Text("{c:red}**G**{/c}", 0, -14, size=8, align="center")
    for o in top_back + [guest, gtxt]: o.z = 5                 # guest sits inside, behind the front rim
    for o in top_front + bot + sides + walls: o.z = 12
    # upper-rim t-Bu and lower-rim OH stubs
    stubs = []
    for x in (-20, 20):
        y = -20 - 7 * math.sqrt(1 - (x / 27) ** 2)
        stubs.append(Line((x, y), (x * 1.25, y - 9)))
        stubs.append(Text("*t*-Bu", x * 1.25, y - 12, size=6.5, align="center"))
    for x in (-7, 0, 7):
        stubs.append(Line((x, 21), (x * 1.3, 29)))
    stubs.append(Text("OH  OH  OH", 0, 36, size=6, align="center"))
    stubs.append(Text("S", -24, 0, size=7, align="center")); stubs.append(Text("S", 24, 0, size=7, align="center"))
    objs = top_back + top_front + bot + sides + walls + [guest, gtxt] + stubs
    return Group(*objs)


def mannose():
    # alpha-D-mannopyranose
    return Mol.from_smiles("OC[C@H]1O[C@H](O)[C@@H](O)[C@@H](O)[C@@H]1O")


def cd3_arene():
    """Drug example: CD3 analogue of celecoxib (illustrative Ar–CD3 from an aryl bromide)."""
    m = Mol.from_smiles("Cc1ccc(cc1)-c1cc(nn1-c1ccc(cc1)S(N)(=O)=O)C(F)(F)F", flip=True)
    m.atoms[0].label = "CD_3"; m.atoms[0].color = "red"
    for b in m.bonds:
        if 0 in (b.a, b.b): b.color = "red"
    # compact CF3 and SO2NH2
    for i, a in enumerate(m.atoms):
        if a.el == "S":
            nb = m.neighbours(i); drop = [j for j in nb if m.atoms[j].el in "NO"]
            a.label = "SO_2NH_2"; prune(m, drop); break
    for i, a in enumerate(m.atoms):
        if a.el == "C" and sum(1 for j in m.neighbours(i) if m.atoms[j].el == "F") == 3:
            a.label = "CF_3"; prune(m, [j for j in m.neighbours(i) if m.atoms[j].el == "F"]); break
    return m


def ferrocene():
    """Ferrocene mediator tethered to an electrode surface (sensor)."""
    top, bot = ring(5, 0, -17), ring(5, 0, 17, start=-90)
    fe = Text("Fe", 0, 3.5, size=10, align="center")
    el = Box(-32, -30, -27, 30, fill="lightgrey", round=False); el.collide = False
    eltxt = Text("electrode", -50, 0, size=6, align="right")
    b = bot.bbox()
    link = [Line((-27, 17), (-19, 12)), Line((-19, 12), (b[0] - 0.5, 17))]
    objs = [el, top, bot, fe, Circle(top.cx, top.cy + 1, 5.2), Circle(bot.cx, bot.cy - 1, 5.2),
            Line((0, top.bbox()[3] + 1), (0, -6)), Line((0, 5), (0, bot.bbox()[1] - 1))] + link
    return Group(*objs)


def dg_arene(right_label, right_col):
    m = ring(6, double=(1, 3, 5))
    m.attach(1, angle=150, label="DG")
    x = m.attach(0, angle=90, label=right_label); m.atoms[x].color = right_col
    m.bonds[-1].color = right_col
    return m


def ch_product():
    """Directed C–H functionalisation: DG–Ar–H  ->  DG–Ar–Nu (Co, e–, rt)."""
    a, b = dg_arene("H", "red"), dg_arene("Nu", "red")
    g = reaction([a], [b], above="[Co], {c:blue}e^–{/c}", below="rt", gap=4, arrow_len=34, d_size=6.5)
    for o in g.objs:
        if isinstance(o, Text): o.size = 6.5
    return g


def metallacycle():
    """Organosulfur mediator oxidised at the anode: R2S -> R2S(•+) -> back via the substrate."""
    s1 = Text("R_2S", 0, 0, size=9, align="center")
    s2 = Text("{c:blue}R_2S^{•+}{/c}", 0, 0, size=9, align="center")
    cyc = cycle([s1, s2], 0, 0, 20, steps=["{c:blue}–e^–{/c}", "Ar–H"], start=-90)
    for o in cyc.objs:
        if isinstance(o, Text) and o not in (s1, s2): o.size = 6.5
    for o in cyc.objs:
        if isinstance(o, Arrow) and o is cyc.objs[2]: o.color = "blue"
    return cyc


def target():
    q = Text("**?**", 0, 8, size=22, align="center", color="grey")
    b = Box(-24, -20, 24, 20, outline="grey", dashed=True)
    return Group(b, q)


# ------------------------------------------------------------------ content
STEPS = [
    (host_guest,  "**1**\nHost–guest chemistry\n*Ph.D. 2015*"),
    (mannose,     "**2**\nGlycochemistry &\nsoft materials · *2016–18*"),
    (cd3_arene,   "**3**\nCD_3 labelling of drugs\n*e.g.* [D_3]celecoxib · *2018–21*"),
    (ferrocene,   "**4**\nFerrocene-based\nsensor systems · *2021–23*"),
    (ch_product,  "**5**\nDirected C–H\nfunctionalisation · *2023–26*"),
    (metallacycle, "**6**\nSulfur-mediated\nelectrosynthesis · *2026–*"),
    (target,      "**7** (target)\nSustainable\nelectrosynthesis"),
]
ARROWS = [  # (above, below) for arrow k: step k -> k+1
    ("Visby, Gadolin\nfellowships", "(a) KTH, Åbo"),
    ("Ni cat., {c:blue}e^–{/c}\nCD_3 reagents", "(b) KAUST"),
    ("Ru/Os, Fc\nCV", "(c) KTH"),
    ("earth-abundant\nmetals, {c:blue}e^–{/c}", "(d) Uppsala,\nSciLifeLab"),
    ("organosulfur cat.,\nelectroanalysis", "(e) KTH"),
    ("teaching,\nstudents", "(f) your\ndepartment?"),
]
ROWS = [[0, 1, 2, 3], [4, 5, 6]]   # step indices per row; arrow 3 (4→5) starts row 2


# ------------------------------------------------------------------ layout
d = Doc(style="ACS1996")


def arrow_unit(above, below, x, dashed=False):
    ta = Text(above, 0, 0, size=COND, align="center")
    tb = Text(below, 0, 0, size=COND, align="center")
    L = max(40, ta.w + 10, tb.w + 10)
    a = Arrow((x, 0), (x + L, 0), dashed=dashed)
    ta.move_to(x + L / 2, 0); ta.translate(0, -3 - ta.bbox()[3])
    tb.move_to(x + L / 2, 0); tb.translate(0, 4 - tb.bbox()[1])
    return Group(a, ta, tb), L


row_groups = []
for r, idx in enumerate(ROWS):
    objs, x, structs, caps = [], 0.0, [], []
    for n, k in enumerate(idx):
        if n == 0 and k > 0:                      # row continues: leading arrow
            g, L = arrow_unit(*ARROWS[k - 1], x, dashed=STEPS[k][0] is target); objs.append(g); x += L + 6
        s = STEPS[k][0]()
        s.translate(x - s.bbox()[0], -s.cy); objs.append(s); structs.append(s); x = s.bbox()[2] + 6
        caps.append(STEPS[k][1])
        if n < len(idx) - 1:
            g, L = arrow_unit(*ARROWS[k], x, dashed=STEPS[k + 1][0] is target); objs.append(g); x += L + 6
    ytop = max(s.bbox()[3] for s in structs) + 7
    for s, c in zip(structs, caps):
        t = Text(c, s.cx, 0, size=CAP, align="center"); t.translate(0, ytop - t.bbox()[1]); objs.append(t)
    row_groups.append(Group(*objs))

body = column(row_groups, gap=18)
# left-align rows to a common margin, then centre the whole thing
for g in row_groups: g.translate(-g.bbox()[0], 0)
cap = Text("**Scheme 1.** Stepwise route towards sustainable electrosynthesis. Conditions: see arrows; "
           "full experimental details in the CV.", 0, 0, size=CAP)
cap.place_below(body, 14, align="left")
d.add(body); d.add(cap)

d.save("career_scheme.cdxml"); d.preview("career_scheme.png", zoom=3)
for p in d.check(): print(p)
