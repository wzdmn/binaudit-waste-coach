# BinAudit — Devpost submission pack (Arbiter Hacks V1, Rethinking Waste)

Deadline: Dec 21, 2026 00:00 EST = Dec 21, 13:00 CST. Required: public repo +
2–3 min YouTube/Vimeo demo video + description + paragraph on the waste
problem & how impact is measured. Missing repo/video = ineligible.

---

## Project name
BinAudit — Campus Waste Sorting Coach + Contamination Audit

## Tagline (elevator pitch)
Teach the right bin in 5 seconds, then prove it worked: BinAudit is a sorting
coach for 72 campus items plus a bin-audit tool that measures contamination,
diversion and CO₂e — and prints the signage that fixes the bin.

## Track
Theme Track — Rethinking Waste

## Repository
https://github.com/wzdmn/binaudit-waste-coach

## Demo video
[PASTE YOUTUBE/VIMEO URL HERE — record from the script below, 2–3 min]

## Built with
JavaScript (vanilla, zero dependencies), HTML, CSS, localStorage, Canvas.
Runs fully offline; logic unit-tested with Node (`node test.js`, 49 assertions).

## Description / About the project (paste into Devpost)

### Inspiration
Campus recycling usually doesn't fail because students don't care. It fails
because one coffee cup, chip packet or battery lands in the wrong bin,
contaminates the load, and the whole batch can be rejected and landfilled.
Meanwhile nobody measures it: bins are emptied, not audited, so a campus can't
tell whether its signage, orientation training or new compost stream changed
anything. We built the missing loop: teach → measure → fix the bin → re-measure.

### What it does
- **Where does this go?** Search 72 common campus items across 5 streams
  (recycle, compost, landfill, hazardous/e-waste, donate/reuse), each with a
  plain-English *why* — e.g. why a paper coffee cup is landfill (plastic
  lining), why a greasy pizza box is compost not recycling, why a disposable
  vape is hazardous (lithium battery).
- **Quiz mode:** "Where does this go?" with score, streaks and an explanation
  after every answer — the 60-second training a new student actually finishes.
- **Decision helper:** a 4-question decision tree for items not in the list
  (hazardous? reusable? food-soiled? clean recyclable? → otherwise landfill,
  because wish-cycling causes rejected loads).
- **Bin audit logger:** log what you find in real bins; BinAudit computes
  contamination % (by count and weight, per bin), diversion rate, potential
  diversion, capture rate and a CO₂e estimate with stated factors, draws
  charts, persists locally, and exports a CSV a sustainability office can use.
- **Printable signage generator:** choose the streams at a station, add the
  location, print a clean colour-coded sign with the top items per stream.

### How we built it
Vanilla HTML/CSS/JavaScript, zero dependencies and zero external assets, so it
works offline on any campus device and costs nothing to deploy. All logic
(search, quiz scoring, decision tree, audit mathematics, CSV generation) lives
in a shared `core.js` module unit-tested by a Node harness (49 assertions,
including a hand-checked contamination/diversion/CO₂ fixture). Charts are
hand-drawn on canvas; data persists in localStorage and never leaves the
browser.

### Challenges
Sorting rules genuinely vary by campus and hauler (cartons, #5 tubs, PLA
compostables, bones in compost), so instead of pretending one rule fits
everywhere, each item explains the reasoning and flags what to check locally.
We also refused to fake precision on climate impact: CO₂e uses rounded,
order-of-magnitude factors adapted from US EPA WARM ranges, printed next to
every number, with hazardous diversion credited zero.

### Accomplishments
A complete teach→measure→fix loop in one offline page: 72 explained items,
quiz + decision tree, a real audit instrument with exportable evidence, and
signage generation — tested end to end.

### What's next
Pilot protocol with one campus building (audit → signage + quiz → re-audit),
photo-assisted item recognition, per-campus rule profiles, and a facilities
dashboard aggregating CSV audits across buildings and terms.

## REQUIRED paragraph — the waste problem & how impact is measured (paste as-is)

The waste problem BinAudit addresses is contamination: on campuses, recyclable
and compostable material is routinely lost not because bins are missing, but
because the wrong items land in them — a plastic-lined coffee cup or chip
packet in recycling, food scraps in landfill making methane, batteries and
vapes creating fire and toxicity risks — and contaminated loads can be
rejected wholesale and landfilled, wasting both the material and everyone's
effort. Because bins are emptied rather than audited, campuses rarely know
their contamination rate or whether an intervention changed it. BinAudit
measures impact directly at the bin: an auditor logs items found per bin, and
the app computes contamination % (wrong-stream items ÷ all items, by count and
by estimated weight, per bin and overall — the metric haulers use to accept or
reject loads), diversion rate (weight correctly kept out of landfill ÷ total
weight), potential diversion and capture rate (how much of the achievable
diversion is actually captured), plus a CO₂e estimate using transparent,
rounded per-material factors adapted from US EPA WARM ranges and labelled as
an estimate, not an LCA. Impact is therefore verified by a simple before/after
protocol — audit the same bins for a week, install BinAudit's generated
signage and run its 60-second sorting quiz, then re-audit and compare
contamination and capture rates from the exported CSVs — so success is a
measured drop in contamination, not a self-reported claim.

## AI disclosure (if the form asks)
Built with AI assistance (Muse) for code and documentation under human
direction; no measured campus data is claimed, and the in-app sample audit is
labelled as sample data.

---

## 2–3 minute demo video script (screen-record the app, narrate)

**0:00–0:20 — Problem.** "This recycling bin looks fine — until one coffee cup
contaminates the load and the whole batch goes to landfill. Campuses don't have
a caring problem; they have a sorting and measurement problem. This is
BinAudit." *(Show hero.)*

**0:20–0:55 — Coach.** Search "coffee cup" → landfill, and why (plastic
lining). Search "pizza box" → compost. Search "vape" → hazardous. "72 campus
items, 5 streams, every answer explains why — and flags where local rules
differ." Then decision helper: answer the 4 questions for an unknown item.

**0:55–1:20 — Quiz.** Start quiz, answer 3 items (get one wrong on purpose —
show the explanation). "Sixty seconds at orientation, score and streaks,
nobody reads a PDF sorting guide."

**1:20–2:10 — Audit (the differentiator).** Click "Load sample audit." Point
at contamination %, diversion vs potential diversion, capture rate, CO₂e
avoided vs lost, worst-bin chart (red rows = wrong-stream items). Export CSV.
"This is the before/after evidence a sustainability office needs — audit,
intervene, re-audit, compare the CSVs. Factors are printed on screen; it's an
estimate, honestly labelled."

**2:10–2:40 — Signage + close.** Generate a sign for "Cafeteria A", show print
preview. "Then fix the bin itself. BinAudit: teach the right bin in five
seconds, prove it worked, print the sign. Zero dependencies, works offline,
free for any campus to adopt." *(End on repo URL.)*

Recording tips: 1080p, browser zoom ~110%, hide bookmarks bar, speak over a
quiet room; upload unlisted/public to YouTube and paste the link above.
