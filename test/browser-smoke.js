// Manual smoke test: serves www/, seeds sample events, clicks through the main screens, saves screenshots.
// Run: node test/browser-smoke.js [outDir]
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'www');
const out = process.argv[2] || path.join(__dirname, '..', 'screenshots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(d); } });
}).listen(0);

const seed = () => {
  const t = new Date(), y = t.getFullYear(), m = String(t.getMonth() + 1).padStart(2, '0');
  const d = (n) => `${y}-${m}-${String(n).padStart(2, '0')}`;
  const today = `${y}-${m}-${String(t.getDate()).padStart(2, '0')}`;
  return { events: [
    { id: 'a', title: 'Yoga', startDay: d(1), startTime: '07:30', endTime: '08:30', categoryId: 'sport', reminders: [10, 60], repeat: { freq: 'weekly', interval: 1 }, style: { font: 'comfortaa' } },
    { id: 'b', title: 'Geburtstag Lena', allDay: true, startDay: d(12), categoryId: 'geburtstag', reminders: [0, 1440, 10080], repeat: { freq: 'yearly' }, style: { font: 'pacifico', textColor: '#D81B60' } },
    { id: 'c', title: 'Zahnarzt', startDay: today, startTime: '14:00', endTime: '14:45', location: 'Praxis Dr. Weber', categoryId: 'gesundheit', reminders: [0, 15, 30, 60, 120, 1440, 2880], style: { bold: true } },
    { id: 'd', title: 'Mädelsabend 🍕', startDay: today, startTime: '19:30', endTime: '23:00', categoryId: 'freunde', color: '#F06292', reminders: [60], style: { font: 'dancing', big: true } },
    { id: 'e', title: 'Teammeeting', startDay: d(9), startTime: '10:00', endTime: '11:00', categoryId: 'arbeit', reminders: [15], repeat: { freq: 'weekly' } },
    { id: 'f', title: 'Kurztrip Wien', allDay: true, startDay: d(18), endDay: d(21), categoryId: 'reise', reminders: [2880], style: { font: 'playfair', italic: true } },
    { id: 'g', title: 'Wäsche', startDay: today, startTime: '17:00', endTime: '17:30', categoryId: 'erledigen', reminders: [], style: { font: 'caveat', textColor: '#6D4C41' } },
  ] };
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const url = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch({ args: ['--lang=de-DE'] });
  const errors = [];
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ ...devices['Pixel 7'], colorScheme: scheme, locale: 'de-DE' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.addInitScript((s) => { if (!localStorage.getItem('farbkalender.v1')) localStorage.setItem('farbkalender.v1', JSON.stringify(s)); }, seed());
    await p.goto(url);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/1-monat-${scheme}.png` });
    if (scheme === 'dark') { await ctx.close(); continue; }
    await p.click('.card[data-id="c"]');
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/2-bearbeiten.png` });
    await p.evaluate(() => document.querySelector('.sheet-body').scrollTo(0, 820));
    await p.screenshot({ path: `${out}/3-bearbeiten-schrift.png` });
    // add a reminder via custom input and save
    await p.selectOption('[data-rem-preset="draft"]', '10080');
    await p.click('[data-act="d-save"]');
    await p.waitForTimeout(300);
    const n = await p.evaluate(() => window.__farbkalender.S.events.find((e) => e.id === 'c').reminders.length);
    if (n !== 8) errors.push('expected 8 reminders after adding one, got ' + n);
    await p.click('[data-act="new"]');
    await p.fill('#d-title', 'Neuer Test');
    await p.click('[data-act="d-cat"][data-id="reise"]');
    await p.click('[data-act="d-save"]');
    await p.waitForTimeout(200);
    if (!(await p.evaluate(() => window.__farbkalender.S.events.some((e) => e.title === 'Neuer Test' && e.categoryId === 'reise')))) errors.push('new event not saved');
    if (await p.$('.backdrop')) errors.push('sheet still open after save');
    // narrow phone: date and time fields must not overlap
    await p.setViewportSize({ width: 360, height: 740 });
    await p.click('[data-act="new"]');
    await p.waitForTimeout(200);
    const [sd, st] = await Promise.all(['#d-sd', '#d-st'].map((q) => p.$eval(q, (e) => e.getBoundingClientRect().toJSON())));
    if (sd.right > st.left) errors.push(`date field overlaps time field (${sd.right} > ${st.left})`);
    await p.screenshot({ path: `${out}/2b-neu-schmal.png` });
    await p.locator('[data-act="close"]').last().click();
    await p.setViewportSize({ width: 412, height: 915 });
    await p.waitForTimeout(200);
    await p.click('[data-act="view"][data-v="list"]');
    await p.screenshot({ path: `${out}/4-liste.png` });
    await p.click('[data-act="settings"]');
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/5-einstellungen.png` });
    await p.click('[data-act="feedback"]');
    await p.fill('#fb-text', 'Die Punkte sind super, bitte noch Wochenansicht!');
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/7-feedback.png` });
    const tg = await p.getAttribute('#fb-tg', 'href');
    if (!/Wochenansicht.*Termine/s.test(decodeURIComponent(tg))) errors.push('feedback text missing in Telegram link: ' + tg);
    await p.locator('[data-act="close"]').last().click();
    await p.waitForTimeout(200);
    await p.click('[data-act="cat-new"]');
    await p.fill('#c-name', 'Uni');
    await p.click('[data-act="c-icon"][data-e="📚"]');
    await p.screenshot({ path: `${out}/6-rubrik.png` });
    await p.click('[data-act="cat-save"]');
    await p.waitForTimeout(200);
    if (!(await p.evaluate(() => window.__farbkalender.S.categories.some((c) => c.name === 'Uni' && c.icon === '📚')))) errors.push('category not saved');
    await p.locator('[data-act="close"]').last().click();
    await p.waitForTimeout(200);
    // delete one occurrence of a weekly series
    await p.click('[data-act="view"][data-v="list"]');
    await p.click('.card[data-id="a"]');
    await p.click('[data-act="d-del"]');
    await p.click('[data-act="del-one"]');
    await p.waitForTimeout(300);
    if (await p.$('.backdrop')) errors.push('sheets still open after delete');
    if ((await p.evaluate(() => window.__farbkalender.S.events.find((e) => e.id === 'a').exdates.length)) !== 1) errors.push('exdate not added');
    await ctx.close();
  }

  // backup round trip: export .ics, start with an empty phone, restore via the banner
  {
    const ctx = await b.newContext({ ...devices['Pixel 7'] });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', 1); localStorage.setItem('farbkalender.v1', JSON.stringify(s)); } }, seed());
    await p.goto(url);
    const before = await p.evaluate(() => { const f = window.__farbkalender; f.S.categories.push({ id: 'uni', name: 'Uni, Kurs; 📚', icon: '📚', color: '#123456' }); f.S.settings.allDayTime = '07:45'; return { text: f.backupText(), S: JSON.parse(JSON.stringify(f.S)) }; });
    fs.writeFileSync(path.join(out, 'sicherung.ics'), before.text);
    await p.evaluate(() => { localStorage.clear(); });
    await p.reload();
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/7-wiederherstellen.png` });
    if (!(await p.$('#b-import'))) errors.push('restore banner missing');
    else {
      await p.setInputFiles('#b-import', path.join(out, 'sicherung.ics'));
      await p.waitForTimeout(400);
      const after = await p.evaluate(() => JSON.parse(JSON.stringify(window.__farbkalender.S)));
      const norm = (x) => JSON.stringify([...x].sort((a, c) => (a.id < c.id ? -1 : 1)));
      if (norm(after.events) !== norm(before.S.events)) errors.push('events differ after restore');
      if (norm(after.categories) !== norm(before.S.categories)) errors.push('categories differ after restore');
      if (after.settings.allDayTime !== '07:45') errors.push('settings not restored');
      if (await p.$('.bk-bar')) errors.push('banner still shown after restore');
    }
    await p.click('[data-act="settings"]');
    await p.waitForTimeout(400);
    await p.locator('.sec', { hasText: 'Sicherung ·' }).scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${out}/8-sicherung.png` });
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'smoke ok');
  process.exit(errors.length ? 1 : 0);
})();
