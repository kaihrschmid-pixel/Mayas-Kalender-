/* Reminders. In the Android app (Capacitor) every reminder becomes an exact system alarm, so it fires even when the
 * app is closed. In a plain browser we can only notify while the page is open. */
(function () {
  'use strict';
  const LN = () => (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()
    && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
  const CHANNEL = 'termine';
  const FIRED_KEY = 'farbkalender.fired';
  let webQueue = [], webTimer = null, onOpen = null;

  async function init(openHandler) {
    onOpen = openHandler;
    const ln = LN();
    if (ln) {
      try {
        await ln.createChannel({ id: CHANNEL, name: 'Termin-Erinnerungen', description: 'Erinnerungen an Termine', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#2F7CF6' });
      } catch (e) { /* channel may exist */ }
      ln.addListener('localNotificationActionPerformed', (a) => {
        const x = a && a.notification && a.notification.extra;
        if (x && onOpen) onOpen(x.eventId, x.day);
      });
      return;
    }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* not allowed here */ }
    }
  }

  /** 'granted' | 'denied' | 'prompt' | 'unsupported' */
  async function status() {
    const ln = LN();
    if (ln) { const p = await ln.checkPermissions(); return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt'; }
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission === 'default' ? 'prompt' : Notification.permission;
  }

  async function request() {
    const ln = LN();
    if (ln) { const p = await ln.requestPermissions(); return p.display; }
    if (!('Notification' in window)) return 'unsupported';
    return Notification.requestPermission();
  }

  /** Android 12+: exact alarms. Returns 'granted' | 'denied' | null (not applicable). */
  async function exactStatus() {
    const ln = LN();
    if (!ln || !ln.checkExactNotificationSetting) return null;
    try { return (await ln.checkExactNotificationSetting()).exact_alarm; } catch (e) { return null; }
  }
  async function openExactSettings() {
    const ln = LN();
    if (ln && ln.changeExactNotificationSetting) await ln.changeExactNotificationSetting();
  }

  /** Replaces all scheduled reminders with `list` (from KalCore.upcomingNotifications). */
  async function sync(list) {
    const ln = LN();
    if (ln) {
      if ((await status()) !== 'granted') return;
      const pending = await ln.getPending();
      if (pending.notifications.length) {
        for (let i = 0; i < pending.notifications.length; i += 100) {
          await ln.cancel({ notifications: pending.notifications.slice(i, i + 100).map((n) => ({ id: n.id })) });
        }
      }
      const items = list.map((n) => ({
        id: n.id, title: n.title, body: n.body, largeBody: n.body, channelId: CHANNEL,
        schedule: { at: n.at, allowWhileIdle: true }, extra: { eventId: n.eventId, day: n.day }, autoCancel: true,
      }));
      for (let i = 0; i < items.length; i += 50) await ln.schedule({ notifications: items.slice(i, i + 50) });
      return;
    }
    webQueue = list;
    if (!webTimer) { webTimer = setInterval(fireDue, 20000); document.addEventListener('visibilitychange', fireDue); }
    fireDue();
  }

  function fired() { try { return JSON.parse(localStorage.getItem(FIRED_KEY)) || []; } catch (e) { return []; } }

  async function fireDue() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const now = Date.now(), done = fired();
    const due = webQueue.filter((n) => n.at <= now && now - n.at < 15 * 60000 && !done.includes(n.id));
    for (const n of due) {
      done.push(n.id);
      await show(n.title, n.body, n);
    }
    if (due.length) try { localStorage.setItem(FIRED_KEY, JSON.stringify(done.slice(-500))); } catch (e) { /* ignore */ }
  }

  async function show(title, body, data) {
    const opts = { body, tag: data ? String(data.id) : 'test', icon: 'icon-192.png', data: data ? { eventId: data.eventId, day: data.day } : {} };
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) return reg.showNotification(title, opts);
    } catch (e) { /* fall through */ }
    try { new Notification(title, opts); } catch (e) { /* mobile browsers require the service worker */ }
  }

  async function test() {
    const ln = LN();
    if (ln) {
      await ln.schedule({ notifications: [{ id: 1, title: '🔔 Test-Erinnerung', body: 'So sehen deine Erinnerungen aus.', channelId: CHANNEL, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
      return 'in 5 Sekunden';
    }
    await show('🔔 Test-Erinnerung', 'So sehen deine Erinnerungen aus.');
    return 'jetzt';
  }

  window.KalNotify = { init, status, request, exactStatus, openExactSettings, sync, test, isNative: () => !!LN() };
})();
