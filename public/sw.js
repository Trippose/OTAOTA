/* 한국어: 서비스 워커 — 문서는 network-first(항상 최신 반영), 정적 자산은 cache-first(오프라인) */

// 빌드마다 유니크 — build.js가 __BUILD_VERSION__을 빌드 시각으로 치환 → 매 배포 새 SW 감지 → 자동 갱신
const CACHE_NAME = 'ota-rl-__BUILD_VERSION__';
const PRECACHE = [
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './fonts/NotoSansKR-Regular.ttf',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(PRECACHE).catch((err) => {
        console.warn('[sw] precache 부분 실패:', err);
      })
    )
  );
  self.skipWaiting(); // 대기 없이 즉시 새 SW로 전환
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim()) // 활성화 즉시 모든 클라이언트 장악 → controllerchange 발생
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 문서(페이지 본문) — network-first: 항상 최신 index.html을 가져와 새 법칙 즉시 반영
  const isDocument =
    req.mode === 'navigate' ||
    req.destination === 'document' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('index.html');

  if (isDocument) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (url.origin === location.origin && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // 정적 자산(vendor·폰트·아이콘·매니페스트) — cache-first: 오프라인·속도
  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (url.origin === location.origin && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
