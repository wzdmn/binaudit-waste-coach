# BinAudit — Campus Waste Sorting Coach + Contamination Audit

**Arbiter Hacks V1 · Theme Track: Rethinking Waste**

Most campus recycling doesn't fail because students don't care. It fails because
one coffee cup, chip packet or battery lands in the wrong bin, contaminates the
load, and the whole batch can be rejected and landfilled. BinAudit attacks both
halves of that problem:

1. **Teach the right bin in 5 seconds** — a searchable database of **72 common
   campus items** across 5 streams (recycle / compost / landfill /
   hazardous & e-waste / donate & reuse), each with a plain-English *why*, a
   scored "where does this go?" quiz, and a 4-question decision helper for
   items not in the list.
2. **Prove whether it worked** — a bin-audit logger. Stand at a real bin, log
   what you find, and BinAudit computes **contamination %** (by count and
   weight, per bin and overall), **diversion rate**, **potential diversion**,
   **capture rate**, and a transparent **CO₂e estimate**, with charts and CSV
   export for a facilities/sustainability office.
3. **Fix the bin itself** — a printable signage generator: pick the streams at
   a station, add the location, print a clean colour-coded sign listing the
   top items per stream.

## Run it

No build, no dependencies, no accounts, **works fully offline** (no external
assets at all):

```bash
# just open the file, or serve it:
python3 -m http.server 8000
# then visit http://localhost:8000
```

Audit data and quiz best-streak persist in `localStorage` on the user's own
browser. Nothing is sent anywhere.

## Test it

```bash
node test.js   # 49 assertions: search, quiz scoring, decision tree,
               # contamination/diversion/CO2 math (hand-checked fixture), CSV
```

All logic lives in `core.js` (shared by the browser app and the Node tests);
`app.js` is only DOM rendering, `style.css` only presentation.

## How impact is measured (honestly)

- **Contamination %** = items found in a bin whose correct stream ≠ that bin's
  stream ÷ all items in the bin (reported by count and by estimated weight).
  This is the number haulers use to accept or reject loads.
- **Diversion rate** = weight correctly placed in non-landfill streams ÷ total
  audited weight. **Potential diversion** = weight that *belongs* in
  non-landfill streams ÷ total. **Capture rate** = diverted ÷ divertible —
  i.e. how much of the achievable win a campus is actually getting.
- **CO₂e estimate** = correctly diverted kg × a per-material factor (kg CO₂e
  avoided per kg vs landfill): metal 8.0, paper/cardboard 3.0, plastic 1.5,
  glass 0.3, food/compost 0.6, reuse 2.0. These are **rounded,
  order-of-magnitude educational factors adapted from the ranges in the US EPA
  WARM model** (recycling/composting vs landfilling) — they are **not** a
  life-cycle assessment, item weights are typical averages, and hazardous
  diversion is credited 0 (its benefit is avoided toxicity/fire risk, not
  counted here). The factors are stated in the app UI next to every number so
  nobody mistakes an estimate for a measurement.
- **Before/after protocol:** audit the same bins for one week → install
  BinAudit signage + run the 60-second quiz at orientation → re-audit the same
  bins. Success = contamination % down, capture rate up, exported CSVs as the
  evidence. That is a claim a campus can verify in two weeks for the cost of
  printing signs.

## Caveats

Sorting rules vary by campus and hauler (cartons, #5 tubs, PLA compostables,
bones in compost…). Item explanations flag the cases to check locally rather
than pretending one rule fits everywhere. When in doubt, the app teaches
"landfill beats contaminating recycling" — wish-cycling causes rejected loads.

## AI disclosure

Built with AI assistance (Muse) for code, item explanations and documentation,
under human direction for the problem choice, scope and submission. Emission
factors and sorting guidance were written to be conservative and checkable
against EPA WARM / local hauler rules; no measured campus data is claimed —
the built-in sample audit is labelled sample data.

## Files

| File | Purpose |
|---|---|
| `index.html` | Single-page app structure |
| `style.css` | Styling + print stylesheet for signage |
| `core.js` | Item database, search, quiz, decision tree, audit math, CSV |
| `app.js` | DOM rendering, charts (vanilla canvas), localStorage |
| `test.js` | Node test harness (`node test.js`) |
| `SUBMIT.md` | Copy-paste Devpost submission fields + video script |

MIT licensed.
