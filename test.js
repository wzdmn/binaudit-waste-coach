/* Node harness: node test.js */
'use strict';
const C = require('./core.js');
let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); }
}
function eq(a, b, name) { ok(a === b, name, { got: a, want: b }); }

/* database */
ok(C.ITEMS.length >= 60, 'at least 60 items', C.ITEMS.length);
Object.keys(C.STREAMS).forEach(s =>
  ok(C.ITEMS.some(i => i.stream === s), 'stream covered: ' + s));
ok(C.ITEMS.every(i => i.name && i.why && i.weightKg > 0 && C.STREAMS[i.stream]), 'every item complete');
eq(new Set(C.ITEMS.map(i => i.name)).size, C.ITEMS.length, 'item names unique');

/* search */
ok(C.searchItems('coffee cup').some(i => i.name.includes('coffee cup')), 'search coffee cup');
eq(C.searchItems('battery').length >= 2, true, 'search battery finds batteries');
eq(C.searchItems('zzzznope').length, 0, 'search nonsense = 0');
eq(C.searchItems('', 'all').length, C.ITEMS.length, 'empty search = all');
ok(C.searchItems('', 'hazardous').every(i => i.stream === 'hazardous'), 'stream filter');
ok(C.searchItems('pizza').every(i => /pizza/i.test(i.name + i.aliases)), 'search pizza precise');
ok(C.searchItems('COFFEE').length >= 2, 'search case-insensitive');

/* quiz scoring */
const bottle = C.searchItems('plastic water bottle')[0];
eq(C.scoreAnswer(bottle, 'recycle').correct, true, 'quiz correct');
eq(C.scoreAnswer(bottle, 'recycle').points, 10, 'quiz points');
eq(C.scoreAnswer(bottle, 'landfill').correct, false, 'quiz wrong');
eq(C.scoreAnswer(bottle, 'landfill').points, 0, 'quiz wrong = 0');
ok(C.quizGrade(90, 10).includes('90%'), 'grade 90%');
eq(C.quizGrade(0, 0), 'No answers yet', 'grade empty');

/* decision tree */
eq(C.decide({ hazardous: true, reusable: true }).stream, 'hazardous', 'decide hazardous wins');
eq(C.decide({ reusable: true, foodSoiled: true }).stream, 'donate', 'decide reuse next');
eq(C.decide({ foodSoiled: true, cleanRecyclable: true }).stream, 'compost', 'decide compost next');
eq(C.decide({ cleanRecyclable: true }).stream, 'recycle', 'decide recycle');
eq(C.decide({}).stream, 'landfill', 'decide default landfill');

/* audit math — hand-checked fixture
   Recycle bin: 10 bottles (correct, .025kg) + 10 coffee cups (wrong, landfill, .015)
   Landfill bin: 10 banana peels (wrong, compost, .04)                    */
const cup = C.ITEMS.find(i => i.name === 'Paper coffee cup');
const banana = C.ITEMS.find(i => i.name === 'Banana peel');
const entries = [
  C.makeEntry('Bin A', 'recycle', bottle, 10, '2026-12-12T00:00:00Z'),
  C.makeEntry('Bin A', 'recycle', cup, 10, '2026-12-12T00:00:00Z'),
  C.makeEntry('Bin B', 'landfill', banana, 10, '2026-12-12T00:00:00Z')
];
const s = C.auditStats(entries);
eq(s.totalItems, 30, 'audit total items');
eq(s.totalKg, 0.8, 'audit total kg (0.25+0.15+0.40)');
eq(s.contaminationPct, 66.7, 'contamination 20/30');
eq(s.diversionRatePct, 31.3, 'diversion 0.25/0.80');       // 31.25 -> 31.3
eq(s.potentialDiversionPct, 81.3, 'potential (0.25+0.40)/0.80');
eq(s.captureRatePct, 38.5, 'capture 0.25/0.65');
eq(s.co2AvoidedKg, 0.375, 'CO2 avoided 0.25kg plastic x1.5');
eq(s.co2LostKg, 0.24, 'CO2 lost 0.40kg food x0.6');
eq(s.byBin[0].bin, 'Bin B', 'worst bin first');
eq(s.byBin[0].contaminationPct, 100, 'Bin B 100% contaminated');
eq(s.byStream.recycle.contaminationPct, 50, 'recycle stream 50%');
eq(C.auditStats([]).contaminationPct, 0, 'empty audit safe (no NaN)');
eq(C.auditStats([]).totalKg, 0, 'empty audit kg');
eq(C.makeEntry('X', 'recycle', bottle, 0).qty, 1, 'qty clamped >=1');
eq(C.makeEntry('X', 'recycle', bottle, 3.9).qty, 3, 'qty floored');

/* CSV */
const csv = C.auditCSV(entries);
const lines = csv.trim().split('\n');
eq(lines.length, 4, 'CSV header + 3 rows');
ok(lines[0].startsWith('timestamp,bin,bin_stream,item'), 'CSV header');
ok(lines[1].includes(',yes,'), 'CSV correct flag yes');
ok(lines[2].includes(',no,'), 'CSV correct flag no');
eq(C.csvEscape('a,"b"'), '"a,""b"""', 'CSV escaping');
eq(C.auditCSV([]).trim().split('\n').length, 1, 'CSV empty = header only');

/* signage helper */
eq(C.topItemsForStream('recycle', 6).length, 6, 'signage top 6');
ok(C.topItemsForStream('compost', 6).every(i => i.stream === 'compost'), 'signage stream pure');

console.log(`\n${pass} passed, ${fail} failed (${C.ITEMS.length} items)`);
process.exit(fail ? 1 : 0);
