const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../www/js/core.js');

const ev = (o) => K.normalizeEvent(Object.assign({ id: 'e1', title: 'T' }, o));

test('month grid starts on Monday and covers the month', () => {
  const g = K.monthGrid(2026, 11); // December 2026, 1st is a Tuesday
  assert.equal(g[0][0], '2026-11-30');
  assert.equal(g[0][1], '2026-12-01');
  assert.ok(g.at(-1).includes('2026-12-31'));
  assert.equal(K.monthGrid(2026, 11, false)[0][0], '2026-11-29');
});

test('weekly repeat, interval and exdates', () => {
  const e = ev({ startDay: '2026-12-01', startTime: '18:00', endTime: '19:00', repeat: { freq: 'weekly', interval: 2 }, exdates: ['2026-12-29'] });
  const days = K.occurrences(e, '2026-12-01', '2027-01-31').map((o) => o.day);
  assert.deepEqual(days, ['2026-12-01', '2026-12-15', '2027-01-12', '2027-01-26']);
});

test('monthly on the 31st skips short months; until is respected', () => {
  const e = ev({ startDay: '2026-01-31', allDay: true, repeat: { freq: 'monthly', until: '2026-08-31' } });
  const days = K.occurrences(e, '2026-01-01', '2026-12-31').map((o) => o.day);
  assert.deepEqual(days, ['2026-01-31', '2026-03-31', '2026-05-31', '2026-07-31', '2026-08-31']);
});

test('yearly birthday on 29 Feb only in leap years', () => {
  const e = ev({ startDay: '2024-02-29', allDay: true, repeat: { freq: 'yearly' } });
  assert.deepEqual(K.occurrences(e, '2025-01-01', '2028-12-31').map((o) => o.day), ['2028-02-29']);
});

test('multi-day events appear on every day they span', () => {
  const e = ev({ startDay: '2026-12-30', endDay: '2027-01-02', allDay: true });
  const map = K.byDay([e], '2026-12-28', '2027-01-03');
  assert.deepEqual(Object.keys(map).sort(), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
});

test('more than five reminders, all scheduled, sorted and unique', () => {
  const e = ev({ startDay: '2026-12-20', startTime: '10:00', endTime: '11:00', reminders: [0, 5, 15, 60, 120, 1440, 2880, 10080, 15, 15] });
  assert.equal(e.reminders.length, 8);
  const n = K.upcomingNotifications([e], new Date(2026, 11, 8, 12, 0));
  assert.equal(n.length, 8);
  assert.ok(n.every((x, i) => i === 0 || x.at >= n[i - 1].at));
  assert.equal(new Set(n.map((x) => x.id)).size, 8);
  assert.equal(K.hm(n.at(-1).at), '10:00');
  assert.match(n.at(-1).body, /^Heute, 10:00 – 11:00/);
});

test('past reminders are skipped; all-day reminders use the configured time', () => {
  const e = ev({ startDay: '2026-12-09', allDay: true, reminders: [0, 1440, 2880] });
  const n = K.upcomingNotifications([e], new Date(2026, 11, 8, 12, 0), { allDayTime: '08:30' });
  assert.equal(n.length, 1);
  assert.equal(K.ymd(n[0].at) + ' ' + K.hm(n[0].at), '2026-12-09 08:30');
});

test('reminder labels', () => {
  assert.equal(K.reminderLabel(0, false), 'Zum Beginn');
  assert.equal(K.reminderLabel(90, false), '1 Std. 30 Min. vorher');
  assert.equal(K.reminderLabel(2 * 1440, false), '2 Tage vorher');
  assert.equal(K.reminderLabel(0, true, '09:00'), 'Am Tag um 09:00');
  assert.equal(K.reminderLabel(1440, true, '09:00'), '1 Tag vorher um 09:00');
  assert.equal(K.reminderLabel(10080, true, '09:00'), '1 Woche vorher um 09:00');
  assert.equal(K.reminderLabel(120, true, '09:00'), 'Am Tag um 07:00');
  assert.equal(K.reminderLabel(-180, true, '09:00'), 'Am Tag um 12:00');
  assert.equal(K.reminderLabel(900, true, '09:00'), '1 Tag vorher um 18:00');
});

test('German holidays', () => {
  assert.equal(K.easter(2027), '2027-03-28');
  const h = K.holidays(2027);
  assert.equal(h['2027-03-26'], 'Karfreitag');
  assert.equal(h['2027-05-06'], 'Christi Himmelfahrt');
  assert.equal(h['2027-10-03'], 'Tag der Dt. Einheit');
});

test('ICS round trip keeps reminders, repeat, colors and style', () => {
  const e = ev({ title: 'Yoga; mit Anna, draußen', startDay: '2026-12-10', startTime: '07:30', endTime: '08:45', location: 'Park',
    notes: 'Matte\nmitbringen', reminders: [0, 10, 60, 1440, 2880, 4320, 10080], repeat: { freq: 'weekly', interval: 1, until: '2027-03-01' },
    color: '#e91e63', categoryId: 'sport', style: { font: 'caveat', bold: true, textColor: '#123456' } });
  const back = K.parseICS(K.toICS([e]))[0];
  for (const k of ['title', 'startDay', 'startTime', 'endTime', 'location', 'notes', 'color', 'categoryId', 'allDay']) assert.equal(back[k], e[k], k);
  assert.deepEqual(back.reminders, e.reminders);
  assert.deepEqual(back.repeat, e.repeat);
  assert.deepEqual(back.style, e.style);
});

test('parses a typical Google/Xiaomi export', () => {
  const ics = [
    'BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20270115', 'DTEND;VALUE=DATE:20270116', 'RRULE:FREQ=YEARLY',
    'SUMMARY:Geburtstag Mama', 'BEGIN:VALARM', 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT',
    'BEGIN:VEVENT', 'DTSTART;TZID=Europe/Berlin:20270120T143000', 'DURATION:PT45M', 'SUMMARY:Zahnarzt', 'DESCRIPTION:lang',
    ' e Notiz', 'RRULE:FREQ=WEEKLY;COUNT=3', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const [a, b] = K.parseICS(ics);
  assert.equal(a.allDay, true); assert.equal(a.endDay, '2027-01-15'); assert.equal(a.repeat.freq, 'yearly'); assert.deepEqual(a.reminders, [1440]);
  assert.equal(b.startTime, '14:30'); assert.equal(b.endTime, '15:15'); assert.equal(b.notes, 'lange Notiz');
  assert.equal(b.repeat.until, '2027-02-03');
});

test('ICS is a lossless full backup: categories, settings, ids, emoji', () => {
  const cats = { sport: { id: 'sport', name: 'Sport 🏃‍♀️, Yoga; usw.', icon: '🧘', color: '#4caf50' }, arzt: { id: 'arzt', name: 'Arzt', icon: '🩺', color: '#f44336' } };
  const settings = { defaultReminders: [10, 60], allDayTime: '08:30', weekStart: 1, theme: 'dark' };
  const e = ev({ id: 'abc123', title: '🎂🎉 Geburtstag '.repeat(8), notes: 'Pfad C:\\neu\nZeile 2', categoryId: 'sport', startDay: '2027-01-02', startTime: '10:00', endTime: '11:00' });
  const text = K.toICS([e], cats, settings);
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, 'line too long: ' + line);
  assert.ok(!text.includes('\uFFFD'));
  const full = K.parseICSFull(text);
  assert.equal(full.own, true);
  assert.deepEqual(full.categories, cats);
  assert.deepEqual(full.settings, settings);
  const back = full.events[0];
  assert.equal(back.id, 'abc123'); assert.equal(back.title, e.title); assert.equal(back.notes, e.notes);
  // foreign files never reuse ids
  const foreign = K.parseICSFull(['BEGIN:VCALENDAR', 'PRODID:-//Google//DE', 'BEGIN:VEVENT', 'UID:xyz@google.com', 'DTSTART:20270101T100000', 'SUMMARY:A', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
  assert.equal(foreign.own, false); assert.notEqual(foreign.events[0].id, 'xyz@google.com');
});
