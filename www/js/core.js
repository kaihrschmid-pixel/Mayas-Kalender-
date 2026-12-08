/* Kalender core: pure logic, no DOM. Loaded as a global (window.KalCore) in the app and via require() in tests.
 * Times are local "floating" times: "YYYY-MM-DD" for days, "HH:MM" for clock times. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KalCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- dates ----------
  const pad = (n) => String(n).padStart(2, '0');
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function parseDay(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function at(day, time) {
    const d = parseDay(day);
    if (time) { const [h, mi] = time.split(':').map(Number); d.setHours(h, mi, 0, 0); }
    return d;
  }
  function addDays(day, n) { const d = parseDay(day); d.setDate(d.getDate() + n); return ymd(d); }
  function dayDiff(a, b) { // whole days from a to b (DST-safe)
    const da = parseDay(a), db = parseDay(b);
    return Math.round((Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) - Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) / 86400000);
  }
  function daysInMonth(y, m0) { return new Date(y, m0 + 1, 0).getDate(); }
  function weekday(day) { return parseDay(day).getDay(); } // 0 = Sunday

  /** Weeks (arrays of 7 day keys) covering the month, starting Monday or Sunday. */
  function monthGrid(year, month0, weekStartsMonday = true) {
    const first = new Date(year, month0, 1);
    const shift = weekStartsMonday ? (first.getDay() + 6) % 7 : first.getDay();
    const start = addDays(ymd(first), -shift);
    const weeks = [];
    let day = start;
    const lastKey = ymd(new Date(year, month0, daysInMonth(year, month0)));
    do {
      const w = [];
      for (let i = 0; i < 7; i++) { w.push(day); day = addDays(day, 1); }
      weeks.push(w);
    } while (day <= lastKey);
    return weeks;
  }

  // ---------- events ----------
  const FREQS = ['none', 'daily', 'weekly', 'monthly', 'yearly'];

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /** Fills defaults so older / imported records always have every field. */
  function normalizeEvent(e) {
    const ev = Object.assign({
      id: uid(), title: '', allDay: false,
      startDay: ymd(new Date()), startTime: '09:00', endDay: null, endTime: '10:00',
      location: '', notes: '', categoryId: null, color: null,
      style: {}, reminders: [], repeat: { freq: 'none', interval: 1, until: null }, exdates: [],
    }, e);
    ev.endDay = ev.endDay || ev.startDay;
    if (ev.endDay < ev.startDay) ev.endDay = ev.startDay;
    if (!ev.allDay && ev.endDay === ev.startDay && ev.endTime < ev.startTime) ev.endTime = ev.startTime;
    ev.style = Object.assign({ font: 'default', textColor: null, bold: false, italic: false, underline: false, big: false }, ev.style);
    ev.repeat = Object.assign({ freq: 'none', interval: 1, until: null }, ev.repeat);
    if (!FREQS.includes(ev.repeat.freq)) ev.repeat.freq = 'none';
    ev.repeat.interval = Math.max(1, parseInt(ev.repeat.interval, 10) || 1);
    ev.reminders = [...new Set((ev.reminders || []).map(Number).filter((m) => Number.isFinite(m) && m >= (ev.allDay ? -1439 : 0)))].sort((a, b) => a - b);
    ev.exdates = ev.exdates || [];
    return ev;
  }

  /** The n-th repetition's start day, or null if that month/year lacks the day (31st, 29 Feb). */
  function nthStart(ev, n) {
    const { freq, interval } = ev.repeat;
    if (n === 0 || freq === 'none') return n === 0 ? ev.startDay : null;
    const step = n * interval;
    if (freq === 'daily') return addDays(ev.startDay, step);
    if (freq === 'weekly') return addDays(ev.startDay, step * 7);
    const b = parseDay(ev.startDay);
    let y = b.getFullYear(), m = b.getMonth();
    if (freq === 'monthly') { m += step; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; } else y += step;
    if (b.getDate() > daysInMonth(y, m)) return null;
    return ymd(new Date(y, m, b.getDate()));
  }

  /** Occurrences overlapping the inclusive day range [from, to]. Each: {event, day, endDay, start, end}. */
  function occurrences(ev, from, to) {
    const span = dayDiff(ev.startDay, ev.endDay);
    const out = [];
    const push = (day) => {
      if (ev.exdates.includes(day)) return;
      const endDay = addDays(day, span);
      if (endDay < from || day > to) return;
      out.push({
        event: ev, day, endDay,
        start: ev.allDay ? at(day) : at(day, ev.startTime),
        end: ev.allDay ? at(addDays(endDay, 1)) : at(endDay, ev.endTime),
      });
    };
    if (ev.repeat.freq === 'none') { push(ev.startDay); return out; }
    const until = ev.repeat.until && ev.repeat.until < to ? ev.repeat.until : to;
    let n = 0;
    // jump close to the range for day/week repeats; months/years are cheap to walk
    const unit = ev.repeat.freq === 'daily' ? 1 : ev.repeat.freq === 'weekly' ? 7 : 0;
    if (unit) n = Math.max(0, Math.floor((dayDiff(ev.startDay, from) - span) / (unit * ev.repeat.interval)));
    for (let guard = 0; guard < 5000; guard++, n++) {
      const day = nthStart(ev, n);
      if (day === null) continue;
      if (day > until) break;
      push(day);
    }
    return out;
  }

  function sortOcc(a, b) {
    if (a.event.allDay !== b.event.allDay) return a.event.allDay ? -1 : 1;
    return a.start - b.start || a.event.title.localeCompare(b.event.title);
  }

  /** Map dayKey -> sorted occurrences for every day in [from, to]. */
  function byDay(events, from, to) {
    const map = {};
    for (const ev of events) {
      for (const o of occurrences(ev, from, to)) {
        let d = o.day < from ? from : o.day;
        const last = o.endDay > to ? to : o.endDay;
        for (; d <= last; d = addDays(d, 1)) (map[d] = map[d] || []).push(o);
      }
    }
    for (const k in map) map[k].sort(sortOcc);
    return map;
  }

  // ---------- reminders ----------
  /** Human label for "minutes before". allDay reminders count back from the all-day reminder time. */
  function reminderLabel(min, allDay, allDayTime = '09:00') {
    if (allDay) {
      const when = new Date(at('2000-01-10', allDayTime).getTime() - min * 60000);
      const days = dayDiff(ymd(when), '2000-01-10'), t = hm(when);
      if (days === 0) return 'Am Tag um ' + t;
      if (days === 1) return '1 Tag vorher um ' + t;
      if (days % 7 === 0) return (days / 7 === 1 ? '1 Woche' : days / 7 + ' Wochen') + ' vorher um ' + t;
      return days + ' Tage vorher um ' + t;
    }
    if (min === 0) return 'Zum Beginn';
    const parts = [];
    let rest = min;
    const units = [[10080, 'Woche', 'Wochen'], [1440, 'Tag', 'Tage'], [60, 'Std.', 'Std.'], [1, 'Min.', 'Min.']];
    for (const [size, one, many] of units) {
      const k = Math.floor(rest / size);
      if (k) { parts.push(k + ' ' + (k === 1 ? one : many)); rest -= k * size; }
    }
    return parts.join(' ') + ' vorher';
  }

  /** Stable positive 31-bit id for a notification (Android needs int ids). */
  function notifId(eventId, day, min) {
    const s = eventId + '|' + day + '|' + min;
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 1) || 1;
  }

  /** Notifications due after `now` within `horizonDays`, soonest first, at most `max`. */
  function upcomingNotifications(events, now, opts = {}) {
    const horizonDays = opts.horizonDays || 90, max = opts.max || 400;
    const allDayTime = opts.allDayTime || '09:00';
    const catById = opts.categories || {};
    const from = addDays(ymd(now), -1), to = addDays(ymd(now), horizonDays + 30);
    const out = [];
    for (const ev of events) {
      if (!ev.reminders.length) continue;
      for (const o of occurrences(ev, from, to)) {
        const base = ev.allDay ? at(o.day, allDayTime) : o.start;
        for (const min of ev.reminders) {
          const when = new Date(base.getTime() - min * 60000);
          if (when <= now || when - now > horizonDays * 86400000) continue;
          const cat = catById[ev.categoryId];
          const time = ev.allDay ? 'Ganztägig' : hm(o.start) + ' – ' + hm(o.end);
          const dayLabel = o.day === ymd(when) ? 'Heute' : o.day === addDays(ymd(when), 1) ? 'Morgen' : formatDay(o.day, { short: true });
          out.push({
            id: notifId(ev.id, o.day, min), at: when, eventId: ev.id, day: o.day,
            title: (cat && cat.icon ? cat.icon + ' ' : '') + (ev.title || 'Termin'),
            body: dayLabel + ', ' + time + (ev.location ? ' · ' + ev.location : ''),
          });
        }
      }
    }
    out.sort((a, b) => a.at - b.at);
    return out.slice(0, max);
  }

  // ---------- labels ----------
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WD_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const WD_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  function formatDay(day, { short = false, year = false } = {}) {
    const d = parseDay(day);
    const wd = short ? WD_SHORT[d.getDay()] + '.' : WD_LONG[d.getDay()] + ',';
    return wd + ' ' + d.getDate() + '. ' + (short ? MONTHS[d.getMonth()].slice(0, 3) + (MONTHS[d.getMonth()].length > 3 ? '.' : '') : MONTHS[d.getMonth()]) + (year ? ' ' + d.getFullYear() : '');
  }

  function repeatLabel(r) {
    if (!r || r.freq === 'none') return 'Einmalig';
    const n = r.interval || 1;
    const names = { daily: ['Täglich', 'Tage'], weekly: ['Wöchentlich', 'Wochen'], monthly: ['Monatlich', 'Monate'], yearly: ['Jährlich', 'Jahre'] }[r.freq];
    return (n === 1 ? names[0] : 'Alle ' + n + ' ' + names[1]) + (r.until ? ' bis ' + formatDay(r.until, { short: true, year: true }) : '');
  }

  // ---------- German public holidays (nationwide) ----------
  function easter(y) { // Anonymous Gregorian algorithm
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return ymd(new Date(y, month - 1, day));
  }
  function holidays(y) {
    const e = easter(y);
    return {
      [y + '-01-01']: 'Neujahr', [addDays(e, -2)]: 'Karfreitag', [e]: 'Ostersonntag', [addDays(e, 1)]: 'Ostermontag',
      [y + '-05-01']: 'Tag der Arbeit', [addDays(e, 39)]: 'Christi Himmelfahrt', [addDays(e, 49)]: 'Pfingstsonntag',
      [addDays(e, 50)]: 'Pfingstmontag', [y + '-10-03']: 'Tag der Dt. Einheit', [y + '-12-24']: 'Heiligabend',
      [y + '-12-25']: '1. Weihnachtstag', [y + '-12-26']: '2. Weihnachtstag', [y + '-12-31']: 'Silvester',
    };
  }
  /** Days off work (red); Heiligabend, Silvester and the Sundays are shown but not red. */
  const RED_HOLIDAYS = new Set(['Neujahr', 'Karfreitag', 'Ostermontag', 'Tag der Arbeit', 'Christi Himmelfahrt', 'Pfingstmontag', 'Tag der Dt. Einheit', '1. Weihnachtstag', '2. Weihnachtstag']);

  // ---------- iCalendar ----------
  function icsUnescape(s) { return s.replace(/\\([nN,;\\])/g, (m, c) => (c === 'n' || c === 'N' ? '\n' : c)); }
  function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }

  function parseIcsDate(value, params) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
    if (!m) return null;
    const [, y, mo, d, h, mi, s, z] = m;
    if (h === undefined || /VALUE=DATE(?!-)/i.test(params)) return { day: y + '-' + mo + '-' + d, time: null };
    let date = new Date(+y, mo - 1, +d, +h, +mi, +(s || 0));
    if (z) date = new Date(Date.UTC(+y, mo - 1, +d, +h, +mi, +(s || 0)));
    return { day: ymd(date), time: hm(date) };
  }

  function parseDuration(v) { // -PT15M, -P1D, PT1H30M, -P1W
    const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim());
    if (!m) return null;
    const min = (+(m[2] || 0)) * 10080 + (+(m[3] || 0)) * 1440 + (+(m[4] || 0)) * 60 + (+(m[5] || 0)) + Math.round((+(m[6] || 0)) / 60);
    return m[1] === '-' ? min : -min;
  }

  /** Parses VEVENTs out of an .ics text. Returns normalized events (BYDAY rules are simplified to the base frequency). */
  function parseICS(text) { return parseICSFull(text).events; }

  /** Full parse: events plus our calendar-level extras (categories, settings) when the file comes from this app. */
  function parseICSFull(text) {
    const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
    const events = [];
    const categories = {};
    let settings = null, own = false;
    let cur = null, inAlarm = false;
    for (const line of lines) {
      const idx = line.indexOf(':');
      if (idx < 0) continue;
      const head = line.slice(0, idx), value = line.slice(idx + 1);
      const [name, ...pp] = head.split(';');
      const params = pp.join(';');
      const key = name.toUpperCase();
      if (key === 'BEGIN' && value.toUpperCase() === 'VEVENT') { cur = { reminders: [], exdates: [] }; continue; }
      if (!cur) {
        if (key === 'PRODID' && /Farbkalender/i.test(value)) own = true;
        else if (key === 'X-FARBKALENDER-RUBRIK') { try { const c = JSON.parse(icsUnescape(value)); if (c && c.id) categories[c.id] = c; } catch (e) { /* ignore */ } }
        else if (key === 'X-FARBKALENDER-EINSTELLUNGEN') { try { settings = JSON.parse(icsUnescape(value)); } catch (e) { /* ignore */ } }
        continue;
      }
      if (key === 'BEGIN' && value.toUpperCase() === 'VALARM') { inAlarm = true; continue; }
      if (key === 'END' && value.toUpperCase() === 'VALARM') { inAlarm = false; continue; }
      if (key === 'END' && value.toUpperCase() === 'VEVENT') { events.push(cur); cur = null; continue; }
      if (inAlarm) {
        if (key === 'TRIGGER' && !/VALUE=DATE-TIME/i.test(params)) {
          const min = parseDuration(value);
          if (min !== null) cur.reminders.push(min);
        }
        continue;
      }
      if (key === 'UID') cur.uid = icsUnescape(value);
      else if (key === 'SUMMARY') cur.title = icsUnescape(value);
      else if (key === 'LOCATION') cur.location = icsUnescape(value);
      else if (key === 'DESCRIPTION') cur.notes = icsUnescape(value);
      else if (key === 'DTSTART') cur.dtstart = parseIcsDate(value, params);
      else if (key === 'DTEND') cur.dtend = parseIcsDate(value, params);
      else if (key === 'DURATION') cur.duration = -parseDuration(value);
      else if (key === 'RRULE') cur.rrule = Object.fromEntries(value.split(';').map((p) => p.split('=')));
      else if (key === 'EXDATE') value.split(',').forEach((v) => { const d = parseIcsDate(v, params); if (d) cur.exdates.push(d.day); });
      else if (key === 'X-FARBKALENDER') { try { cur.extra = JSON.parse(icsUnescape(value)); } catch (e) { /* ignore */ } }
    }
    const out = [];
    for (const r of events) {
      if (!r.dtstart) continue;
      const allDay = !r.dtstart.time;
      const ev = { title: r.title || '', location: r.location || '', notes: r.notes || '', allDay, startDay: r.dtstart.day, reminders: r.reminders, exdates: r.exdates };
      if (allDay) {
        ev.endDay = r.dtend ? addDays(r.dtend.day, -1) : r.dtstart.day; // DTEND is exclusive for dates
      } else {
        ev.startTime = r.dtstart.time;
        if (r.dtend) { ev.endDay = r.dtend.day; ev.endTime = r.dtend.time || ev.startTime; } else {
          const end = new Date(at(ev.startDay, ev.startTime).getTime() + (r.duration || 60) * 60000);
          ev.endDay = ymd(end); ev.endTime = hm(end);
        }
      }
      if (r.rrule && r.rrule.FREQ) {
        const freq = r.rrule.FREQ.toLowerCase();
        ev.repeat = { freq: FREQS.includes(freq) ? freq : 'none', interval: +r.rrule.INTERVAL || 1, until: r.rrule.UNTIL ? (parseIcsDate(r.rrule.UNTIL, '') || {}).day || null : null };
        if (r.rrule.COUNT && ev.repeat.freq !== 'none') {
          const tmp = normalizeEvent(Object.assign({}, ev));
          let n = 0, seen = 0, last = ev.startDay;
          while (seen < +r.rrule.COUNT && n < 5000) { const d = nthStart(tmp, n++); if (d) { seen++; last = d; } }
          ev.repeat.until = last;
        }
      }
      if (r.uid && own) ev.id = r.uid.replace(/@farbkalender$/, '');
      if (r.extra) Object.assign(ev, { categoryId: r.extra.categoryId || null, color: r.extra.color || null, style: r.extra.style || {} });
      out.push(normalizeEvent(ev));
    }
    return { events: out, categories, settings, own };
  }

  /** Folds a content line at 75 octets without splitting UTF-8 characters (emoji stay intact). */
  function foldLine(l) {
    const enc = (ch) => { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; };
    let out = '', n = 0, max = 75;
    for (const ch of l) {
      const b = enc(ch);
      if (n + b > max) { out += '\r\n '; n = 1; max = 75; }
      out += ch; n += b;
    }
    return out;
  }

  /** Writes events as standard iCalendar. Our extras (categories, settings, styling) travel in X- properties,
   *  which other calendar apps ignore – so the file is both a normal calendar and a lossless backup. */
  function toICS(events, categories = {}, settings = null) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const d8 = (day) => day.replace(/-/g, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Farbkalender//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Farbkalender'];
    for (const c of Object.values(categories)) L.push('X-FARBKALENDER-RUBRIK:' + icsEscape(JSON.stringify(c)));
    if (settings) L.push('X-FARBKALENDER-EINSTELLUNGEN:' + icsEscape(JSON.stringify(settings)));
    for (const ev of events) {
      L.push('BEGIN:VEVENT', 'UID:' + icsEscape(String(ev.id).includes('@') ? ev.id : ev.id + '@farbkalender'), 'DTSTAMP:' + stamp, 'SUMMARY:' + icsEscape(ev.title));
      if (ev.allDay) L.push('DTSTART;VALUE=DATE:' + d8(ev.startDay), 'DTEND;VALUE=DATE:' + d8(addDays(ev.endDay, 1)));
      else L.push('DTSTART:' + d8(ev.startDay) + 'T' + ev.startTime.replace(':', '') + '00', 'DTEND:' + d8(ev.endDay) + 'T' + ev.endTime.replace(':', '') + '00');
      if (ev.location) L.push('LOCATION:' + icsEscape(ev.location));
      if (ev.notes) L.push('DESCRIPTION:' + icsEscape(ev.notes));
      const cat = categories[ev.categoryId];
      if (cat) L.push('CATEGORIES:' + icsEscape(cat.name));
      if (ev.repeat.freq !== 'none') L.push('RRULE:FREQ=' + ev.repeat.freq.toUpperCase() + (ev.repeat.interval > 1 ? ';INTERVAL=' + ev.repeat.interval : '') + (ev.repeat.until ? ';UNTIL=' + d8(ev.repeat.until) : ''));
      if (ev.exdates.length) L.push('EXDATE' + (ev.allDay ? ';VALUE=DATE:' + ev.exdates.map(d8).join(',') : ':' + ev.exdates.map((d) => d8(d) + 'T' + ev.startTime.replace(':', '') + '00').join(',')));
      L.push('X-FARBKALENDER:' + icsEscape(JSON.stringify({ categoryId: ev.categoryId, color: ev.color, style: ev.style })));
      for (const min of ev.reminders) {
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(ev.title), 'TRIGGER:' + (min <= 0 ? 'PT' + -min + 'M' : '-P' + (min % 1440 === 0 ? min / 1440 + 'D' : 'T' + min + 'M')), 'END:VALARM');
      }
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(foldLine).join('\r\n') + '\r\n';
  }

  return {
    pad, ymd, hm, parseDay, at, addDays, dayDiff, daysInMonth, weekday, monthGrid,
    uid, normalizeEvent, occurrences, byDay, sortOcc,
    reminderLabel, notifId, upcomingNotifications,
    MONTHS, WD_LONG, WD_SHORT, formatDay, repeatLabel,
    easter, holidays, RED_HOLIDAYS,
    parseICS, parseICSFull, toICS, parseDuration,
  };
});
