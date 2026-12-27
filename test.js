const T=require('./tour.js'),a=require('assert'),k=T.key,now=new Date(2026,11,26);
const ics=['BEGIN:VCALENDAR','BEGIN:VEVENT','SUMMARY:Lab 1 is due','CATEGORIES:EECS2030_A_W2027','DTSTART:20270123T045900Z','BEGIN:VALARM','DTSTART:20200101','END:VALARM','END:VEVENT',
'BEGIN:VEVENT','SUMMARY:Essay\\, part','  two [HIST 1010 - Sec 2]','DTSTART;VALUE=DATE;VALUE=DATE:20270201','END:VEVENT',
'BEGIN:VEVENT','SUMMARY:Quiz 1 opens','DTSTART:20270120T140000Z','END:VEVENT','BEGIN:VEVENT','SUMMARY:Quiz 1 closes','DTSTART;TZID="America/Toronto":20270122T235900','END:VEVENT',
'BEGIN:VEVENT','SUMMARY:Lecture','RRULE:FREQ=WEEKLY','DTSTART:20270111T140000','END:VEVENT'].join('\r\n');
let r=T.readIcs(ics);a.equal(r.skipped,2);a.deepEqual(r.items.map(i=>[k(i.date),i.course,i.title]),[['2027-01-22','EECS 2030','Lab 1'],['2027-01-22','','Quiz 1'],['2027-02-01','HIST 1010','Essay, part two']]);
r=T.readList('Jan 22 EECS2030 Midterm\n2027-02-01: Essay\n3rd March MATH 1090 - Quiz\nSept 9 thing\nMarch 2, 2027 final exam\n- Dec 20 old\nFeb 30 nope\nsomething\nMarble 3 x\nJan 5',now);
a.deepEqual(r.items.map(i=>[k(i.date),i.course,i.title]),[['2026-12-20','','old'],['2027-01-22','EECS 2030','Midterm'],['2027-02-01','','Essay'],['2027-03-02','','final exam'],['2027-03-03','MATH 1090','Quiz'],['2027-09-09','','thing']]);
a.deepEqual(r.bad,['Feb 30 nope','something','Marble 3 x','Jan 5']);
const E=(s,d)=>['BEGIN:VEVENT','SUMMARY:'+s,d,'END:VEVENT'],one=(s,d)=>k(T.readIcs(E(s,d).join('\n')).items[0].date);
a.equal(one('Lab is due','DTSTART:20270123T050000Z'),'2027-01-22');a.equal(one('Lab is due','DTSTART:20270201T050000Z'),'2027-01-31');a.equal(one('Quiz closes','DTSTART;TZID=America/Toronto:20270101T000000'),'2026-12-31');
a.equal(one('Essay [HIST 1010]','DTSTART:20270315T040000Z'),'2027-03-14');a.equal(one('Essay [HIST 1010]','DTSTART;VALUE=DATE:20270315'),'2027-03-15');
a.equal(one('Reading week','DTSTART:20270213T050000Z'),'2027-02-13');a.equal(one('Lab is due','DTSTART:20270123T050100Z'),'2027-01-23');console.log('midnight means the night before');
let p=T.plan(r.items);a.equal(p.worst,'2027-03-01');a.equal(p.days.length,6);
a.equal(T.plan(T.readList('Jan 4 a\nJan 11 b',now).items).worst,null);
a.ok(T.csv([{date:now,course:'A',title:'=1+1 "x"'}]).includes(`"'=1+1 ""x"""`));
a.equal(T.readIcs('junk').items.length,0);console.log('all good');
global.Tour=T;global.window=global;require('vm').runInThisContext(require('fs').readFileSync(__dirname+'/poster.js','utf8').replace('})(this)','})(globalThis)'));
let l=[];for(let i=0;i<40;i++)l.push(T.key(new Date(2027,0,5+i*2))+' Quiz '+i);l.push('2027-04-20 Final exam');let s=Poster.pick(T.plan(T.readList(l.join('\n'),now).items));a.equal(s.length,17);a.equal(T.key(s[16].date),'2027-04-20');console.log('exams are kept');
