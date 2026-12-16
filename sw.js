// 앱처럼 깔리게 해 주는 작은 도우미. 화면은 항상 인터넷에서 새로 받아 오고, 인터넷이 끊기면 저장해 둔 화면을 보여 줘요.
const CACHE = 'van24-v2';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'img/mark.webp', 'img/hero.webp', 'img/icon-192.png'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  // no-cache: 휴대폰에 10분 남아 있는 옛 파일을 쓰지 않고, 바뀌었는지 서버에 꼭 물어봐요.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request)));
});
