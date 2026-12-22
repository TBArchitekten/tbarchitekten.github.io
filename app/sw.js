// TBA Office · Service Worker nur für Mitteilungen (30.11.2026, Claude, auf Wunsch von Gari: «empieza por los avisos para
// todos»). Er hat absichtlich keinen fetch-Handler: die Seiten laden wie bisher direkt vom Netz, nichts wird
// zwischengespeichert. Eine Mitteilung kommt verschlüsselt (Web Push, RFC 8291) und wird erst hier im Browser lesbar;
// ein Klick öffnet das Office an der Stelle, um die es geht (Chat, Heute, Assistent).
'use strict';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  let p = {};
  try { p = event.data ? event.data.json() : {}; } catch { p = {body: event.data ? event.data.text() : ''}; }
  const title = String(p.title || 'TBA Office').slice(0, 80);
  const tag = p.tag ? String(p.tag).slice(0, 64) : undefined;
  const options = {
    body: String(p.body || 'Neue Mitteilung').slice(0, 600),
    icon: './icon-192.png',
    // Abzeichen (Android, Statusleiste): einfarbig, der Kreis mit den Buchstaben ausgespart
    badge: './badge-96.png',
    tag,
    renotify: !!tag,
    data: {url: typeof p.url === 'string' ? p.url : './'}
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const basis = new URL('./', self.location.href);
  let ziel = new URL(event.notification.data?.url || './', basis);
  // Nur Ziele innerhalb der App.
  if (ziel.origin !== basis.origin || !ziel.pathname.startsWith(basis.pathname)) ziel = basis;
  event.waitUntil((async () => {
    const fenster = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const offen = fenster.find(c => c.url.startsWith(basis.href));
    if (offen) {
      // Die offene Seite wechselt selbst an die Stelle (office-mitteilungen.js), ohne neu zu laden.
      offen.postMessage({typ: 'office-ziel', hash: ziel.hash});
      return offen.focus();
    }
    return self.clients.openWindow(ziel.href);
  })());
});
