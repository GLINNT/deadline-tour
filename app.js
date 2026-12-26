(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, cv = $('poster'), look = 'yellow', fromFile = [], fileNote = '', current = [];
  var y = new Date().getMonth() > 8 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  var SAMPLE = ['01-15 MATH 1090 Quiz 1', '01-22 EECS 2030 Lab 1', '01-29 HIST 1010 Reading response', '02-05 MATH 1090 Quiz 2', '02-08 EECS 2030 Midterm', '02-10 HIST 1010 Essay', '02-10 MATH 1090 Midterm', '02-12 PSYC 1010 Test 1', '02-26 EECS 2030 Lab 4', '03-05 PSYC 1010 Research credits', '03-12 MATH 1090 Quiz 4', '03-19 EECS 2030 Lab 6', '03-26 HIST 1010 Final essay', '04-09 MATH 1090 Final exam', '04-14 EECS 2030 Final exam'].map(function (s) { return y + '-' + s; }).join('\n');
  function update() {
    var typed = Tour.readList($('list').value), items = fromFile.concat(typed.items).sort(function (a, b) { return a.date - b.date; }), real = items.length > 0, msg = [];
    if (fileNote) msg.push(fileNote);
    if (typed.bad.length) msg.push('Couldn’t read: “' + typed.bad[0] + '”' + (typed.bad.length > 1 ? ' and ' + (typed.bad.length - 1) + ' more' : '') + '. Start each line with a date, like Jan 22, then what’s due.');
    if (!real) msg.push('Showing a sample until you add yours.');
    $('note').textContent = msg.join(' ');
    current = items; $('sheet').disabled = !real;
    var plan = Tour.plan(real ? items : Tour.readList(SAMPLE).items);
    Poster.draw(cv, plan, $('name').value || (real ? 'Me' : 'Your name'), look);
    cv.setAttribute('aria-label', (real ? 'Your' : 'Sample') + ' tour poster with ' + plan.total + ' deadlines' + (plan.worst ? '. The worst week starts ' + plan.worst : ''));
  }
  function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function png(done) { cv.toBlob(function (b) { done(new File([b], 'deadline-tour.png', { type: 'image/png' })); }, 'image/png'); }
  $('file').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    if (f.size > 5e6) { fromFile = []; fileNote = 'That file is too big to be a course calendar.'; update(); return; }
    f.text().then(function (t) {
      var r = Tour.readIcs(t); fromFile = r.items;
      fileNote = r.items.length ? 'Found ' + r.items.length + (r.items.length === 1 ? ' deadline' : ' deadlines') + ' in ' + f.name + '.' : 'No deadlines found in ' + f.name + '. Your profs may not have posted them yet, so try typing them.';
      update();
    }, function () { fileNote = 'That file couldn’t be opened.'; update(); });
  });
  $('list').addEventListener('input', update); $('name').addEventListener('input', update);
  Poster.looks.forEach(function (l) {
    var b = document.createElement('label'), i = document.createElement('input');
    i.type = 'radio'; i.name = 'look'; i.value = l; i.checked = l === look; b.className = l;
    i.addEventListener('change', function () { look = l; update(); });
    b.append(i, l[0].toUpperCase() + l.slice(1)); $('looks').append(b);
  });
  $('save').addEventListener('click', function () { png(function (f) { download(f, f.name); }); });
  $('sheet').addEventListener('click', function () { download(new Blob([Tour.csv(current)], { type: 'text/csv' }), 'deadlines.csv'); });
  $('copy').addEventListener('click', function () {
    var b = this, url = 'https://glinnt.github.io/deadline-tour/';
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { b.textContent = 'Link copied'; }, function () { b.textContent = url.slice(8); });
    setTimeout(function () { b.textContent = 'Copy link for a story'; }, 4000);
  });
  if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) {
    $('share').hidden = false;
    $('share').addEventListener('click', function () { png(function (f) { navigator.share({ files: [f] }).catch(function () {}); }); });
  }
  update();
  if (document.fonts) document.fonts.load('40px Anton').then(update, function () {});
})();
