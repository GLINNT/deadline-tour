// Copyright (c) 2026 GLINNT. Apache License 2.0, see LICENSE.
// Reads calendar files and typed lists. Everything happens on the visitor's own device.
(function (root) {
  'use strict';
  var MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  var DAY = 86400000;
  function day(y, m, d, any) { // a plain date, checked (no Feb 30) unless any is set
    var t = new Date(y, m, d);
    return any || (t.getFullYear() === y && t.getMonth() === m && t.getDate() === d) ? t : null;
  }
  function key(t) { return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function unescape(s) { return s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').replace(/\s+/g, ' ').trim(); }

  function icsDate(name, value) {
    var m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value.trim());
    if (!m) return null;
    if (m[7]) { var u = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])); return day(u.getFullYear(), u.getMonth(), u.getDate()); }
    return day(+m[1], m[2] - 1, +m[3]);
  }
  // Due at exactly 12:00 AM means it has to be done the night before.
  function atMidnight(value) {
    var m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(?:\d\d)?(Z)?$/.exec(value.trim());
    if (!m) return false;
    var u = m[6] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : null;
    return u ? !u.getHours() && !u.getMinutes() : !+m[4] && !+m[5];
  }
  function readIcs(text) {
    var out = [], ev = null, skipped = 0, inner = 0;
    text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n').forEach(function (l) {
      if (/^BEGIN:VEVENT/i.test(l)) { ev = {}; inner = 0; return; }
      if (!ev) return;
      if (/^BEGIN:/i.test(l)) { inner++; return; }
      if (/^END:VEVENT/i.test(l)) {
        var title = unescape(ev.SUMMARY || ''), c = '', m;
        // Classes that repeat are not deadlines. Moodle also lists when a quiz opens.
        if (!ev.when || !title || ev.RRULE || /\b(opens|open for submissions|should be graded|is due to be graded)$/i.test(title)) skipped++;
        else {
          if (ev.midnight && (/\s(is due|closes)$/i.test(title) || /\[[^\]]+\]$/.test(title))) ev.when = day(ev.when.getFullYear(), ev.when.getMonth(), ev.when.getDate() - 1, true);
          if ((m = /^(.*\S)\s*\[([^\]]+)\]$/.exec(title))) { title = m[1]; c = m[2]; } // Canvas
          else if (ev.CATEGORIES) c = unescape(ev.CATEGORIES);                          // Moodle
          title = title.replace(/\s+(is due|closes)$/i, '');
          out.push({ date: ev.when, course: shortCourse(c), title: title });
        }
        ev = null; return;
      }
      if (/^END:/i.test(l)) { inner--; return; }
      if (inner > 0) return;
      var i = l.search(/[:;]/); if (i < 0) return;
      var name = l.slice(0, i).toUpperCase(), v = l.slice(l[i] === ':' ? i + 1 : l.replace(/"[^"]*"/g, function (q) { return q.replace(/:/g, '_'); }).indexOf(':') + 1);
      if (name === 'DTSTART') { ev.when = icsDate(l, v); ev.midnight = atMidnight(v); }
      else if (name === 'SUMMARY' || name === 'CATEGORIES' || name === 'RRULE') ev[name] = v;
    });
    return { items: sort(out), skipped: skipped };
  }
  function shortCourse(c) {
    var m = /\b([A-Za-z]{2,5})[\s_-]?(\d{3,4}[A-Za-z]?)\b/.exec(c.replace(/_/g, ' '));
    return m ? (m[1] + ' ' + m[2]).toUpperCase() : c.slice(0, 18);
  }
  function guessYear(m, d, now) { // the year that puts it nearest ahead, allowing two months back
    var t = day(now.getFullYear(), m, d);
    if (t && t < now - 60 * DAY) return day(now.getFullYear() + 1, m, d);
    if (t && t > +now + 305 * DAY) return day(now.getFullYear() - 1, m, d);
    return t || day(now.getFullYear() + 1, m, d);
  }
  function readList(text, now) {
    now = now || new Date();
    var items = [], bad = [];
    text.split('\n').forEach(function (raw) {
      var l = raw.trim().replace(/^[-*•]\s*/, ''), m, t = null, rest = '';
      if (!l) return;
      if ((m = /^(\d{4})-(\d\d?)-(\d\d?)\b(.*)$/.exec(l))) { t = day(+m[1], m[2] - 1, +m[3]); rest = m[4]; }
      else if ((m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(20\d\d)\b)?(.*)$/.exec(l)) && month(m[1]) >= 0) { t = m[3] ? day(+m[3], month(m[1]), +m[2]) : guessYear(month(m[1]), +m[2], now); rest = m[4]; }
      else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?(?:,?\s+(20\d\d)\b)?(?=\W|$)(.*)$/.exec(l)) && month(m[2]) >= 0) { t = m[3] ? day(+m[3], month(m[2]), +m[1]) : guessYear(month(m[2]), +m[1], now); rest = m[4]; }
      rest = rest.replace(/^[\s:,\-–]+/, '').trim();
      if (!t || !rest) { bad.push(raw.trim()); return; }
      m = /^([A-Za-z]{2,5})[\s_-]?(\d{3,4}[A-Za-z]?)\b[\s:,\-–]*(.+)$/.exec(rest);
      items.push(m ? { date: t, course: (m[1] + ' ' + m[2]).toUpperCase(), title: m[3] } : { date: t, course: '', title: rest });
    });
    return { items: sort(items), bad: bad };
  }
  function month(w) {
    w = w.toLowerCase(); var full = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    var i = MON.indexOf(w.slice(0, 3)); return i >= 0 && (full[i].indexOf(w) === 0 || w === 'sept') ? i : -1;
  }
  function sort(a) { return a.sort(function (x, y) { return x.date - y.date; }); }
  function monday(t) { return new Date(t.getFullYear(), t.getMonth(), t.getDate() - (t.getDay() + 6) % 7); }
  // Exams count for more than homework when picking the worst week.
  function weight(i) { return /\b(final|exam|midterm|mid-term)\b/i.test(i.title) ? 3 : /\b(test|quiz|project|essay|report|presentation)\b/i.test(i.title) ? 2 : 1; }
  function plan(items) {
    var days = [], byDay = {}, weeks = {}, worst = null;
    items.forEach(function (i) {
      var k = key(i.date), w = key(monday(i.date));
      if (!byDay[k]) { byDay[k] = { date: i.date, week: w, items: [] }; days.push(byDay[k]); }
      byDay[k].items.push(i);
      weeks[w] = weeks[w] || { start: monday(i.date), count: 0, score: 0 };
      weeks[w].count++; weeks[w].score += weight(i);
    });
    Object.keys(weeks).sort().forEach(function (w) { if (weeks[w].count > 1 && (!worst || weeks[w].score > weeks[worst].score)) worst = w; });
    return { days: days, weeks: weeks, worst: worst, total: items.length };
  }
  function csv(items) {
    function q(s) { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
    return '\ufeff' + ['Due,Course,Task,Done'].concat(items.map(function (i) { return [key(i.date), q(i.course), q(i.title), ''].join(','); })).join('\r\n') + '\r\n';
  }
  var api = { readIcs: readIcs, readList: readList, plan: plan, csv: csv, key: key, weight: weight };
  if (typeof module !== 'undefined') module.exports = api; else root.Tour = api;
})(this);
