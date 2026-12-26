// Copyright (c) 2026 GLINNT. Apache License 2.0, see LICENSE.
(function (root) {
  'use strict';
  var W = 1080, H = 1920, PAD = 72, MAX = 17;
  var LOOKS = { yellow: ['#ffd21f', '#111111', '#e0301e', '#ffffff'], blue: ['#1238c9', '#ffffff', '#ffd21f', '#111111'], black: ['#141414', '#ffffff', '#ff4b2b', '#111111'], pink: ['#ff9ec4', '#141414', '#0b5d3b', '#ffffff'] };
  var D = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function pick(plan) { // too many dates for one poster: keep the worst week, then the big ones
    if (plan.days.length <= MAX) return plan.days;
    return plan.days.map(function (d) {
      return { d: d, s: (d.week === plan.worst ? 100 : 0) + d.items.length * 2 + Math.max.apply(null, d.items.map(Tour.weight)) * 10 };
    }).sort(function (a, b) { return b.s - a.s || a.d.date - b.d.date; }).slice(0, MAX).map(function (x) { return x.d; }).sort(function (a, b) { return a.date - b.date; });
  }
  function season(days) {
    var a = days[0].date, b = days[days.length - 1].date, t = new Date((+a + +b) / 2), m = t.getMonth();
    return (m < 4 ? 'WINTER' : m < 8 ? 'SUMMER' : 'FALL') + ' ' + t.getFullYear();
  }
  function draw(cv, plan, name, look) {
    var g = cv.getContext('2d'), c = LOOKS[look] || LOOKS.yellow, days = pick(plan);
    cv.width = W; cv.height = H;
    function font(px) { g.font = px + 'px Anton, Impact, sans-serif'; }
    function fit(s, max, px) { do { font(px); px -= 2; } while (g.measureText(s).width > max && px > 20); return px + 2; }
    function cut(s, max) { if (g.measureText(s).width <= max) return s; while (s && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s.trim() + '…'; }
    g.fillStyle = c[0]; g.fillRect(0, 0, W, H); g.fillStyle = c[1]; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    name = (name || 'Me').trim().toUpperCase();
    var px = fit(name, W - PAD * 2, 330), y = PAD + px * 0.88;
    g.fillText(name, PAD, y);
    var sub = 'THE ' + season(plan.days) + ' DEADLINE TOUR', sp = fit(sub, W - PAD * 2, 110); y += sp * 1.12; g.fillText(sub, PAD, y);
    // The courses are the line-up. The address sits up here because story apps cover the bottom of the picture.
    var acts = []; plan.days.forEach(function (d) { d.items.forEach(function (i) { if (i.course && acts.indexOf(i.course) < 0) acts.push(i.course); }); });
    if (acts.length) { var feat = 'FEAT. ' + (acts.length > 1 ? acts.slice(0, -1).join(', ') + ' & ' : '') + acts[acts.length - 1], fp = Math.max(30, fit(feat.toUpperCase(), W - PAD * 2, 50)); font(fp); y += fp * 1.5; g.fillText(cut(feat.toUpperCase(), W - PAD * 2), PAD, y); }
    font(34); y += 54; g.fillText('MAKE YOURS: GLINNT.GITHUB.IO/DEADLINE-TOUR', PAD, y);
    var top = y + 44, foot = H - 150, step = Math.min(92, (foot - top - (plan.worst ? 70 : 0)) / days.length), size = Math.floor(step * 0.56), hell = days.filter(function (d) { return d.week === plan.worst; });
    y = top;
    days.forEach(function (d) {
      var hot = d.week === plan.worst;
      if (hot && d === hell[0]) {
        g.fillStyle = c[2]; g.fillRect(0, y, W, 70 + step * hell.length + 6);
        g.fillStyle = c[3]; font(46); g.fillText('HELL WEEK', PAD, y + 56); y += 70;
      }
      g.fillStyle = hot ? c[3] : c[1]; font(size);
      var base = y + step * 0.5 + size * 0.42, tag = d.items.length > 1 ? 'SOLD OUT' : d.items[0].course;
      g.fillText(M[d.date.getMonth()] + ' ' + d.date.getDate(), PAD, base);
      g.textAlign = 'right'; tag = cut(tag.toUpperCase(), 230); var tw = tag ? g.measureText(tag).width + 28 : 0; g.fillText(tag, W - PAD, base); g.textAlign = 'left';
      var t = d.items.map(function (i) { return i.title; }).join(' + ').toUpperCase(), left = PAD + size * 3.5;
      g.fillText(cut(t, W - PAD - tw - left), left, base);
      y += step; if (hot && d === hell[hell.length - 1]) y += 6;
    });
    var gone = plan.days.length - days.length, n = plan.total;
    g.fillStyle = c[1]; font(40); g.fillText(n + (n === 1 ? ' DEADLINE. ' : ' DEADLINES. ') + (gone ? gone + ' DATES NOT SHOWN.' : 'NO REFUNDS.'), PAD, H - 72);
  }
  root.Poster = { pick: pick, draw: draw, looks: Object.keys(LOOKS) };
})(this);
