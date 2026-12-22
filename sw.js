const C = 'siseon-v5';
const SHELL = ['/', '/index.html', '/kjv.js', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];
const SLOW_MS = 5000;   // 인터넷이 아주 느리면 이만큼 기다린 뒤 저장해 둔 화면을 먼저 보여줌

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // 파이어베이스 앱 파일: 주소에 버전이 있어 내용이 바뀌지 않음 → 한 번 받으면 저장해 두고 씀 (인터넷 없이도 앱이 열림)
  if (u.origin === 'https://www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => save(e, r))));
    return;
  }
  if (u.origin !== location.origin) return;
  if (u.pathname.startsWith('/api/')) return;   // 사진 중계·발송 서버는 건드리지 않음
  if (u.pathname.startsWith('/admin')) return;  // 관리자 페이지는 항상 새로 받음
  const net = fetch(e.request).then(r => save(e, r));
  const saved = () => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })
    .then(m => m || (e.request.mode === 'navigate' ? caches.match('/') : undefined));
  const slow = new Promise(res => setTimeout(res, SLOW_MS)).then(saved).then(m => m || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(m => m || Response.error())));
});
/* 정상 응답만 저장 (오류 화면이 저장돼 계속 나오는 일 방지) */
function save(e, r) {
  if (r.status === 200) { const cp = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, cp)).catch(() => {})); }
  return r;
}
