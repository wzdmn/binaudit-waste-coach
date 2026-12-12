/* BinAudit core logic — shared by browser app and Node tests. No dependencies. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BinAuditCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STREAMS = {
    recycle:   { id:'recycle',   label:'Recycle',   color:'#2563eb', icon:'♻', blurb:'Clean, dry bottles, cans, paper & cardboard' },
    compost:   { id:'compost',   label:'Compost',   color:'#16a34a', icon:'🍎', blurb:'Food scraps & food-soiled paper' },
    landfill:  { id:'landfill',  label:'Landfill',  color:'#475569', icon:'🗑', blurb:'What cannot be recycled, composted or reused' },
    hazardous: { id:'hazardous', label:'Hazardous / E-waste', color:'#dc2626', icon:'⚠', blurb:'Batteries, chemicals, electronics — special drop-off' },
    donate:    { id:'donate',    label:'Donate / Reuse', color:'#9333ea', icon:'♥', blurb:'Still usable? Someone else can use it' }
  };

  /* CO2e factors: kg CO2e AVOIDED per kg correctly diverted vs landfill.
     Rounded, order-of-magnitude educational factors adapted from US EPA WARM
     model ranges (recycling/composting vs landfilling). NOT a life-cycle
     assessment. See README for sources and caveats. Hazardous = 0 counted
     (benefit is avoided toxicity, not credited here). */
  var CO2_FACTORS = { metal:8.0, paper:3.0, plastic:1.5, glass:0.3, food:0.6, reuse:2.0, other:0.0 };
  var CO2_NOTE = 'Estimate only: kg CO2e avoided per kg correctly diverted vs landfill — metal 8.0, paper/cardboard 3.0, plastic 1.5, glass 0.3, food/compost 0.6, reuse 2.0 (rounded factors adapted from US EPA WARM ranges; not an LCA).';

  // [name, stream, material, avg kg, aliases, why]
  var RAW = [
    ['Plastic water bottle','recycle','plastic',0.025,'pet bottle soda bottle','Empty, cap back on. PET is widely recycled when clean and dry.'],
    ['Aluminium drink can','recycle','metal',0.015,'aluminum can soda can coke can','Aluminium recycling saves ~95% of the energy of making it from ore.'],
    ['Glass bottle / jar','recycle','glass',0.20,'wine bottle jam jar','Rinse it. Glass recycles endlessly, but broken glass goes to landfill for safety.'],
    ['Steel food can','recycle','metal',0.05,'soup can tin can tuna can','Rinse lightly. Steel is magnetically sorted and highly recyclable.'],
    ['Cardboard box (flattened)','recycle','paper',0.30,'shipping box amazon box carton','Flatten it, remove tape/plastic. Wet or greasy cardboard cannot be recycled.'],
    ['Printer / notebook paper','recycle','paper',0.005,'a4 sheet photocopy paper','Clean dry paper only. Shredded paper usually needs a bag — check local rules.'],
    ['Newspaper & magazines','recycle','paper',0.10,'magazine flyer leaflet','Glossy magazines are usually accepted with mixed paper.'],
    ['Cereal / snack cardboard box','recycle','paper',0.05,'cereal box pasta box','Remove the plastic liner bag (landfill), recycle the box.'],
    ['Milk / juice carton','recycle','paper',0.03,'tetra pak carton juice box','Many campuses accept cartons with recycling — rinse and flatten. Check signage.'],
    ['Yoghurt cup / tub #5','recycle','plastic',0.01,'yogurt cup margarine tub','Rinse. Accepted where #5 polypropylene is collected; if unsure, landfill beats contaminating.'],
    ['Clean aluminium foil','recycle','metal',0.01,'tin foil foil tray','Scrunch into a ball. Greasy foil is landfill (or compost food residue first).'],
    ['Metal bottle cap','recycle','metal',0.002,'crown cap beer cap','Small metal is recycled if your facility accepts caps; otherwise put inside a steel can.'],
    ['Egg carton (cardboard)','recycle','paper',0.04,'egg box','Clean cardboard egg cartons recycle; soiled ones can be composted.'],
    ['Paper coffee sleeve','recycle','paper',0.01,'cup sleeve','Plain cardboard sleeve — recycle it, unlike the cup itself.'],
    ['Plastic takeout tub #5 (clean)','recycle','plastic',0.03,'takeaway container deli tub','Rinsed #5 tubs are accepted on many campuses. Greasy black plastic usually is not.'],
    ['Shampoo / detergent bottle (empty)','recycle','plastic',0.04,'soap bottle hdpe bottle','Empty and rinse. Pumps/spray triggers are mixed plastic — landfill those parts.'],

    ['Banana peel','compost','food',0.04,'fruit peel orange peel','Food scraps in landfill rot without oxygen and make methane; composting avoids that.'],
    ['Apple core & fruit scraps','compost','food',0.05,'apple core pear core','All fruit and vegetable scraps compost.'],
    ['Coffee grounds & paper filter','compost','food',0.05,'coffee grounds filter','Grounds and unbleached filters are compost gold.'],
    ['Tea bag (paper, staple removed)','compost','food',0.005,'tea leaves','Paper tea bags compost; plastic-mesh “silky” bags are landfill.'],
    ['Pizza box (greasy)','compost','paper',0.15,'pizza box greasy','Grease ruins paper recycling, but food-soiled cardboard composts where accepted.'],
    ['Used paper napkin / towel','compost','paper',0.005,'napkin tissue paper towel','Food-soiled paper towels compost; chemical-soaked ones do not.'],
    ['Eggshells','compost','food',0.01,'egg shell','Crush them; they add calcium to compost.'],
    ['Cooked food scraps & plate scrapings','compost','food',0.15,'leftovers food waste rice pasta','Scrape plates into compost, not landfill — food is the biggest campus diversion win.'],
    ['Meat bones (where accepted)','compost','food',0.08,'chicken bone bones','Industrial campus composting usually accepts bones; home compost usually does not.'],
    ['Wooden chopsticks / stirrer','compost','food',0.01,'chopsticks wooden fork','Untreated wood composts. Plastic-coated chopsticks are landfill.'],
    ['Compostable PLA cup/utensil (certified)','compost','food',0.01,'pla compostable fork bpi','Only if certified compostable AND your campus compost accepts PLA — otherwise landfill.'],
    ['Paper plate (food-soiled, uncoated)','compost','paper',0.02,'paper plate','Uncoated soiled paper plates compost; plastic-coated ones are landfill.'],

    ['Paper coffee cup','landfill','other',0.015,'coffee cup takeaway cup','The plastic lining that stops leaks also stops recycling and composting at most facilities.'],
    ['Plastic straw','landfill','other',0.001,'straw','Too small and light to sort — it falls through recycling machinery.'],
    ['Plastic cutlery','landfill','other',0.005,'plastic fork knife spoon spork','Small mixed plastic; not recycled curbside. Choose reusable or certified compostable.'],
    ['Chip / crisp packet','landfill','other',0.005,'chip bag crisp packet snack wrapper','Metallised film is a plastic-metal laminate — not recyclable in normal bins.'],
    ['Candy / chocolate wrapper','landfill','other',0.002,'sweet wrapper chocolate wrapper','Same metallised film problem as chip packets.'],
    ['Styrofoam / EPS container','landfill','other',0.01,'polystyrene foam container','Expanded polystyrene is rarely recycled and breaks into microplastic beads.'],
    ['Plastic bag / film wrap','landfill','other',0.005,'carrier bag cling film plastic wrap','Film tangles sorting machinery (“tanglers”). Some stores take film back separately.'],
    ['Bubble wrap & packing peanuts','landfill','other',0.01,'bubble wrap packing foam','Reuse it first; otherwise landfill. Never in the recycling bin.'],
    ['Thermal receipt','landfill','other',0.002,'receipt till receipt','Thermal paper is coated (often with BPA) — keep it out of paper recycling.'],
    ['Wet wipes & tissues (used)','landfill','other',0.01,'wet wipe tissue','Wipes contain plastic fibres and do not break down; never flush or compost them.'],
    ['Disposable face mask','landfill','other',0.005,'mask face covering','Mixed plastic layers; landfill (cut ear loops to protect wildlife).'],
    ['Cigarette butt','landfill','other',0.001,'cigarette filter','Filters are plastic and leach toxins — landfill, never the ground or compost.'],
    ['Broken ceramic mug / plate','landfill','other',0.25,'broken mug china ceramic','Ceramics melt at a different temperature than glass and ruin glass recycling.'],
    ['Broken mirror / window glass','landfill','other',0.50,'mirror window pane','Wrap it for safety. Flat glass is not container glass and is not recycled with bottles.'],
    ['Greasy aluminium foil','landfill','other',0.01,'greasy foil','Food grease contaminates metal recycling; if you cannot clean it, landfill it.'],
    ['Toothpaste tube','landfill','other',0.01,'toothpaste','Multi-layer laminate tube — not recyclable in campus bins.'],
    ['Toothbrush','landfill','other',0.02,'toothbrush','Mixed plastic + nylon bristles. Some brands run mail-back schemes.'],
    ['Deodorant stick (empty)','landfill','other',0.03,'deodorant antiperspirant','Mixed plastics with a dial mechanism; usually landfill. Aerosol cans are different — see hazardous.'],
    ['Sticky notes','landfill','other',0.002,'post-it sticky note','Adhesive contaminates paper recycling at many facilities; use scrap paper instead.'],
    ['Gift wrap (foil/glitter)','landfill','other',0.02,'wrapping paper glitter','Foil and glitter wrap cannot be recycled. Plain paper wrap can.'],
    ['Rubber band / hair tie','landfill','other',0.002,'rubber band elastic','Too small to sort; reuse until it snaps, then landfill.'],
    ['Disposable vape','hazardous','other',0.03,'vape e-cigarette','Contains a lithium battery and nicotine residue — e-waste/hazardous drop-off, never landfill.'],

    ['AA / AAA batteries','hazardous','other',0.02,'battery batteries alkaline','Batteries in landfill leak metals and can start fires in trucks. Use battery drop-off tubes.'],
    ['Lithium-ion battery / power bank','hazardous','other',0.15,'lithium battery powerbank','Damaged lithium batteries are a leading cause of waste-truck fires. Tape terminals, drop off.'],
    ['Old phone / tablet','hazardous','other',0.17,'smartphone mobile phone ipad','E-waste: contains valuable metals and hazardous parts. Wipe data, use e-waste collection.'],
    ['Charging cable / earbuds (broken)','hazardous','other',0.03,'cable earphones headphones charger','Cables tangle recycling machinery and contain copper — e-waste drop-off.'],
    ['Laptop / computer','hazardous','other',2.0,'laptop notebook computer','E-waste. Many campuses refurbish working laptops for donation — ask IT first.'],
    ['CFL / fluorescent tube','hazardous','other',0.10,'fluorescent light bulb cfl tube','Contains mercury vapour. Never break it in a normal bin; hazardous drop-off.'],
    ['LED bulb (dead)','hazardous','other',0.05,'led light bulb','No mercury, but electronics inside — e-waste, not glass recycling.'],
    ['Aerosol spray can (not empty)','hazardous','other',0.10,'spray can aerosol deodorant spray','Pressurised and flammable. Fully empty cans may recycle locally; part-full = hazardous.'],
    ['Paint / solvent / cleaning chemicals','hazardous','other',0.50,'paint thinner bleach chemicals','Never pour down drains or bin them. Campus hazardous-waste collection only.'],
    ['Expired medicine','hazardous','other',0.05,'pills medication drugs','Pharmacy take-back. Flushing or binning medicines pollutes water.'],
    ['Toner / ink cartridge','hazardous','other',0.30,'ink cartridge toner printer cartridge','Return via printer-brand or campus cartridge scheme — do not landfill.'],
    ['Lab gloves / sharps','hazardous','other',0.02,'gloves sharps needle syringe','Biohazard/chemical waste stream only — follow your lab safety rules, never general bins.'],
    ['Cooking oil / grease (bottled)','hazardous','other',0.50,'cooking oil grease fat','Never down the sink (fatbergs). Sealed container to oil recycling where available.'],
    ['Christmas / fairy lights','hazardous','other',0.20,'fairy lights string lights','Wired electronics — e-waste. In recycling they are dangerous “tanglers”.'],

    ['Usable clothing / shoes','donate','reuse',0.40,'clothes shirt shoes trainers','Clean wearable clothes are reused; textiles in landfill waste all their embodied energy.'],
    ['Textbooks & course books','donate','reuse',0.80,'textbook book novel','Sell, swap or donate — next year’s student needs exactly this book.'],
    ['Backpack / bag (usable)','donate','reuse',0.60,'backpack rucksack bag','Repair a strap or donate; a usable bag beats a recycled one.'],
    ['Chair / small furniture','donate','reuse',5.0,'chair desk furniture shelf','Campus reuse swaps move furniture between dorms every term — list it before binning.'],
    ['Reusable bottle / mug (spare)','donate','reuse',0.20,'water bottle mug flask','A spare reusable only saves plastic if someone uses it. Donate it.'],
    ['Working bike / parts','donate','reuse',12.0,'bicycle bike tyre tire','Campus bike co-ops rebuild donated bikes; tyres/tubes have separate schemes.'],
    ['Unopened non-perishable food','donate','reuse',0.40,'canned food unopened food','Campus food pantry / community fridge — check dates first.'],
    ['Stationery (pens, notebooks, folders)','donate','reuse',0.10,'pens notebook folder stationery','End-of-term stationery swaps are easy wins; half-used notebooks still have blank pages.']
  ];

  var ITEMS = RAW.map(function (r, i) {
    return { id: i, name: r[0], stream: r[1], material: r[2], weightKg: r[3], aliases: r[4], why: r[5] };
  });

  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }

  function searchItems(query, stream) {
    var q = norm(query);
    var terms = q ? q.split(' ') : [];
    return ITEMS.filter(function (it) {
      if (stream && stream !== 'all' && it.stream !== stream) return false;
      if (!terms.length) return true;
      var hay = norm(it.name + ' ' + it.aliases + ' ' + it.stream + ' ' + STREAMS[it.stream].label);
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    });
  }

  function itemById(id) { return ITEMS[Number(id)] || null; }

  /* Quiz: pure scoring so it can be unit-tested. */
  function scoreAnswer(item, chosenStream) {
    var correct = !!item && item.stream === chosenStream;
    return { correct: correct, points: correct ? 10 : 0, correctStream: item ? item.stream : null };
  }
  function quizGrade(score, answered) {
    if (!answered) return 'No answers yet';
    var pct = Math.round(100 * score / (answered * 10));
    if (pct >= 90) return 'Sorting star (' + pct + '%)';
    if (pct >= 70) return 'Solid sorter (' + pct + '%)';
    if (pct >= 50) return 'Getting there (' + pct + '%)';
    return 'Keep practising (' + pct + '%)';
  }

  /* Decision tree: answers = {hazardous, reusable, foodSoiled, cleanRecyclable} booleans/null */
  function decide(a) {
    a = a || {};
    if (a.hazardous) return { stream:'hazardous', reason:'Batteries, chemicals, electronics and sharps need special drop-off — never a normal bin.' };
    if (a.reusable) return { stream:'donate', reason:'If someone else can still use it, reuse beats recycling every time.' };
    if (a.foodSoiled) return { stream:'compost', reason:'Food scraps and food-soiled paper belong in compost (if your campus accepts them).' };
    if (a.cleanRecyclable) return { stream:'recycle', reason:'Clean, dry bottle/can/paper/cardboard — empty it and recycle it.' };
    return { stream:'landfill', reason:'When in doubt, landfill beats contaminating a whole recycling load. (“Wish-cycling” causes rejected batches.)' };
  }

  /* Audit entries: {bin:'Cafeteria A', binStream, itemId, itemName, correctStream, qty, weightKg(per item), material, ts} */
  function makeEntry(bin, binStream, item, qty, ts) {
    qty = Math.max(1, Math.floor(Number(qty) || 1));
    return {
      bin: String(bin || 'Unnamed bin').slice(0, 60), binStream: binStream,
      itemId: item.id, itemName: item.name, correctStream: item.stream,
      material: item.material, qty: qty, weightKg: item.weightKg,
      ts: ts || new Date().toISOString()
    };
  }

  function auditStats(entries) {
    entries = entries || [];
    var totalItems = 0, totalKg = 0, correctItems = 0, correctKg = 0;
    var divertedKg = 0, divertibleKg = 0, co2Avoided = 0, co2Lost = 0;
    var byBin = {}, byStream = {};
    Object.keys(STREAMS).forEach(function (s) { byStream[s] = { items:0, kg:0, correctItems:0, contaminationPct:0 }; });
    entries.forEach(function (e) {
      var qty = Number(e.qty) || 0, kg = qty * (Number(e.weightKg) || 0);
      var correct = e.binStream === e.correctStream;
      totalItems += qty; totalKg += kg;
      if (correct) { correctItems += qty; correctKg += kg; }
      if (e.correctStream !== 'landfill') {
        divertibleKg += kg;
        if (correct) { divertedKg += kg; co2Avoided += kg * (CO2_FACTORS[e.material] || 0); }
        else if (e.binStream === 'landfill') { co2Lost += kg * (CO2_FACTORS[e.material] || 0); }
      }
      var key = e.bin + '|' + e.binStream;
      if (!byBin[key]) byBin[key] = { bin:e.bin, binStream:e.binStream, items:0, kg:0, wrongItems:0, wrongKg:0, contaminationPct:0 };
      byBin[key].items += qty; byBin[key].kg += kg;
      if (!correct) { byBin[key].wrongItems += qty; byBin[key].wrongKg += kg; }
      if (byStream[e.binStream]) {
        byStream[e.binStream].items += qty; byStream[e.binStream].kg += kg;
        if (correct) byStream[e.binStream].correctItems += qty;
      }
    });
    Object.keys(byBin).forEach(function (k) {
      var b = byBin[k];
      b.contaminationPct = b.items ? round1(100 * b.wrongItems / b.items) : 0;
      b.contaminationKgPct = b.kg ? round1(100 * b.wrongKg / b.kg) : 0;
    });
    Object.keys(byStream).forEach(function (s) {
      var v = byStream[s];
      v.contaminationPct = v.items ? round1(100 * (v.items - v.correctItems) / v.items) : 0;
    });
    return {
      totalItems: totalItems, totalKg: round3(totalKg),
      correctItems: correctItems, correctKg: round3(correctKg),
      contaminationPct: totalItems ? round1(100 * (totalItems - correctItems) / totalItems) : 0,
      contaminationKgPct: totalKg ? round1(100 * (totalKg - correctKg) / totalKg) : 0,
      diversionRatePct: totalKg ? round1(100 * divertedKg / totalKg) : 0,
      potentialDiversionPct: totalKg ? round1(100 * divertibleKg / totalKg) : 0,
      captureRatePct: divertibleKg ? round1(100 * divertedKg / divertibleKg) : 0,
      divertedKg: round3(divertedKg), divertibleKg: round3(divertibleKg),
      co2AvoidedKg: round3(co2Avoided), co2LostKg: round3(co2Lost),
      byBin: Object.keys(byBin).map(function (k) { return byBin[k]; })
        .sort(function (a, b) { return b.contaminationPct - a.contaminationPct; }),
      byStream: byStream
    };
  }
  function round1(n) { return Math.round(n * 10) / 10; }
  function round3(n) { return Math.round(n * 1000) / 1000; }

  function csvEscape(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function auditCSV(entries) {
    var head = ['timestamp','bin','bin_stream','item','correct_stream','correctly_sorted','qty','unit_weight_kg','total_weight_kg','material'];
    var lines = [head.join(',')];
    (entries || []).forEach(function (e) {
      lines.push([e.ts, e.bin, e.binStream, e.itemName, e.correctStream,
        e.binStream === e.correctStream ? 'yes' : 'no', e.qty, e.weightKg,
        round3((Number(e.qty)||0) * (Number(e.weightKg)||0)), e.material].map(csvEscape).join(','));
    });
    return lines.join('\n') + '\n';
  }

  function topItemsForStream(stream, n) {
    return ITEMS.filter(function (i) { return i.stream === stream; }).slice(0, n || 6);
  }

  return { STREAMS:STREAMS, ITEMS:ITEMS, CO2_FACTORS:CO2_FACTORS, CO2_NOTE:CO2_NOTE,
    searchItems:searchItems, itemById:itemById, scoreAnswer:scoreAnswer, quizGrade:quizGrade,
    decide:decide, makeEntry:makeEntry, auditStats:auditStats, auditCSV:auditCSV,
    csvEscape:csvEscape, topItemsForStream:topItemsForStream };
});
