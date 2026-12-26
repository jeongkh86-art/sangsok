
const C = 'serinpan2-v1';
const SHELL = ['./', 'app.js', 'famA.js', 'famA.css', 'sian.css', 'sian.js', 'v1.css', 'v2.css', 'v3.css', 'v4.css', 'v5.css', encodeURI('엔진묶음.js'), encodeURI('예시가족.js'),
  'fonts/Freesentation-400.woff2', 'fonts/Freesentation-700.woff2', 'fonts/Freesentation-800.woff2', 'app.webmanifest', 'icon-192.png', 'icon-512.png'];
const keyOf = (u) => u.origin + u.pathname.replace(/index\.html$/, '');
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => Promise.all(SHELL.map((p) => { const u = new URL(p, self.registration.scope); return fetch(u, { cache: 'no-cache' }).then((r) => r.ok && c.put(keyOf(u), r)).catch(() => {}); }))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('serinpan2-') && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const k = keyOf(u);
  const net = fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(k, cp)); } return res; });
  const late = new Promise((ok) => setTimeout(ok, 4000)).then(() => caches.match(k));
  e.respondWith(Promise.race([net.catch(() => null), late]).then((x) => x || net).catch(() => caches.match(k)).then((x) => x || new Response('연결 끊김 — 저장된 화면이 없어요', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
});
