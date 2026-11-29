/* アプリ本体だけをキャッシュする（データの通信はキャッシュしない）。
   先にネットを見て、つながらないときだけキャッシュを使うので、更新はすぐ反映される */
const CACHE = 'oshikatsu-v10';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('oshikatsu-') && k !== CACHE && k !== 'oshikatsu-share').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Androidの「共有」で送られたWalicaのCSVを受け取り、アプリの取り込み画面へ渡す
  if (e.request.method === 'POST' && url.origin === location.origin && url.searchParams.has('share-target')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const f = fd.get('file');
        if (f) { const c = await caches.open('oshikatsu-share'); await c.put('./shared.csv', new Response(await f.text())); }
      } catch (err) {}
      return Response.redirect('./?shared=1', 303);
    })());
    return;
  }
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
