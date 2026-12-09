/* Farbkalender UI. Plain DOM, one delegated click handler; state lives in localStorage. */
(function () {
  'use strict';
  const K = window.KalCore, N = window.KalNotify;
  const STORE = 'farbkalender.v1';

  // ---------- constants ----------
  const PALETTE = ['#1E88E5', '#3949AB', '#5E35B1', '#8E24AA', '#D81B60', '#F06292', '#E53935', '#F4511E',
    '#FB8C00', '#FDD835', '#7CB342', '#43A047', '#26A69A', '#00ACC1', '#6D4C41', '#546E7A'];
  const TEXT_COLORS = ['#16181D', '#FFFFFF', '#1E88E5', '#3949AB', '#8E24AA', '#D81B60', '#E53935', '#F4511E', '#FB8C00', '#43A047', '#00897B', '#6D4C41'];
  const FONTS = {
    default: { label: 'Standard', css: 'var(--font)', scale: 1 },
    caveat: { label: 'Handschrift', css: "'Caveat',cursive", scale: 1.28 },
    dancing: { label: 'Schreibschrift', css: "'Dancing Script',cursive", scale: 1.18 },
    pacifico: { label: 'Verspielt', css: "'Pacifico',cursive", scale: 0.95 },
    playfair: { label: 'Elegant', css: "'Playfair Display',Georgia,serif", scale: 1.02 },
    comfortaa: { label: 'Rund', css: "'Comfortaa',sans-serif", scale: 0.95 },
    mono: { label: 'Schreibmaschine', css: "'Courier New',monospace", scale: 0.98 },
  };
  const EMOJIS = ('💼 🏠 🎂 🎉 🎁 🏃‍♀️ 🧘‍♀️ 🏋️‍♀️ 🚴‍♀️ 🏊‍♀️ ⚽ 🎾 🩺 💊 🦷 👩‍⚕️ 🏥 🧠 💆‍♀️ 💅 💇‍♀️ 🥂 🍷 ☕ 🍽️ 🍕 🧁 🎬 🎭 🎵 🎤 🎨 📚 ✏️ 🎓 💻 📞 📅 📌 ⭐ ❤️ 💕 💍 👶 👨‍👩‍👧 🐶 🐱 🌱 🌸 🌞 🌙 ✈️ 🚗 🚆 🏖️ ⛰️ 🏕️ 🧳 🛒 🧺 🧹 🔧 💶 🏦 📦 ✉️ 🛍️ 👗 🎮 📸 🙏 ⛪ 🎄 🎃 🐣 🔔 ⏰ ✅ ❗ 🔥 💡').split(' ');
  const DEFAULT_CATS = [
    { id: 'arbeit', name: 'Arbeit', icon: '💼', color: '#1E88E5' },
    { id: 'privat', name: 'Privat', icon: '🏠', color: '#43A047' },
    { id: 'geburtstag', name: 'Geburtstag', icon: '🎂', color: '#D81B60' },
    { id: 'sport', name: 'Sport', icon: '🏃‍♀️', color: '#FB8C00' },
    { id: 'gesundheit', name: 'Gesundheit', icon: '🩺', color: '#E53935' },
    { id: 'freunde', name: 'Freunde', icon: '🥂', color: '#8E24AA' },
    { id: 'reise', name: 'Reise', icon: '✈️', color: '#00ACC1' },
    { id: 'erledigen', name: 'Erledigungen', icon: '🛒', color: '#6D4C41' },
  ];
  const PRESETS_TIMED = [0, 5, 10, 15, 30, 60, 120, 180, 1440, 2880, 10080];
  const PRESETS_ALLDAY = [0, 1440, 2880, 4320, 10080, 20160, -180];
  const ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 9.5h17"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  };

  // ---------- state ----------
  const S = load();
  const today = () => K.ymd(new Date());
  const ui = { view: 'month', y: new Date().getFullYear(), m: new Date().getMonth(), sel: today(), agendaDays: 90 };

  function load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* fresh start */ }
    d = d || {};
    return {
      events: (d.events || []).map(K.normalizeEvent),
      categories: d.categories || DEFAULT_CATS.map((c) => Object.assign({}, c)),
      settings: Object.assign({ weekStartsMonday: true, holidays: true, allDayTime: '09:00', defaultReminders: [15], defaultAllDayReminders: [1440], askedNotify: false }, d.settings),
    };
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage unavailable: keep working in memory */ }
    scheduleSync();
    scheduleBackup();
  }
  let syncT = null;
  function scheduleSync() {
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      const list = K.upcomingNotifications(S.events, new Date(), { allDayTime: S.settings.allDayTime, categories: catMap() });
      N.sync(list).catch((e) => console.warn('sync', e));
    }, 400);
  }
  const catMap = () => Object.fromEntries(S.categories.map((c) => [c.id, c]));
  const catOf = (ev) => S.categories.find((c) => c.id === ev.categoryId) || null;
  const colorOf = (ev) => ev.color || (catOf(ev) || {}).color || '#2F7CF6';
  const iconOf = (ev) => (catOf(ev) || {}).icon || '';

  // ---------- helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const $ = (sel, root = document) => root.querySelector(sel);
  function textStyle(st, base = 1) {
    const f = FONTS[st.font] || FONTS.default;
    return `font-family:${f.css};font-size:${(base * f.scale * (st.big ? 1.25 : 1)).toFixed(3)}em;` +
      (st.bold ? 'font-weight:700;' : '') + (st.italic ? 'font-style:italic;' : '') +
      (st.underline ? 'text-decoration:underline;' : '') + (st.textColor ? `--tc:${st.textColor};color:var(--tc-fix,var(--tc));` : '');
  }
  /** Class that keeps very dark/very light text colours readable in dark/light mode. */
  function tcClass(st) {
    if (!st.textColor || !/^#[0-9a-f]{6}$/i.test(st.textColor)) return '';
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(st.textColor.slice(i, i + 2), 16) / 255);
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return l < 0.22 ? 'tc-dark' : l > 0.85 ? 'tc-light' : '';
  }
  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg; document.body.append(t);
    setTimeout(() => t.remove(), 2600);
  }
  function holidayOf(day) {
    if (!S.settings.holidays) return null;
    const name = K.holidays(+day.slice(0, 4))[day];
    return name ? { name, red: K.RED_HOLIDAYS.has(name) } : null;
  }
  function nextHour() { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); return d; }

  // ---------- main view ----------
  const app = $('#app');
  function render() {
    const sel = K.parseDay(ui.sel);
    const title = ui.view === 'month'
      ? `${K.MONTHS[ui.m]}<small>${ui.y}</small>`
      : `Termine<small>ab heute</small>`;
    app.innerHTML = `
      <header class="top">
        <button class="title" data-act="pick-month" aria-label="Monat wählen">${title}</button>
        <button class="icon-btn today-btn" data-act="today" aria-label="Heute">${ICON.cal}<span>${new Date().getDate()}</span></button>
        <button class="icon-btn" data-act="search" aria-label="Suchen">${ICON.search}</button>
        <button class="icon-btn" data-act="settings" aria-label="Einstellungen">${ICON.gear}</button>
      </header>
      <div class="tabs" role="tablist">
        <button class="tab" role="tab" data-act="view" data-v="month" aria-selected="${ui.view === 'month'}">Monat</button>
        <button class="tab" role="tab" data-act="view" data-v="list" aria-selected="${ui.view === 'list'}">Liste</button>
      </div>
      ${ui.update ? `<a class="update-bar" href="${APK_URL}" target="_blank" rel="noopener">✨ Neue Version ${esc(ui.update)} – jetzt laden</a>` : ''}
      ${ui.setupWarn ? '<button class="bk-bar warn" data-act="setup"><span>⚠️ Erinnerungen sind gerade nicht ganz eingerichtet</span><span class="chev" aria-hidden="true">›</span></button>' : backupBarHtml()}
      ${ui.view === 'month' ? monthHtml() + dayPanelHtml(ui.sel) : agendaHtml()}
      <button class="fab" data-act="new" aria-label="Neuer Termin">${ICON.plus}</button>`;
    void sel;
  }

  function monthHtml() {
    const weeks = K.monthGrid(ui.y, ui.m, S.settings.weekStartsMonday);
    const from = weeks[0][0], to = weeks.at(-1)[6];
    const map = K.byDay(S.events, from, to);
    const cellH = Math.round(Math.min(54, Math.max(44, (window.innerHeight * 0.42) / weeks.length)));
    const wdOrder = S.settings.weekStartsMonday ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
    const t = today();
    let html = `<div class="wd">${wdOrder.map((d) => `<div class="${d === 0 ? 'we' : ''}">${K.WD_SHORT[d]}</div>`).join('')}</div>`;
    html += `<div class="month" id="month" style="--cell-h:${cellH}px">`;
    for (const w of weeks) {
      for (const day of w) {
        const d = K.parseDay(day), occ = map[day] || [], hol = holidayOf(day);
        const cls = ['cell', d.getMonth() !== ui.m && 'out', d.getDay() === 0 && 'sun', hol && hol.red && 'red', day === t && 'today', day === ui.sel && 'sel'].filter(Boolean).join(' ');
        let inner = `<span class="num">${d.getDate()}</span>`;
        // calm month: one coloured dot per appointment (max 4, then a small +)
        if (occ.length) {
          inner += `<span class="dots">${occ.slice(0, 4).map((o) => `<i style="background:${colorOf(o.event)}"></i>`).join('')}${occ.length > 4 ? '<b>+</b>' : ''}</span>`;
        }
        const label = K.formatDay(day) + (occ.length ? `, ${occ.length} Termin${occ.length > 1 ? 'e' : ''}` : '') + (hol ? ', ' + hol.name : '');
        html += `<button class="${cls}" data-act="day" data-day="${day}" aria-label="${esc(label)}">${inner}</button>`;
      }
    }
    return html + '</div>';
  }

  function cardHtml(o, opts = {}) {
    const ev = o.event, c = colorOf(ev), cat = catOf(ev);
    let time;
    if (ev.allDay) time = 'Ganztägig';
    else if (o.day === o.endDay) time = `${K.hm(o.start)} – ${K.hm(o.end)}`;
    else time = `${K.formatDay(o.day, { short: true })} ${K.hm(o.start)} – ${K.formatDay(o.endDay, { short: true })} ${K.hm(o.end)}`;
    if (ev.allDay && o.day !== o.endDay) time = `${K.formatDay(o.day, { short: true })} – ${K.formatDay(o.endDay, { short: true })}`;
    const meta = [time, ev.location && '📍 ' + esc(ev.location), ev.repeat.freq !== 'none' && '↻ ' + K.repeatLabel(ev.repeat), cat && !opts.noCat && esc(cat.name)].filter(Boolean);
    const icon = cat ? cat.icon : '🗓️';
    return `<button class="card" style="--c:${c};background:${c}1f" data-act="${opts.preview ? '' : 'edit'}" data-id="${ev.id}" data-day="${o.day}">
      <span class="ic" aria-hidden="true">${icon}</span>
      <span class="body"><span class="t ${tcClass(ev.style)}" style="${textStyle(ev.style)}">${esc(ev.title || 'Neuer Termin')}</span>
      <span class="meta">${meta.map((m) => `<span>${m}</span>`).join('')}</span></span>
      ${ev.reminders.length ? `<span class="bell" aria-label="${ev.reminders.length} Erinnerungen">🔔${ev.reminders.length}</span>` : ''}
    </button>`;
  }

  function dayPanelHtml(day) {
    const occ = K.byDay(S.events, day, day)[day] || [];
    const hol = holidayOf(day);
    return `<section class="daypanel" aria-label="Termine am ${esc(K.formatDay(day))}">
      <div class="dayhead"><h2>${K.formatDay(day)}${day === today() ? ' · Heute' : ''}</h2>${hol ? `<span class="hol ${hol.red ? '' : 'soft'}">${esc(hol.name)}</span>` : ''}</div>
      ${occ.length ? occ.map((o) => cardHtml(o)).join('') : `<div class="empty">Keine Termine. Tippe auf <b>+</b>, um einen anzulegen.</div>`}
    </section>`;
  }

  function agendaHtml() {
    const from = today(), to = K.addDays(from, ui.agendaDays);
    const map = K.byDay(S.events, from, to);
    const days = Object.keys(map).sort();
    let html = '<section class="daypanel" style="border-top:0;margin-top:0">';
    if (!days.length) html += '<div class="empty">Keine anstehenden Termine.</div>';
    for (const d of days) {
      const hol = holidayOf(d);
      html += `<div class="agenda-day ${d === from ? 'today' : ''}">${d === from ? 'Heute · ' : ''}${K.formatDay(d, { year: d.slice(0, 4) !== from.slice(0, 4) })}${hol ? ' · ' + esc(hol.name) : ''}</div>`;
      html += map[d].map((o) => cardHtml(o)).join('');
    }
    html += `<button class="btn ghost wide" data-act="more-agenda">Weitere ${90} Tage laden</button></section>`;
    return html;
  }

  // ---------- sheets ----------
  const stack = [];
  function openSheet(build, { full = false, label = '' } = {}) {
    const bd = document.createElement('div');
    bd.className = 'backdrop';
    bd.innerHTML = `<div class="sheet ${full ? 'full' : ''}" role="dialog" aria-modal="true" aria-label="${esc(label)}"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeSheet(); });
    document.body.append(bd);
    const entry = { bd, build, sheet: bd.firstChild };
    stack.push(entry);
    try { history.pushState({ sheet: stack.length }, ''); } catch (e) { useHistory = false; }
    refreshSheet(entry);
    return entry;
  }
  function refreshSheet(entry = stack.at(-1)) {
    if (!entry) return;
    const body = entry.sheet.querySelector('.sheet-body');
    const top = body ? body.scrollTop : 0;
    entry.sheet.innerHTML = entry.build();
    const nb = entry.sheet.querySelector('.sheet-body');
    if (nb) nb.scrollTop = top;
  }
  let useHistory = true; // the back button closes sheets; without history (sandboxed frames) we close directly
  function closeSheet(after, n = 1) {
    if (!stack.length) { if (after) after(); return; }
    if (after) stack.at(-1).after = after;
    if (useHistory) history.go(-n); else popTo(stack.length - n);
  }
  window.addEventListener('popstate', (ev) => popTo((ev.state && ev.state.sheet) || 0));
  function popTo(keep) {
    while (stack.length > keep) {
      const e = stack.pop();
      e.bd.remove();
      if (e.onClose) e.onClose();
      if (e.after) e.after();
    }
  }
  const head = (title, right = '') => `<div class="sheet-head"><button class="icon-btn" data-act="close" aria-label="Schließen">${ICON.close}</button><h3>${title}</h3>${right}</div>`;

  // ---------- event editor ----------
  let draft = null, draftIsNew = false, draftDay = null;

  function openEditor(id, day) {
    const ev = S.events.find((e) => e.id === id);
    if (!ev) return;
    draft = JSON.parse(JSON.stringify(ev)); draftIsNew = false; draftDay = day || ev.startDay;
    const entry = openSheet(editorHtml, { full: true, label: 'Termin bearbeiten' });
    entry.onClose = () => { draft = null; };
    const pill = entry.sheet.querySelector('.scroller [aria-pressed=true]');
    if (pill) pill.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function openNew(day) {
    day = day || ui.sel;
    const nh = nextHour();
    const start = day === today() && nh.getDate() === new Date().getDate() ? K.hm(nh) : '09:00';
    const [h, m] = start.split(':').map(Number);
    draft = K.normalizeEvent({ startDay: day, endDay: day, startTime: start, endTime: K.pad(Math.min(23, h + 1)) + ':' + K.pad(h === 23 ? 59 : m),
      reminders: S.settings.defaultReminders.slice(), categoryId: null });
    draftIsNew = true; draftDay = day;
    openSheet(editorHtml, { full: true, label: 'Neuer Termin' }).onClose = () => { draft = null; };
  }

  function editorHtml() {
    const d = draft, st = d.style;
    const c = colorOf(d), cat = catOf(d);
    const presets = (d.allDay ? PRESETS_ALLDAY : PRESETS_TIMED).filter((p) => !d.reminders.includes(p));
    const catPills = S.categories.map((c) => `<button class="pill" style="--c:${c.color}" data-act="d-cat" data-id="${c.id}" aria-pressed="${d.categoryId === c.id}">${c.icon} ${esc(c.name)}</button>`).join('');
    return head(draftIsNew ? 'Neuer Termin' : 'Termin bearbeiten', `<button class="btn primary" data-act="d-save">Speichern</button>`) + `
    <div class="sheet-body">
      <div class="title-sec" style="--c:${c};background:${c}1f">
        <span class="ic" aria-hidden="true">${cat ? cat.icon : '🗓️'}</span>
        <input class="field title-input ${tcClass(st)}" id="d-title" placeholder="Titel" value="${esc(d.title)}" style="${textStyle(st)}" autocomplete="off" enterkeyhint="done" aria-label="Titel">
      </div>

      <div class="sec"><h4>Rubrik</h4><div class="scroller">
        <button class="pill" data-act="d-cat" data-id="" aria-pressed="${!d.categoryId}">Ohne</button>${catPills}
        <button class="pill" data-act="cat-new" style="color:var(--accent)">＋ Neue Rubrik</button></div></div>

      <div class="sec">
        <div class="row"><label for="d-allday" class="lab">Ganztägig</label><input type="checkbox" class="switch" id="d-allday" ${d.allDay ? 'checked' : ''}></div>
        <div class="row dt"><span class="lab">Beginn</span><input type="date" id="d-sd" value="${d.startDay}" aria-label="Startdatum">${d.allDay ? '' : `<input type="time" id="d-st" value="${d.startTime}" aria-label="Startzeit">`}</div>
        <div class="row dt"><span class="lab">Ende</span><input type="date" id="d-ed" value="${d.endDay}" aria-label="Enddatum">${d.allDay ? '' : `<input type="time" id="d-et" value="${d.endTime}" aria-label="Endzeit">`}</div>
        <div class="row"><label for="d-freq" class="lab">Wiederholen</label>
          <select id="d-freq">${[['none', 'Nie'], ['daily', 'Täglich'], ['weekly', 'Wöchentlich'], ['monthly', 'Monatlich'], ['yearly', 'Jährlich']].map(([v, l]) => `<option value="${v}" ${d.repeat.freq === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${d.repeat.freq === 'none' ? '' : `
        <div class="row"><label for="d-int" class="lab">Alle</label><input type="number" id="d-int" min="1" max="99" value="${d.repeat.interval}"><span>${{ daily: 'Tage', weekly: 'Wochen', monthly: 'Monate', yearly: 'Jahre' }[d.repeat.freq]}</span></div>
        <div class="row"><label for="d-until" class="lab">Endet am</label><input type="date" id="d-until" value="${d.repeat.until || ''}">${d.repeat.until ? '<button class="btn danger" data-act="d-until-clear">Nie</button>' : ''}</div>`}
        <input class="field" id="d-loc" placeholder="📍 Ort" value="${esc(d.location)}" autocomplete="off" aria-label="Ort">
      </div>

      <div class="sec"><h4>Erinnerungen</h4>
        ${remEditorHtml(d.reminders, d.allDay, 'draft', presets)}
      </div>

      <div class="sec"><h4>Farbe</h4><div class="swatches">
        <button class="sw none" data-act="d-color" data-c="" aria-pressed="${!d.color}" aria-label="Farbe der Rubrik" style="--c:${(catOf(d) || {}).color || '#2F7CF6'}">Rubrik</button>
        ${PALETTE.map((c) => `<button class="sw" style="--c:${c}" data-act="d-color" data-c="${c}" aria-pressed="${d.color === c}" aria-label="Farbe ${c}"></button>`).join('')}
        <label class="sw custom" aria-label="Eigene Farbe"><input type="color" id="d-color-custom" value="${d.color || '#2F7CF6'}"></label>
      </div>
        <h4>Schrift</h4>
        <div class="fonts">${Object.entries(FONTS).map(([k, f]) => `<button class="fontbtn" data-act="d-font" data-f="${k}" aria-pressed="${st.font === k}" style="font-family:${f.css};font-size:${17 * f.scale}px">${esc(d.title || 'Termin')}<small>${f.label}</small></button>`).join('')}</div>
        <div class="toggles">
          <button class="tgl" data-act="d-st" data-k="bold" aria-pressed="${st.bold}" aria-label="Fett"><b>F</b></button>
          <button class="tgl" data-act="d-st" data-k="italic" aria-pressed="${st.italic}" aria-label="Kursiv"><i>K</i></button>
          <button class="tgl" data-act="d-st" data-k="underline" aria-pressed="${st.underline}" aria-label="Unterstrichen"><u>U</u></button>
          <button class="tgl" data-act="d-st" data-k="big" aria-pressed="${st.big}" aria-label="Größer">A+</button>
        </div>
        <h4>Textfarbe</h4><div class="swatches">
          <button class="sw none" data-act="d-tc" data-c="" aria-pressed="${!st.textColor}" aria-label="Automatisch">Auto</button>
          ${TEXT_COLORS.map((c) => `<button class="sw" style="--c:${c}" data-act="d-tc" data-c="${c}" aria-pressed="${st.textColor === c}" aria-label="Textfarbe ${c}"></button>`).join('')}
          <label class="sw custom" aria-label="Eigene Textfarbe"><input type="color" id="d-tc-custom" value="${st.textColor || '#16181D'}"></label>
        </div>
      </div>

      <div class="sec"><textarea class="field" id="d-notes" placeholder="Notizen" rows="2" aria-label="Notizen">${esc(d.notes)}</textarea></div>
      ${draftIsNew ? '' : `<div class="pair"><button class="btn ghost" data-act="d-dup">Duplizieren</button><button class="btn danger" data-act="d-del">Löschen</button></div>`}
    </div>`;
  }

  /** Reminder chips + add controls; `target` is 'draft', 'def' or 'defAllDay'. */
  function remEditorHtml(list, allDay, target, presets) {
    presets = presets || (allDay ? PRESETS_ALLDAY : PRESETS_TIMED).filter((p) => !list.includes(p));
    const chips = list.map((m) => `<span class="rem">${K.reminderLabel(m, allDay, S.settings.allDayTime)}<button data-act="rem-del" data-t="${target}" data-m="${m}" aria-label="Erinnerung entfernen">×</button></span>`).join('');
    return `<div class="rem-list">${chips || '<span class="hint" style="padding:4px 0">Keine Erinnerung</span>'}</div>
      <div class="rem-add">
        <select data-rem-preset="${target}" aria-label="Erinnerung hinzufügen"><option value="">＋ Erinnerung hinzufügen…</option>
          ${presets.map((p) => `<option value="${p}">${K.reminderLabel(p, allDay, S.settings.allDayTime)}</option>`).join('')}<option value="custom">Eigene Zeit …</option></select>
      </div>
      <div class="rem-add" ${ui.remCustom === target ? '' : 'hidden'}>
        <input type="number" min="0" max="999" value="${allDay ? 1 : 45}" data-rem-n="${target}" aria-label="Anzahl">
        ${allDay ? `<span>Tage vorher um</span><input type="time" value="${S.settings.allDayTime}" data-rem-time="${target}" aria-label="Uhrzeit">`
          : `<select data-rem-u="${target}" aria-label="Einheit"><option value="1">Minuten</option><option value="60">Stunden</option><option value="1440">Tage</option><option value="10080">Wochen</option></select><span>vorher</span>`}
        <button class="btn ghost" data-act="rem-custom" data-t="${target}">Hinzufügen</button>
      </div>`;
  }

  function remTarget(t) {
    if (t === 'draft') return { list: draft.reminders, allDay: draft.allDay };
    if (t === 'def') return { list: S.settings.defaultReminders, allDay: false };
    return { list: S.settings.defaultAllDayReminders, allDay: true };
  }
  function addReminder(t, min) {
    const r = remTarget(t);
    if (!Number.isFinite(min) || min < (r.allDay ? -1439 : 0)) { toast('Erinnerung muss vor dem Beginn liegen'); return; }
    if (!r.list.includes(min)) { r.list.push(min); r.list.sort((a, b) => a - b); }
    if (t !== 'draft') save();
    refreshSheet();
  }

  function saveDraft() {
    const ev = K.normalizeEvent(draft);
    if (!ev.title.trim()) ev.title = 'Termin';
    ev.updated = Date.now();
    const i = S.events.findIndex((e) => e.id === ev.id);
    if (i >= 0) S.events[i] = ev; else S.events.push(ev);
    save();
    ui.sel = draftIsNew ? ev.startDay : ui.sel;
    if (draftIsNew) { ui.y = +ev.startDay.slice(0, 4); ui.m = +ev.startDay.slice(5, 7) - 1; }
    closeSheet(render);
    toast(ev.reminders.length ? `Gespeichert · ${ev.reminders.length} Erinnerung${ev.reminders.length > 1 ? 'en' : ''}` : 'Gespeichert');
    maybeAskNotify();
  }

  function deleteDraft() {
    const ev = S.events.find((e) => e.id === draft.id);
    if (!ev) return;
    const removeAll = () => { S.events = S.events.filter((e) => e.id !== ev.id); };
    if (ev.repeat.freq === 'none') {
      openSheet(() => head('Termin löschen?') + `<div class="sheet-body">
        <button class="choice" data-act="del-all" style="color:var(--red)">Löschen</button>
        <button class="choice" data-act="close">Abbrechen</button></div>`);
    } else {
      openSheet(() => head('Wiederholenden Termin löschen') + `<div class="sheet-body">
        <button class="choice" data-act="del-one">Nur diesen Termin (${K.formatDay(draftDay, { short: true, year: true })})</button>
        <button class="choice" data-act="del-future">Diesen und alle folgenden</button>
        <button class="choice" data-act="del-all" style="color:var(--red)">Alle Termine der Serie</button></div>`);
    }
    deleteDraft.apply = (mode) => {
      if (mode === 'one') ev.exdates.push(draftDay);
      else if (mode === 'future' && draftDay > ev.startDay) ev.repeat.until = K.addDays(draftDay, -1);
      else removeAll();
      save();
      // close the choice sheet and the editor
      stack.at(-2).after = render;
      closeSheet(null, 2);
      toast('Gelöscht');
    };
  }

  // ---------- category editor ----------
  let catDraft = null;
  function openCat(id, fromEditor) {
    const c = S.categories.find((x) => x.id === id);
    catDraft = c ? Object.assign({}, c) : { id: null, name: '', icon: '⭐', color: PALETTE[S.categories.length % PALETTE.length] };
    catDraft.fromEditor = !!fromEditor;
    openSheet(catHtml, { full: true, label: 'Rubrik' });
  }
  function catHtml() {
    const c = catDraft;
    return head(c.id ? 'Rubrik bearbeiten' : 'Neue Rubrik', '<button class="btn primary" data-act="cat-save">Speichern</button>') + `<div class="sheet-body">
      <div class="sec"><div class="row" style="border:0"><span class="cat-dot" style="--c:${c.color}">${c.icon}</span>
        <input class="field" id="c-name" placeholder="Name der Rubrik" value="${esc(c.name)}" autocomplete="off"></div></div>
      <div class="sec"><h4>Farbe</h4><div class="swatches">
        ${PALETTE.map((p) => `<button class="sw" style="--c:${p}" data-act="c-color" data-c="${p}" aria-pressed="${c.color === p}" aria-label="Farbe ${p}"></button>`).join('')}
        <label class="sw custom" aria-label="Eigene Farbe"><input type="color" id="c-color-custom" value="${c.color}"></label></div></div>
      <div class="sec"><h4>Icon</h4>
        <div class="emojis">${EMOJIS.map((e) => `<button data-act="c-icon" data-e="${e}" aria-pressed="${c.icon === e}">${e}</button>`).join('')}</div>
        <div class="row"><label for="c-icon-own" class="lab">Eigenes Emoji</label><input id="c-icon-own" class="field" style="width:90px;text-align:center;font-size:22px" maxlength="8" placeholder="🙂" value=""></div>
      </div>
      ${c.id ? '<button class="btn danger wide" data-act="cat-del">Rubrik löschen</button>' : ''}
    </div>`;
  }

  // ---------- settings ----------
  async function openSettings() {
    const st = await setupState();
    const entry = openSheet(() => settingsHtml(st), { full: true, label: 'Einstellungen' });
    entry.refreshState = async () => { Object.assign(st, await setupState()); refreshSheet(entry); };
  }
  function settingsHtml(st) {
    const s = S.settings, ok = setupOk(st);
    return head('Einstellungen') + `<div class="sheet-body">
      <button class="setup-row ${ok ? 'ok' : ''}" data-act="setup"><span aria-hidden="true">${ok ? '✅' : '⚠️'}</span><span class="lab">${ok ? 'Erinnerungen sind eingerichtet' : 'Erinnerungen einrichten'}</span><span class="chev" aria-hidden="true">›</span></button>

      <div class="sec"><h4>Rubriken</h4>
        ${S.categories.map((c) => `<button class="cat-row" data-act="cat-edit" data-id="${c.id}"><span class="cat-dot" style="--c:${c.color}">${c.icon}</span><span style="flex:1">${esc(c.name)}</span><span style="width:12px;height:12px;border-radius:6px;background:${c.color}"></span></button>`).join('')}
        <button class="cat-row" data-act="cat-new" style="color:var(--accent)"><span class="cat-dot" style="--c:#2F7CF6">＋</span>Neue Rubrik</button>
      </div>

      <div class="sec"><h4>Erinnerungen für neue Termine</h4>${remEditorHtml(s.defaultReminders, false, 'def')}</div>
      <div class="sec"><h4>… für ganztägige Termine</h4>${remEditorHtml(s.defaultAllDayReminders, true, 'defAllDay')}
        <div class="row"><label for="s-adt" class="lab">Uhrzeit für ganztägige Termine</label><input type="time" id="s-adt" value="${s.allDayTime}"></div></div>

      <div class="sec"><h4>Ansicht</h4>
        <div class="row"><label for="s-mon" class="lab">Woche beginnt am Montag</label><input type="checkbox" class="switch" id="s-mon" ${s.weekStartsMonday ? 'checked' : ''}></div>
        <div class="row"><label for="s-hol" class="lab">Feiertage anzeigen</label><input type="checkbox" class="switch" id="s-hol" ${s.holidays ? 'checked' : ''}></div>
      </div>

      <div class="sec"><h4>Sicherung · ${S.events.length} Termin${S.events.length === 1 ? '' : 'e'}</h4>
        <p class="hint">Eine normale Kalenderdatei (.ics) mit allem drin: Termine, Farben, Schriften, Rubriken, Einstellungen.</p>
        ${FS() ? `<div class="row"><span class="lab">Automatisch in <b>Dokumente/Farbkalender</b></span><span>${bk.autoErr ? '⚠️ ging nicht' : bk.lastAuto ? '✅ ' + when(bk.lastAuto) : '–'}</span><button class="btn ghost" data-act="bk-now">Jetzt</button></div>` : ''}
        <div class="row"><span class="lab">Sicherung verschicken<br><small>zuletzt: ${when(bk.lastShared)}</small></span><button class="btn primary" data-act="bk-share">Teilen</button></div>
        <div class="row"><span class="lab">Sicherung oder Kalender laden (.ics)</span><label class="btn ghost" style="cursor:pointer">Importieren<input type="file" id="s-import" class="sr" accept=".ics,.json,text/calendar,application/json,*/*"></label></div>
        <p class="hint">Auch Termine aus dem Xiaomi- oder Google-Kalender (.ics) lassen sich so übernehmen.</p>
      </div>
      <button class="btn ghost wide" data-act="feedback">💬 Feedback senden</button>
      <p class="hint foot">Farbkalender ${esc(window.APP_VERSION || 'dev')} · ${ui.update
        ? `<a href="${APK_URL}" target="_blank" rel="noopener">Version ${esc(ui.update)} laden</a>`
        : '<button class="link" data-act="check-update">Nach Update suchen</button>'}</p>
    </div>`;
  }

  async function saveFile(name, text, mime) {
    const cap = window.Capacitor;
    if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins.Filesystem) {
      const r = await cap.Plugins.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
      await cap.Plugins.Share.share({ title: name, url: r.uri, dialogTitle: 'Speichern oder teilen' });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime }));
    a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /** Imports a .ics (own backup or foreign calendar) or an old JSON backup. Returns the number of events taken over. */
  function importText(name, text) {
    let n = 0;
    const upsertCat = (c) => { const i = S.categories.findIndex((x) => x.id === c.id); if (i >= 0) S.categories[i] = c; else S.categories.push(c); };
    const upsertEv = (ev) => { const i = S.events.findIndex((x) => x.id === ev.id); if (i >= 0) S.events[i] = ev; else S.events.push(ev); n++; };
    if (/^\s*\{/.test(text)) { // JSON backups of older versions
      const d = JSON.parse(text);
      (d.categories || []).forEach(upsertCat);
      (d.events || []).map(K.normalizeEvent).forEach(upsertEv);
      if (d.settings) Object.assign(S.settings, d.settings);
    } else {
      const full = K.parseICSFull(text);
      if (full.own) { // our own backup: restore everything exactly
        Object.values(full.categories).forEach(upsertCat);
        full.events.forEach(upsertEv);
        if (full.settings) { const { setupDone, autostartDone, askedNotify, ...rest } = full.settings; void setupDone, autostartDone, askedNotify; Object.assign(S.settings, rest); }
      } else {
        const key = (e) => [e.title, e.startDay, e.allDay ? '' : e.startTime].join('|');
        const have = new Set(S.events.map(key));
        for (const ev of full.events) {
          if (have.has(key(ev))) continue;
          if (!ev.reminders.length) ev.reminders = (ev.allDay ? S.settings.defaultAllDayReminders : S.settings.defaultReminders).slice();
          S.events.push(ev); have.add(key(ev)); n++;
        }
      }
    }
    save();
    return n;
  }

  // ---------- backup ----------
  // The backup is a normal .ics calendar file (any calendar app can import it). Categories, settings and
  // styling ride along in X-FARBKALENDER properties, so re-importing it here restores everything exactly.
  const BK_KEY = 'farbkalender.backup';
  const BK_DIR = 'Farbkalender', BK_FILE = 'farbkalender-sicherung.ics', BK_KEEP = 10;
  const bk = (() => { try { return JSON.parse(localStorage.getItem(BK_KEY)) || {}; } catch (e) { return {}; } })();
  if (!bk.since) bk.since = Date.now();
  const saveBk = () => { try { localStorage.setItem(BK_KEY, JSON.stringify(bk)); } catch (e) { /* ignore */ } };
  saveBk();
  const FS = () => (N.isNative() && window.Capacitor.Plugins.Filesystem) || null;
  function backupText() {
    const { askedNotify, setupDone, autostartDone, ...settings } = S.settings; void askedNotify, setupDone, autostartDone; // per phone
    return K.toICS(S.events, catMap(), settings);
  }
  const backupName = () => `farbkalender-sicherung-${today()}.ics`;
  let bkT = null;
  function scheduleBackup() { if (FS()) { clearTimeout(bkT); bkT = setTimeout(autoBackup, 2500); } }
  /** Writes Dokumente/Farbkalender/farbkalender-sicherung.ics (+ one dated copy per day, the last BK_KEEP kept). */
  async function autoBackup() {
    const fs = FS();
    if (!fs || !S.events.length) return;
    clearTimeout(bkT);
    const data = backupText();
    const write = (path) => fs.writeFile({ path, data, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
    try {
      try { await write(`${BK_DIR}/${bk.file || BK_FILE}`); } catch (e) {
        // After a reinstall Android no longer lets us overwrite the old file: continue in a new one.
        bk.file = `farbkalender-sicherung-${today()}-${Date.now() % 100000}.ics`;
        await write(`${BK_DIR}/${bk.file}`);
      }
      if (bk.lastSnap !== today()) {
        try {
          await write(`${BK_DIR}/Verlauf/${backupName()}`);
          bk.lastSnap = today();
          const files = ((await fs.readdir({ path: `${BK_DIR}/Verlauf`, directory: 'DOCUMENTS' })).files || [])
            .map((f) => (typeof f === 'string' ? f : f.name)).filter((f) => /^farbkalender-sicherung-\d{4}-\d{2}-\d{2}\.ics$/.test(f)).sort();
          for (const f of files.slice(0, -BK_KEEP)) await fs.deleteFile({ path: `${BK_DIR}/Verlauf/${f}`, directory: 'DOCUMENTS' }).catch(() => {});
        } catch (e) { /* the daily copy is a bonus */ }
      }
      bk.lastAuto = Date.now(); bk.autoErr = null;
    } catch (e) { bk.autoErr = String((e && e.message) || e).slice(0, 120); }
    saveBk();
  }
  /** On a fresh install: look for the automatic backup left behind by an earlier installation. */
  async function findOldBackup() {
    const fs = FS();
    if (!fs || S.events.length) return;
    try {
      const r = await fs.readFile({ path: `${BK_DIR}/${BK_FILE}`, directory: 'DOCUMENTS', encoding: 'utf8' });
      const text = typeof r.data === 'string' ? r.data : await r.data.text();
      const full = K.parseICSFull(text);
      if (full.own && full.events.length) { ui.found = { text, count: full.events.length }; render(); }
    } catch (e) { /* not there or not readable (Android 11+ after reinstall) -> the banner offers the file picker */ }
  }
  async function shareBackup() {
    await saveFile(backupName(), backupText(), 'text/calendar');
    bk.lastShared = Date.now(); bk.snooze = null; saveBk();
  }
  const DAY = 864e5;
  /** Banner on the main screen: restore offer on an empty calendar, otherwise a monthly reminder to send a copy away. */
  function backupBarHtml() {
    if (!S.events.length && !bk.noRestore) {
      return ui.found
        ? `<div class="bk-bar"><span>💾 Sicherung gefunden: ${ui.found.count} Termin${ui.found.count === 1 ? "" : "e"}</span><button class="btn primary" data-act="bk-restore-found">Wiederherstellen</button><button class="bk-x" data-act="bk-no-restore" aria-label="Schließen">✕</button></div>`
        : `<div class="bk-bar"><span>💾 Neu installiert? Hol deine Termine zurück.</span><label class="btn primary">Laden<input type="file" id="b-import" class="sr" accept=".ics,.json,text/calendar,application/json,*/*"></label><button class="bk-x" data-act="bk-no-restore" aria-label="Schließen">✕</button></div>`;
    }
    const last = Math.max(bk.lastShared || 0, bk.since || 0);
    if (S.events.length >= 5 && Date.now() - last > 30 * DAY && Date.now() > (bk.snooze || 0)) {
      return `<div class="bk-bar"><span>💾 Zeit für die monatliche Sicherung – einmal verschicken (z.\u00a0B. per Telegram an dich selbst).</span><button class="btn primary" data-act="bk-share">Teilen</button><button class="bk-x" data-act="bk-snooze" aria-label="Später">Später</button></div>`;
    }
    return '';
  }
  function when(ts) {
    if (!ts) return 'noch nie';
    const d = new Date(ts), day = K.ymd(d);
    return (day === today() ? 'heute' : day === K.addDays(today(), -1) ? 'gestern' : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`) + `, ${K.hm(d)}`;
  }

  // ---------- updates ----------
  const REPO = 'kaihrschmid-pixel/Mayas-Kalender-';
  const APK_URL = `https://github.com/${REPO}/releases/latest/download/Farbkalender.apk`;
  const vnum = (v) => parseInt(String(v || '').split('.').pop(), 10) || 0; // "1.12" / "v1.12" -> 12
  async function checkUpdate() {
    if (!N.isNative() || window.APP_VERSION === 'dev') return null;
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) return null;
      const tag = (await r.json()).tag_name;
      ui.update = vnum(tag) > vnum(window.APP_VERSION) ? tag.replace(/^v/, '') : null;
      return ui.update;
    } catch (e) { return null; }
  }

  // ---------- setup assistant ----------
  // Everything the reminders depend on, as one checklist with buttons straight into the right phone settings.
  const SETUP = () => (N.isNative() && window.Capacitor.Plugins.Setup) || null;
  async function setupState() {
    const st = { notify: await N.status(), exact: await N.exactStatus(), battery: null, xiaomi: false };
    const p = SETUP();
    if (p) { try { Object.assign(st, await p.status()); } catch (e) { /* older app without the plugin */ } }
    return st;
  }
  /** Only what the phone can tell us; Xiaomi autostart cannot be read, so it does not count here. */
  const setupOk = (st) => st.notify === 'granted' && st.exact !== 'denied' && st.battery !== false;
  function setupHtml(st) {
    const step = (done, icon, title, text, btns) => `<div class="step ${done ? 'done' : ''}"><span class="step-ic" aria-hidden="true">${done ? '✓' : icon}</span>
      <span class="step-tx"><b>${title}</b><small>${done ? 'Erledigt' : text}</small></span>${done ? '' : btns}</div>`;
    const steps = [];
    steps.push(step(st.notify === 'granted', '🔔', 'Benachrichtigungen',
      st.notify === 'denied' ? 'Sind blockiert. Unter „Benachrichtigungen“ einschalten.' : 'Damit Erinnerungen angezeigt werden dürfen.',
      st.notify === 'denied' && SETUP() ? '<button class="btn primary" data-act="app-info">Öffnen</button>' : '<button class="btn primary" data-act="ask-notify">Erlauben</button>'));
    if (st.exact) steps.push(step(st.exact === 'granted', '⏰', 'Pünktlich erinnern', 'Damit Erinnerungen auf die Minute kommen.', '<button class="btn primary" data-act="exact">Einschalten</button>'));
    if (st.battery !== null) steps.push(step(st.battery, '🔋', 'Im Hintergrund erlauben', 'Damit Erinnerungen auch kommen, wenn die App zu ist.', '<button class="btn primary" data-act="setup-battery">Erlauben</button>'));
    if (st.xiaomi) steps.push(step(S.settings.autostartDone, '🚀', 'Autostart (Xiaomi)', ui.autostartOpened
      ? 'Bei „Farbkalender“ den Schalter an? Dann hier bestätigen.' : 'In der Liste bei „Farbkalender“ den Schalter einschalten.',
      ui.autostartOpened ? '<button class="btn primary" data-act="setup-autostart-done">Ist an</button>' : '<button class="btn primary" data-act="setup-autostart">Öffnen</button>'));
    if (!N.isNative()) steps.push(`<p class="hint">In der Browser-Version kommen Erinnerungen nur, solange die Seite offen ist. Zuverlässig geht es mit der Android-App.</p>`);
    return head('Erinnerungen einrichten') + `<div class="sheet-body">
      <p class="hint">Einmal kurz durchtippen, dann erreichen dich deine Erinnerungen zuverlässig, auch wenn die App geschlossen ist.</p>
      <div class="sec steps">${steps.join('')}</div>
      <div class="pair"><button class="btn ghost" data-act="test-notify">Test-Erinnerung</button><button class="btn primary" data-act="setup-done">Fertig</button></div>
    </div>`;
  }
  async function openSetup() {
    const st = await setupState();
    const entry = openSheet(() => setupHtml(st), { full: true, label: 'Erinnerungen einrichten' });
    entry.refreshState = async () => { Object.assign(st, await setupState()); refreshSheet(entry); };
  }
  /** Banner on the main screen when a reminder setting is off that the phone can report. */
  async function checkSetup() {
    if (!N.isNative() || !S.settings.setupDone) return;
    const warn = !setupOk(await setupState());
    if (warn !== !!ui.setupWarn) { ui.setupWarn = warn; if (!stack.length) render(); }
  }

  // ---------- feedback ----------
  const FB_KEY = 'farbkalender.feedback';
  const FB_KINDS = { bug: '🐞 Fehler', wish: '✨ Wunsch', idea: '💡 Idee', love: '❤️ Lob' };
  let fb = null;
  function openFeedback() {
    try { fb = JSON.parse(localStorage.getItem(FB_KEY)); } catch (e) { /* none */ }
    fb = Object.assign({ kind: 'wish', text: '' }, fb);
    openSheet(feedbackHtml, { full: true, label: 'Feedback' });
    setTimeout(() => { const t = $('#fb-text'); if (t && !fb.text) t.focus(); }, 80);
  }
  function saveFb() { try { localStorage.setItem(FB_KEY, JSON.stringify(fb)); } catch (e) { /* ignore */ } }
  function deviceInfo() {
    const m = /Android [\d.]+(?:; [^;)]+)?/.exec(navigator.userAgent) || /(iPhone|iPad|Windows|Mac OS X|Linux)[^;)]*/.exec(navigator.userAgent);
    return m ? m[0].replace(/_/g, '.') : 'unbekanntes Gerät';
  }
  function feedbackText() {
    return `Farbkalender – ${FB_KINDS[fb.kind]}\n\n${fb.text.trim()}\n\n—\nApp ${window.APP_VERSION || 'dev'} · ${deviceInfo()} · ${S.events.length} Termine · ${S.categories.length} Rubriken`;
  }
  const FBQ_KEY = 'farbkalender.fbqueue';
  const direct = () => !!(window.FEEDBACK && window.FEEDBACK.token && window.FEEDBACK.repo) && !ui.fbBroken;
  const fbQueue = () => { try { return JSON.parse(localStorage.getItem(FBQ_KEY)) || []; } catch (e) { return []; } };
  const setFbQueue = (q) => { try { localStorage.setItem(FBQ_KEY, JSON.stringify(q)); } catch (e) { /* ignore */ } };
  /** Creates an issue in the feedback repo. 'ok' | 'retry' (offline, server trouble) | 'broken' (token invalid or expired). */
  async function postIssue(item) {
    try {
      const r = await fetch(`https://api.github.com/repos/${window.FEEDBACK.repo}/issues`, {
        method: 'POST', body: JSON.stringify(item),
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + window.FEEDBACK.token, 'Content-Type': 'application/json' },
      });
      if (r.status === 201) return 'ok';
      return [401, 403, 404, 410, 422].includes(r.status) ? 'broken' : 'retry';
    } catch (e) { return 'retry'; }
  }
  async function flushFeedback() {
    if (!direct()) return;
    let q = fbQueue();
    while (q.length) {
      const res = await postIssue(q[0]);
      if (res === 'broken') { ui.fbBroken = true; return; }
      if (res === 'retry') return;
      q = q.slice(1); setFbQueue(q);
    }
  }
  async function sendFeedback() {
    const first = fb.text.trim().split('\n')[0];
    const item = { title: `${FB_KINDS[fb.kind]}: ${first.length > 70 ? first.slice(0, 68) + ' …' : first}`, body: feedbackText() };
    const res = await postIssue(item);
    if (res === 'broken') { ui.fbBroken = true; refreshSheet(); toast('Direkt senden geht gerade nicht – bitte per Telegram'); return; }
    if (res === 'retry') { setFbQueue(fbQueue().concat([item])); feedbackDone('Kein Internet – geht automatisch raus, sobald du online bist 💌'); return; }
    feedbackDone('Angekommen – danke! 💌');
  }
  function feedbackHtml() {
    const ok = fb.text.trim().length > 0;
    if (direct()) {
      return head('Feedback senden') + `<div class="sheet-body">
      <div class="scroller">${Object.entries(FB_KINDS).map(([k, l]) => `<button class="pill" data-act="fb-kind" data-k="${k}" aria-pressed="${fb.kind === k}">${l}</button>`).join('')}</div>
      <label for="fb-text" class="sr">Deine Nachricht</label>
      <textarea class="box" id="fb-text" placeholder="${{ bug: 'Was ist passiert? Was hast du davor gemacht?', wish: 'Was wünschst du dir?', idea: 'Erzähl!', love: 'Was gefällt dir?' }[fb.kind]}">${esc(fb.text)}</textarea>
      <p class="hint">Kommt direkt an. Version und Handy-Modell werden automatisch angehängt.</p>
      <button class="btn primary wide" data-act="fb-send" ${ok ? '' : 'disabled style="opacity:.5"'}>Senden</button>
    </div>`;
    }
    return head('Feedback senden') + `<div class="sheet-body">
      <div class="scroller">${Object.entries(FB_KINDS).map(([k, l]) => `<button class="pill" data-act="fb-kind" data-k="${k}" aria-pressed="${fb.kind === k}">${l}</button>`).join('')}</div>
      <label for="fb-text" class="sr">Deine Nachricht</label>
      <textarea class="box" id="fb-text" placeholder="${{ bug: 'Was ist passiert? Was hast du davor gemacht?', wish: 'Was wünschst du dir?', idea: 'Erzähl!', love: 'Was gefällt dir?' }[fb.kind]}">${esc(fb.text)}</textarea>
      <p class="hint">Version und Handy-Modell werden automatisch angehängt. Du wählst gleich, wie du es schickst (z. B. Telegram).</p>
      <div class="fb-actions">
        <button class="btn primary full" data-act="fb-share" ${ok ? '' : 'disabled style="opacity:.5"'}>Senden …</button>
        <a class="btn ghost" id="fb-tg" href="${tgLink()}" target="_blank" rel="noopener" data-act="fb-sent">Telegram</a>
        <button class="btn ghost" data-act="fb-copy">Text kopieren</button>
      </div>
    </div>`;
  }
  const tgLink = () => 'https://t.me/share/url?url=' + encodeURIComponent(feedbackText());
  async function shareFeedback() {
    const text = feedbackText(), cap = window.Capacitor;
    try {
      if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins.Share) await cap.Plugins.Share.share({ title: 'Farbkalender Feedback', text, dialogTitle: 'Feedback senden an …' });
      else if (navigator.share) await navigator.share({ title: 'Farbkalender Feedback', text });
      else { await navigator.clipboard.writeText(text); toast('Text kopiert – jetzt z. B. in Telegram einfügen'); return; }
      feedbackDone();
    } catch (e) { if (!/cancel|abort/i.test(String(e && (e.name + e.message)))) toast('Teilen ging nicht – nimm „Text kopieren"'); }
  }
  function feedbackDone(msg = 'Danke für dein Feedback! 💌') {
    fb = { kind: fb.kind, text: '' }; saveFb();
    closeSheet(() => toast(msg));
  }

  // ---------- small sheets ----------
  function openMonthPicker() {
    let y = ui.y;
    const entry = openSheet(() => head('Monat wählen') + `<div class="sheet-body">
      <div class="row" style="justify-content:center;border:0"><button class="icon-btn" data-act="mp-y" data-d="-1" aria-label="Vorheriges Jahr">${ICON.left}</button>
        <b style="font-size:18px;min-width:70px;text-align:center">${y}</b><button class="icon-btn" data-act="mp-y" data-d="1" aria-label="Nächstes Jahr">${ICON.right}</button></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 0">
        ${K.MONTHS.map((m, i) => `<button class="pill" style="justify-content:center" data-act="mp-m" data-m="${i}" aria-pressed="${y === ui.y && i === ui.m}">${m}</button>`).join('')}</div></div>`, { label: 'Monat wählen' });
    entry.year = (d) => { y += d; refreshSheet(entry); };
    entry.pick = (m) => { ui.y = y; ui.m = m; ui.sel = K.ymd(new Date(y, m, 1)); ui.view = 'month'; closeSheet(render); };
  }

  function openSearch() {
    let q = '';
    const entry = openSheet(() => `<div class="sheet-head"><button class="icon-btn" data-act="close" aria-label="Schließen">${ICON.close}</button>
      <input class="search-input" id="q" placeholder="Termine suchen" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></div>
      <div class="sheet-body" id="q-res">${results()}</div>`, { full: true, label: 'Suche' });
    function results() {
      if (!q.trim()) return '<div class="empty">Titel, Ort, Notiz oder Rubrik eingeben.</div>';
      const needle = q.toLowerCase();
      const hits = S.events.filter((e) => [e.title, e.location, e.notes, (catOf(e) || {}).name].join(' ').toLowerCase().includes(needle));
      if (!hits.length) return '<div class="empty">Nichts gefunden.</div>';
      const t = today();
      return hits.map((ev) => {
        const next = K.occurrences(ev, t, K.addDays(t, 800))[0] || K.occurrences(ev, ev.startDay, ev.startDay)[0];
        return `<div class="agenda-day">${K.formatDay(next.day, { year: true })}</div>` + cardHtml(next);
      }).join('');
    }
    entry.input = (v) => { q = v; $('#q-res').innerHTML = results(); };
    setTimeout(() => { const i = $('#q'); if (i) i.focus(); }, 60);
  }

  async function maybeAskNotify() {
    if (S.settings.askedNotify) return;
    S.settings.askedNotify = true; save();
    if ((await N.status()) === 'prompt') { await N.request(); scheduleSync(); }
  }

  // ---------- events ----------
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !b.dataset.act) return;
    const a = b.dataset.act, top = stack.at(-1);
    switch (a) {
      case 'close': closeSheet(); break;
      case 'view': ui.view = b.dataset.v; render(); break;
      case 'today': { const t = new Date(); ui.y = t.getFullYear(); ui.m = t.getMonth(); ui.sel = today(); ui.view = 'month'; render(); break; }
      case 'pick-month': openMonthPicker(); break;
      case 'mp-y': top.year(+b.dataset.d); break;
      case 'mp-m': top.pick(+b.dataset.m); break;
      case 'search': openSearch(); break;
      case 'settings': openSettings(); break;
      case 'more-agenda': ui.agendaDays += 90; render(); break;
      case 'day': {
        const day = b.dataset.day;
        if (ui.sel === day && (K.byDay(S.events, day, day)[day] || []).length === 0) { openNew(day); break; }
        ui.sel = day;
        const d = K.parseDay(day);
        if (d.getMonth() !== ui.m) { ui.y = d.getFullYear(); ui.m = d.getMonth(); }
        render(); break;
      }
      case 'new': openNew(ui.view === 'month' ? ui.sel : today()); break;
      case 'edit': openEditor(b.dataset.id, b.dataset.day); break;
      // editor
      case 'd-save': saveDraft(); break;
      case 'd-cat': draft.categoryId = b.dataset.id || null; refreshSheet(); break;
      case 'd-color': draft.color = b.dataset.c || null; refreshSheet(); break;
      case 'd-font': draft.style.font = b.dataset.f; refreshSheet(); break;
      case 'd-st': draft.style[b.dataset.k] = !draft.style[b.dataset.k]; refreshSheet(); break;
      case 'd-tc': draft.style.textColor = b.dataset.c || null; refreshSheet(); break;
      case 'd-until-clear': draft.repeat.until = null; refreshSheet(); break;
      case 'd-del': deleteDraft(); break;
      case 'd-dup': {
        const copy = JSON.parse(JSON.stringify(draft)); copy.id = K.uid(); copy.title = draft.title;
        draft = copy; draftIsNew = true; refreshSheet(); toast('Kopie – Datum anpassen und speichern'); break;
      }
      case 'del-one': deleteDraft.apply('one'); break;
      case 'del-future': deleteDraft.apply('future'); break;
      case 'del-all': deleteDraft.apply('all'); break;
      case 'rem-del': { const r = remTarget(b.dataset.t); const i = r.list.indexOf(+b.dataset.m); if (i >= 0) r.list.splice(i, 1); if (b.dataset.t !== 'draft') save(); refreshSheet(); break; }
      case 'rem-custom': {
        const t = b.dataset.t, box = b.parentElement;
        const n = +box.querySelector(`[data-rem-n="${t}"]`).value;
        if (remTarget(t).allDay) {
          const [h, m] = box.querySelector(`[data-rem-time="${t}"]`).value.split(':').map(Number);
          const [bh, bm] = S.settings.allDayTime.split(':').map(Number);
          addReminder(t, n * 1440 + (bh * 60 + bm) - (h * 60 + m));
        } else addReminder(t, n * +box.querySelector(`[data-rem-u="${t}"]`).value);
        break;
      }
      // categories
      case 'cat-new': openCat(null, !!draft && stack.length === 1); break;
      case 'cat-edit': openCat(b.dataset.id); break;
      case 'c-color': catDraft.color = b.dataset.c; refreshSheet(); break;
      case 'c-icon': catDraft.icon = b.dataset.e; refreshSheet(); break;
      case 'cat-save': {
        const c = catDraft;
        c.name = c.name.trim() || 'Rubrik';
        const { fromEditor } = c; delete c.fromEditor;
        if (!c.id) { c.id = K.uid(); S.categories.push(c); if (fromEditor && draft) draft.categoryId = c.id; } else Object.assign(S.categories.find((x) => x.id === c.id), c);
        save(); closeSheet(() => { refreshSheet(); render(); }); break;
      }
      case 'cat-del': {
        S.categories = S.categories.filter((x) => x.id !== catDraft.id);
        S.events.forEach((ev) => { if (ev.categoryId === catDraft.id) ev.categoryId = null; });
        save(); closeSheet(() => { refreshSheet(); render(); }); break;
      }
      // settings
      case 'ask-notify': await N.request(); scheduleSync(); if (top && top.refreshState) top.refreshState(); break;
      case 'setup': openSetup(); break;
      case 'app-info': await SETUP().appInfo(); break;
      case 'setup-battery': await SETUP().battery(); break;
      case 'setup-autostart': ui.autostartOpened = true; await SETUP().autostart(); setTimeout(() => refreshSheet(), 600); break;
      case 'setup-autostart-done': S.settings.autostartDone = true; save(); refreshSheet(); break;
      case 'setup-done':
        S.settings.setupDone = true; save();
        closeSheet(() => { const t = stack.at(-1); if (t && t.refreshState) t.refreshState(); checkSetup(); }); break;
      case 'fb-send': if (fb.text.trim()) { b.disabled = true; b.textContent = 'Wird gesendet …'; await sendFeedback(); } break;
      case 'exact': await N.openExactSettings(); break;
      case 'test-notify': {
        if ((await N.status()) !== 'granted') await N.request();
        toast('Test-Erinnerung kommt ' + await N.test()); break;
      }
      case 'feedback': openFeedback(); break;
      case 'check-update': {
        if (!N.isNative()) { toast('Updates gibt es in der Android-App'); break; }
        const u = await checkUpdate();
        toast(u ? `Version ${u} ist da!` : 'Du hast die neueste Version 👍');
        closeSheet(openSettings); break;
      }
      case 'fb-kind': fb.kind = b.dataset.k; saveFb(); refreshSheet(); break;
      case 'fb-share': if (fb.text.trim()) await shareFeedback(); else toast('Schreib erst ein paar Worte'); break;
      case 'fb-sent': setTimeout(feedbackDone, 300); break;
      case 'fb-copy':
        try { await navigator.clipboard.writeText(feedbackText()); toast('Kopiert – jetzt z. B. in Telegram einfügen'); } catch (err) { toast('Kopieren ging nicht'); }
        break;
      case 'bk-share': try { await shareBackup(); } catch (err) { toast('Teilen ging nicht'); } render(); if (stack.length) refreshSheet(); break;
      case 'bk-snooze': bk.snooze = Date.now() + 7 * DAY; saveBk(); render(); break;
      case 'bk-no-restore': bk.noRestore = true; saveBk(); render(); break;
      case 'bk-restore-found': {
        const n = importText('', ui.found.text); ui.found = null;
        toast(`${n} Termine wiederhergestellt 🎉`); render(); break;
      }
      case 'bk-now': await autoBackup(); toast(bk.autoErr ? 'Sicherung ging nicht: ' + bk.autoErr : 'Gesichert ✅'); refreshSheet(); break;
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target, top = stack.at(-1);
    if (t.id === 'q' && top && top.input) { top.input(t.value); return; }
    if (t.id === 'c-name') { catDraft.name = t.value; return; }
    if (t.id === 'fb-text') {
      fb.text = t.value; saveFb();
      const tg = $('#fb-tg'); if (tg) tg.href = tgLink();
      const btn = $('[data-act="fb-share"],[data-act="fb-send"]'), has = fb.text.trim().length > 0;
      if (btn) { btn.disabled = !has; btn.style.opacity = has ? '' : '.5'; }
      return;
    }
    if (t.id === 'c-icon-own') { const v = t.value.trim(); if (v) { catDraft.icon = [...v].slice(0, 2).join(''); const dot = $('.cat-dot', top.sheet); if (dot) dot.textContent = catDraft.icon; } return; }
    if (!draft) return;
    if (t.id === 'd-title') { draft.title = t.value; }
    else if (t.id === 'd-loc') { draft.location = t.value; }
    else if (t.id === 'd-notes') draft.notes = t.value;
  });

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.remPreset && t.value === 'custom') { ui.remCustom = t.dataset.remPreset; refreshSheet(); return; }
    if (t.dataset.remPreset && t.value !== '') { addReminder(t.dataset.remPreset, +t.value); return; }
    switch (t.id) {
      case 'd-allday':
        draft.allDay = t.checked;
        draft.reminders = (draft.allDay ? S.settings.defaultAllDayReminders : S.settings.defaultReminders).slice();
        refreshSheet(); break;
      case 'd-sd': case 'd-st': {
        if (!t.value) break;
        const old = K.at(draft.startDay, draft.allDay ? null : draft.startTime);
        const end = K.at(draft.endDay, draft.allDay ? null : draft.endTime);
        const dur = Math.max(0, end - old);
        if (t.id === 'd-sd') draft.startDay = t.value; else draft.startTime = t.value;
        const ns = K.at(draft.startDay, draft.allDay ? null : draft.startTime);
        const ne = new Date(ns.getTime() + dur);
        draft.endDay = K.ymd(ne); if (!draft.allDay) draft.endTime = K.hm(ne);
        refreshSheet(); break;
      }
      case 'd-ed': if (t.value) { draft.endDay = t.value < draft.startDay ? draft.startDay : t.value; refreshSheet(); } break;
      case 'd-et': if (t.value) { draft.endTime = t.value; if (draft.endDay === draft.startDay && t.value < draft.startTime) draft.endDay = K.addDays(draft.startDay, 1); refreshSheet(); } break;
      case 'd-freq': draft.repeat.freq = t.value; refreshSheet(); break;
      case 'd-int': draft.repeat.interval = Math.max(1, +t.value || 1); break;
      case 'd-until': draft.repeat.until = t.value || null; refreshSheet(); break;
      case 'd-color-custom': draft.color = t.value.toUpperCase(); refreshSheet(); break;
      case 'd-tc-custom': draft.style.textColor = t.value.toUpperCase(); refreshSheet(); break;
      case 'c-color-custom': catDraft.color = t.value.toUpperCase(); refreshSheet(); break;
      case 's-mon': S.settings.weekStartsMonday = t.checked; save(); render(); break;
      case 's-hol': S.settings.holidays = t.checked; save(); render(); break;
      case 's-adt': if (t.value) { S.settings.allDayTime = t.value; save(); refreshSheet(); } break;
      case 's-import': case 'b-import': {
        const f = t.files && t.files[0];
        if (!f) break;
        try {
          const n = importText(f.name, await f.text());
          toast(n ? `${n} Termin${n === 1 ? '' : 'e'} übernommen` : 'Keine neuen Termine in der Datei'); render(); refreshSheet();
        } catch (err) { toast('Datei konnte nicht gelesen werden'); }
        break;
      }
    }
  });

  // swipe months
  let sx = null, sy = null;
  document.addEventListener('touchstart', (e) => { if (e.target.closest('#month')) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    shiftMonth(dx < 0 ? 1 : -1);
  }, { passive: true });
  function shiftMonth(d) {
    const nd = new Date(ui.y, ui.m + d, 1);
    ui.y = nd.getFullYear(); ui.m = nd.getMonth();
    const t = new Date();
    ui.sel = ui.y === t.getFullYear() && ui.m === t.getMonth() ? today() : K.ymd(nd);
    render();
  }
  document.addEventListener('keydown', (e) => {
    if (stack.length || ui.view !== 'month' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') shiftMonth(-1);
    if (e.key === 'ArrowRight') shiftMonth(1);
  });
  // long press on a day: new event there
  let lp = null, suppressClick = false;
  document.addEventListener('pointerdown', (e) => {
    const c = e.target.closest('.cell');
    if (!c) return;
    lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => { lp = null; suppressClick = true; ui.sel = c.dataset.day; openNew(c.dataset.day); }, 550) };
  });
  document.addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.t); lp = null; } });
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { if (lp) { clearTimeout(lp.t); lp = null; } }));
  document.addEventListener('click', (e) => { if (suppressClick) { suppressClick = false; if (e.target.closest('.cell')) e.stopPropagation(); } }, true);

  window.addEventListener('resize', () => { if (ui.view === 'month' && !stack.length) render(); });
  function onResume() {
    if (!stack.length) render(); scheduleSync(); checkSetup(); flushFeedback();
    const t = stack.at(-1); if (t && t.refreshState) t.refreshState();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) onResume(); else if (bkT) autoBackup(); });
  document.addEventListener('resume', onResume); // Capacitor: back from a system dialog

  // ---------- start ----------
  N.init((eventId, day) => {
    if (day) { ui.sel = day; ui.y = +day.slice(0, 4); ui.m = +day.slice(5, 7) - 1; ui.view = 'month'; render(); }
    if (S.events.some((e) => e.id === eventId)) openEditor(eventId, day);
  });
  render();
  scheduleSync();
  checkUpdate().then((u) => { if (u && !stack.length) render(); });
  if (N.isNative() && !S.settings.setupDone) setTimeout(openSetup, 600); else checkSetup();
  flushFeedback();
  window.addEventListener('online', flushFeedback);
  findOldBackup();
  if (FS() && S.events.length && bk.lastSnap !== today()) setTimeout(autoBackup, 4000);
  window.__farbkalender = { S, render, importText, backupText, bk }; // for tests
})();
