/* Rede primeiro, cópia guardada quando não há rede. Os dados guardados continuam cifrados. */
const C = 'inbounds-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/media/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { } e.waitUntil(self.registration.showNotification(d.titulo || 'In Bounds', { body: d.texto || '', icon: 'icone-192.png', tag: d.tag, data: d.ecra || 'publicar' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => { const u = './#' + e.notification.data; return l[0] ? l[0].navigate(u).then(c => c.focus()) : clients.openWindow(u); })); });
