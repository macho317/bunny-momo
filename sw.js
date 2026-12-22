// 오프라인 지원. 한 번 열어두면 인터넷 없이도 열립니다.
// 저장된 화면을 먼저 보여주고 뒤에서 새 버전을 받아두므로, 수정한 내용은 다음에 열 때 보입니다.
const CACHE = 'hk-trip-v5';
const SHELL = './';
const FILES = [SHELL, './manifest.webmanifest'];

// 호스팅이 주소를 바꿔 응답(redirect)해도 화면으로 쓸 수 있게 새 응답으로 만든다
async function store(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(url + ' ' + res.status);
  const copy = new Response(await res.blob(), { headers: { 'Content-Type': res.headers.get('Content-Type') || 'text/html; charset=utf-8' } });
  const cache = await caches.open(CACHE);
  await cache.put(url, copy);
}

self.addEventListener('install', e => {
  e.waitUntil(store(SHELL).then(() => store(FILES[1]).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hk-trip-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const key = req.mode === 'navigate' ? SHELL : url.pathname.endsWith('/manifest.webmanifest') ? FILES[1] : null;
  if (!key) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => {
    if (!hit) return fetch(req);
    e.waitUntil(store(key).catch(() => {}));
    return hit;
  }));
});
