(function () {
  'use strict';
  var C = window.BinAuditCore;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function badge(stream) { var s = C.STREAMS[stream];
    return '<span class="badge" style="background:' + s.color + '">' + s.icon + ' ' + esc(s.label) + '</span>'; }

  /* hero */
  var counts = {};
  C.ITEMS.forEach(function (i) { counts[i.stream] = (counts[i.stream] || 0) + 1; });
  $('heroStats').innerHTML =
    '<div><b>' + C.ITEMS.length + '</b>items explained</div>' +
    '<div><b>5</b>streams, one decision</div>' +
    '<div><b>0</b>accounts · works offline</div>' +
    '<div><b>CSV</b>audit export for facilities</div>';
  $('itemCount').textContent = C.ITEMS.length;
  $('co2Note').textContent = C.CO2_NOTE;

  /* search */
  var activeStream = 'all';
  var chips = [['all','All streams']].concat(Object.keys(C.STREAMS).map(function (s) {
    return [s, C.STREAMS[s].icon + ' ' + C.STREAMS[s].label + ' (' + (counts[s] || 0) + ')']; }));
  $('streamChips').innerHTML = chips.map(function (c) {
    return '<button class="chip" data-stream="' + c[0] + '" aria-pressed="' + (c[0] === 'all') + '">' + esc(c[1]) + '</button>';
  }).join('');
  $('streamChips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-stream]'); if (!b) return;
    activeStream = b.dataset.stream;
    Array.prototype.forEach.call(this.children, function (x) {
      x.setAttribute('aria-pressed', String(x.dataset.stream === activeStream)); });
    renderResults();
  });
  function renderResults() {
    var items = C.searchItems($('q').value, activeStream);
    $('resultCount').textContent = items.length + ' item' + (items.length === 1 ? '' : 's') +
      ($('q').value ? ' matching “' + $('q').value + '”' : '');
    $('results').innerHTML = items.length ? items.map(function (i) {
      return '<article class="item" style="border-top-color:' + C.STREAMS[i.stream].color + '">' +
        badge(i.stream) + '<h3>' + esc(i.name) + '</h3><p>' + esc(i.why) + '</p></article>';
    }).join('') : '<p class="muted">No match — try the decision helper below, or a simpler word like “cup” or “battery”.</p>';
  }
  $('q').addEventListener('input', renderResults);
  renderResults();

  /* quiz */
  var quiz = { score: 0, answered: 0, streak: 0, current: null, locked: true };
  var best = Number(localStorage.getItem('binaudit.best') || 0);
  function quizMeta() {
    $('quizScore').textContent = 'Score ' + quiz.score + ' / ' + (quiz.answered * 10);
    $('quizStreak').textContent = '🔥 Streak ' + quiz.streak;
    $('quizBest').textContent = best ? 'Best streak ' + best : '';
    $('quizGrade').textContent = quiz.answered ? C.quizGrade(quiz.score, quiz.answered) : '';
  }
  $('quizBtns').innerHTML = Object.keys(C.STREAMS).map(function (s) {
    return '<button data-quiz="' + s + '" style="background:' + C.STREAMS[s].color + '">' +
      C.STREAMS[s].icon + ' ' + esc(C.STREAMS[s].label) + '</button>'; }).join('');
  function nextQuiz() {
    var pool = C.ITEMS.filter(function (i) { return !quiz.current || i.id !== quiz.current.id; });
    quiz.current = pool[Math.floor(Math.random() * pool.length)];
    quiz.locked = false;
    $('quizItem').textContent = quiz.current.name;
    $('quizFeedback').textContent = 'Which bin?';
    quizMeta();
  }
  $('quizStart').addEventListener('click', nextQuiz);
  $('quizReset').addEventListener('click', function () {
    quiz = { score: 0, answered: 0, streak: 0, current: null, locked: true };
    $('quizItem').textContent = 'Press start'; $('quizFeedback').textContent = ''; quizMeta();
  });
  $('quizBtns').addEventListener('click', function (e) {
    var b = e.target.closest('[data-quiz]'); if (!b || quiz.locked || !quiz.current) return;
    quiz.locked = true; quiz.answered++;
    var r = C.scoreAnswer(quiz.current, b.dataset.quiz);
    if (r.correct) { quiz.score += r.points; quiz.streak++; }
    else quiz.streak = 0;
    if (quiz.streak > best) { best = quiz.streak; localStorage.setItem('binaudit.best', String(best)); }
    $('quizFeedback').innerHTML = (r.correct ? '✅ Correct! ' : '❌ It goes in <b>' +
      esc(C.STREAMS[r.correctStream].label) + '</b>. ') + esc(quiz.current.why);
    quizMeta();
  });
  quizMeta();

  /* decision helper */
  var QUESTIONS = [
    ['hazardous', 'Is it a battery, chemical, electronic, sharp, or medicine?'],
    ['reusable', 'Could someone else still use it as-is?'],
    ['foodSoiled', 'Is it food, or paper soaked with food/grease?'],
    ['cleanRecyclable', 'Is it a clean, dry bottle, can, jar, paper or cardboard?']
  ];
  var answers = {};
  $('decideQs').innerHTML = QUESTIONS.map(function (q, idx) {
    return '<div class="decide-q"><span><b>' + (idx + 1) + '.</b> ' + esc(q[1]) + '</span>' +
      '<span><button data-decide="' + q[0] + '" data-val="1">Yes</button> ' +
      '<button data-decide="' + q[0] + '" data-val="0">No</button></span></div>';
  }).join('');
  $('decideQs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-decide]'); if (!b) return;
    answers[b.dataset.decide] = b.dataset.val === '1';
    var d = C.decide(answers);
    $('decideOut').innerHTML = '→ ' + badge(d.stream) + ' <span>' + esc(d.reason) + '</span>' +
      ' <button id="decideReset" type="button">Start over</button>';
    $('decideReset').addEventListener('click', function () {
      answers = {}; $('decideOut').innerHTML = ''; });
  });

  /* audit */
  var KEY = 'binaudit.audit.v1';
  var entries = [];
  try { entries = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(entries)) entries = []; }
  catch (e) { entries = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(entries)); } catch (e) {} }

  $('binStream').innerHTML = Object.keys(C.STREAMS).map(function (s) {
    return '<option value="' + s + '">' + C.STREAMS[s].icon + ' ' + esc(C.STREAMS[s].label) + '</option>'; }).join('');
  $('auditItem').innerHTML = C.ITEMS.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
    .map(function (i) { return '<option value="' + i.id + '">' + esc(i.name) + ' → ' + esc(C.STREAMS[i.stream].label) + '</option>'; }).join('');

  function barChart(canvas, labels, values, colors, suffix) {
    var ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H); ctx.font = '13px system-ui'; ctx.fillStyle = '#334155';
    if (!labels.length) { ctx.fillText('Log some items to see this chart.', 16, 32); return; }
    var max = Math.max.apply(null, values.concat([1]));
    var bw = Math.min(90, (W - 40) / labels.length - 14);
    labels.forEach(function (lab, i) {
      var x = 24 + i * ((W - 40) / labels.length), h = (H - 80) * values[i] / max, y = H - 48 - h;
      ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(x, y, bw, h);
      ctx.fillStyle = '#0f172a'; ctx.fillText(String(values[i]) + suffix, x, y - 6);
      ctx.fillStyle = '#64748b';
      var t = lab.length > 16 ? lab.slice(0, 15) + '…' : lab;
      ctx.save(); ctx.translate(x, H - 40); ctx.rotate(-0.35); ctx.textAlign = 'right';
      ctx.fillText(t, 0, 12); ctx.restore();
    });
  }

  function renderAudit() {
    var s = C.auditStats(entries);
    var stats = [
      [s.totalItems, 'items logged (' + s.totalKg + ' kg)'],
      [s.contaminationPct + '%', 'contamination (by count)'],
      [s.diversionRatePct + '%', 'diversion rate (by weight)'],
      [s.captureRatePct + '%', 'capture of divertible material'],
      [s.potentialDiversionPct + '%', 'potential diversion if sorted right'],
      [s.co2AvoidedKg + ' kg', 'CO₂e avoided (estimate)'],
      [s.co2LostKg + ' kg', 'CO₂e lost to landfill (estimate)']
    ];
    $('auditStats').innerHTML = stats.map(function (x) {
      return '<div class="stat"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('');
    barChart($('chartBins'), s.byBin.map(function (b) { return b.bin + ' (' + b.binStream + ')'; }),
      s.byBin.map(function (b) { return b.contaminationPct; }), ['#dc2626','#f59e0b','#2563eb','#16a34a','#9333ea'], '%');
    var streams = Object.keys(C.STREAMS);
    barChart($('chartStreams'), streams.map(function (x) { return C.STREAMS[x].label; }),
      streams.map(function (x) { return s.byStream[x].items; }),
      streams.map(function (x) { return C.STREAMS[x].color; }), '');
    $('auditTable').querySelector('tbody').innerHTML = entries.length ? entries.map(function (e, idx) {
      var wrong = e.binStream !== e.correctStream;
      return '<tr class="' + (wrong ? 'wrong' : '') + '"><td>' + esc(e.bin) + '</td><td>' + badge(e.binStream) +
        '</td><td>' + esc(e.itemName) + '</td><td>' + badge(e.correctStream) + '</td><td>' + e.qty +
        '</td><td>' + (Math.round(e.qty * e.weightKg * 1000) / 1000) + '</td>' +
        '<td><button data-del="' + idx + '" aria-label="Delete entry">✕</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="muted">No entries yet — load the sample audit or log what you find in a real bin.</td></tr>';
  }
  $('auditForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var item = C.itemById($('auditItem').value); if (!item) return;
    entries.push(C.makeEntry($('binName').value.trim() || 'Unnamed bin', $('binStream').value, item, $('auditQty').value));
    save(); renderAudit();
  });
  $('auditTable').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b) return;
    entries.splice(Number(b.dataset.del), 1); save(); renderAudit();
  });
  $('clearBtn').addEventListener('click', function () {
    if (entries.length && !window.confirm('Clear all ' + entries.length + ' audit entries?')) return;
    entries = []; save(); renderAudit();
  });
  $('sampleBtn').addEventListener('click', function () {
    var byName = function (frag) { return C.ITEMS.filter(function (i) {
      return i.name.toLowerCase().indexOf(frag) !== -1; })[0]; };
    var sample = [
      ['Cafeteria A','recycle',byName('plastic water'),18],['Cafeteria A','recycle',byName('aluminium drink'),12],
      ['Cafeteria A','recycle',byName('paper coffee cup'),7],['Cafeteria A','recycle',byName('chip'),5],
      ['Cafeteria A','compost',byName('banana'),14],['Cafeteria A','compost',byName('cooked food'),9],
      ['Cafeteria A','compost',byName('plastic cutlery'),6],['Cafeteria A','landfill',byName('coffee cup'),11],
      ['Cafeteria A','landfill',byName('plastic water'),4],['Cafeteria A','landfill',byName('banana'),3],
      ['Library entrance','recycle',byName('printer'),30],['Library entrance','recycle',byName('sticky'),8],
      ['Library entrance','landfill',byName('aa / aaa'),2],['Dorm lobby','donate',byName('usable clothing'),6],
      ['Dorm lobby','landfill',byName('textbooks'),3]
    ].filter(function (r) { return r[2]; });
    entries = sample.map(function (r) { return C.makeEntry(r[0], r[1], r[2], r[3]); });
    save(); renderAudit();
    document.getElementById('audit').scrollIntoView({ behavior: 'smooth' });
  });
  $('csvBtn').addEventListener('click', function () {
    var blob = new Blob([C.auditCSV(entries)], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'binaudit-audit.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  renderAudit();

  /* signage */
  $('signChecks').innerHTML = Object.keys(C.STREAMS).map(function (s) {
    return '<label style="margin-right:10px"><input type="checkbox" data-sign="' + s + '"' +
      (['recycle','compost','landfill'].indexOf(s) !== -1 ? ' checked' : '') + '> ' +
      esc(C.STREAMS[s].label) + '</label>'; }).join('');
  function renderSign() {
    var chosen = Array.prototype.map.call(
      document.querySelectorAll('[data-sign]:checked'), function (x) { return x.dataset.sign; });
    if (!chosen.length) { $('signPreview').innerHTML = '<p class="muted">Choose at least one stream.</p>'; return; }
    $('signPreview').innerHTML = '<div class="sign"><h3>♻ Sort it right</h3>' +
      '<p class="loc">' + esc($('signLoc').value || 'Bin station') + '</p>' +
      '<div class="sign-cols" style="grid-template-columns:repeat(' + chosen.length + ',1fr)">' +
      chosen.map(function (s) {
        return '<div class="sign-col" style="background:' + C.STREAMS[s].color + '"><h4>' +
          C.STREAMS[s].icon + ' ' + esc(C.STREAMS[s].label) + '</h4><p>' + esc(C.STREAMS[s].blurb) + '</p><ul>' +
          C.topItemsForStream(s, 6).map(function (i) { return '<li>' + esc(i.name) + '</li>'; }).join('') +
          '</ul></div>';
      }).join('') + '</div>' +
      '<p class="loc" style="margin-top:14px">Not sure? When in doubt, landfill beats contaminating recycling. Batteries &amp; electronics: special drop-off.</p></div>';
  }
  $('signChecks').addEventListener('change', renderSign);
  $('signLoc').addEventListener('input', renderSign);
  $('printBtn').addEventListener('click', function () { window.print(); });
  renderSign();
})();
