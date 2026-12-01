// 수학사 모험 서비스 워커(브라우저 안에서 도는 작은 도우미): 홈 화면 앱 · 오프라인 대비 · 새 판 알림.
//
// 규칙
//  - 꼬리표(?v=…)가 붙은 그림·초상·목소리(assets/…?v=)는 '보관함 먼저': 꼬리표가 같으면 내용도 같으므로 한 번 받으면 다시 받지 않는다.
//    같은 파일의 옛 꼬리표 판은 새 판을 넣을 때 지운다. 개수가 ASSET_MAX를 넘으면 오래 넣은 것부터 지운다.
//    232MB 전부를 미리 받지 않는다 — 플레이어가 본 것만 그때그때 보관한다.
//  - 페이지(첫 화면)·js·css·설명서·아이콘은 '인터넷 먼저': 새로 올린 판이 바로 보이고, 끊겼을 때만 보관본을 쓴다.
//  - BUILD·SHELL은 공개 묶음을 만들 때(tools/build-release.mjs) 판 번호와 껍데기 목록으로 바뀐다.
//    그래서 코드가 바뀐 묶음마다 이 파일의 바이트가 달라지고, 브라우저가 새 판을 설치해 기다리게 한다(→ 화면에 '새 판이 나왔어요').
//  - 기다리는 새 판은 화면의 '다시 열기'(메시지 skip-waiting)를 눌렀을 때만 바로 넘어간다. 저장(localStorage)은 건드리지 않는다.
const BUILD = '7349920827';
const SHELL = ["./","assets/icons/apple-touch-icon.png","assets/icons/favicon-32.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","css/quest.css","css/tokens.css","index.html","js/audio.js","js/data/art-manifest.js","js/data/battle-text.js","js/data/cast.js","js/data/cities/berlin.js","js/data/cities/cambridge-hanover.js","js/data/cities/elea.js","js/data/cities/gottingen-riemann.js","js/data/cities/gottingen.js","js/data/cities/halle.js","js/data/cities/index.js","js/data/cities/paris.js","js/data/cities/sangamagrama.js","js/data/cities/st-petersburg.js","js/data/cities/syracuse.js","js/data/companions.js","js/data/enemies.js","js/data/events.js","js/data/intro.js","js/data/items.js","js/data/map.js","js/data/people.js","js/data/proofs.js","js/data/stamp.js","js/data/ui-text.js","js/data/voice-manifest.js","js/data/voice-stamps.js","js/data/voices.js","js/main.js","js/pwa.js","js/rules/bag.js","js/rules/battle.js","js/rules/bond.js","js/rules/codex.js","js/rules/encounter.js","js/rules/ending.js","js/rules/event-flow.js","js/rules/growth.js","js/rules/josa.js","js/rules/map-open.js","js/rules/museum.js","js/rules/presets.js","js/rules/proof.js","js/rules/save-file.js","js/rules/shapes.js","js/rules/story.js","js/rules/tier.js","js/rules/triggers.js","js/state.js","js/ui/art.js","js/ui/battle-view.js","js/ui/city.js","js/ui/dom.js","js/ui/ending.js","js/ui/events/all-threads.js","js/ui/events/alt-scale.js","js/ui/events/alt-sum.js","js/ui/events/area-split.js","js/ui/events/arrow-stop.js","js/ui/events/band-narrow.js","js/ui/events/blink-sum.js","js/ui/events/box-fold.js","js/ui/events/bridge-map.js","js/ui/events/chair-pair.js","js/ui/events/chladni-plate.js","js/ui/events/clock.js","js/ui/events/coin-flip.js","js/ui/events/coin-slide.js","js/ui/events/crown-dip.js","js/ui/events/curved-space.js","js/ui/events/diagonal.js","js/ui/events/drag.js","js/ui/events/drawer-seep.js","js/ui/events/eclipse.js","js/ui/events/edge-clear.js","js/ui/events/egg-crack.js","js/ui/events/empty-chair.js","js/ui/events/envelope-name.js","js/ui/events/even-pair.js","js/ui/events/fill-seats.js","js/ui/events/fine-strips.js","js/ui/events/ghost-vanish.js","js/ui/events/halving.js","js/ui/events/harmonic-tower.js","js/ui/events/index.js","js/ui/events/instant-speed.js","js/ui/events/leaf-bind.js","js/ui/events/lens-zoom.js","js/ui/events/letter-count.js","js/ui/events/line-cut.js","js/ui/events/line-order.js","js/ui/events/line-square.js","js/ui/events/memory-frames.js","js/ui/events/millet-pour.js","js/ui/events/name-call.js","js/ui/events/near-target.js","js/ui/events/needle-signal.js","js/ui/events/night-lamps.js","js/ui/events/pair-rope.js","js/ui/events/piggy-bank.js","js/ui/events/point-length.js","js/ui/events/polygon-squeeze.js","js/ui/events/promise-target.js","js/ui/events/ratio-scale.js","js/ui/events/road-trace.js","js/ui/events/row-swap.js","js/ui/events/sand-board.js","js/ui/events/sand-zoom.js","js/ui/events/saw-grow.js","js/ui/events/shadow-rise.js","js/ui/events/shadow-rub.js","js/ui/events/sine-beads.js","js/ui/events/sum-jump.js","js/ui/events/tail-bind.js","js/ui/events/tail-fix.js","js/ui/events/thread-escape.js","js/ui/events/thread-join.js","js/ui/events/thread-order.js","js/ui/events/thread-snap.js","js/ui/events/thread-tear.js","js/ui/events/triangle-fill.js","js/ui/events/two-paths.js","js/ui/events/two-pouch.js","js/ui/events/two-rooms.js","js/ui/events/verse-decode.js","js/ui/events/wall-stack.js","js/ui/events/wave-stack.js","js/ui/events/weigh-sums.js","js/ui/events/zoom-out.js","js/ui/intro.js","js/ui/map.js","js/ui/menus.js","js/ui/monsters.js","js/ui/museum.js","js/ui/pano.js","js/ui/place-fit.js","js/ui/plain.js","js/ui/prefetch.js","js/ui/puzzle.js","js/ui/race.js","js/ui/stage.js","js/ui/talk.js","js/ui/talkbox.js","js/ui/title.js","js/voice.js","manifest.webmanifest"];
const SHELL_CACHE = `mq-shell-${BUILD}`;
const ASSET_CACHE = 'mq-assets-1';
const ASSET_MAX = 800;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('mq-') && name !== SHELL_CACHE && name !== ASSET_CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'skip-waiting') self.skipWaiting();
  if (event.data?.type === 'build') event.ports[0]?.postMessage(BUILD);
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 글꼴 등 바깥 주소는 브라우저에 맡긴다
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (path.startsWith('assets/') && url.searchParams.has('v')) event.respondWith(stamped(event, req, url));
  else event.respondWith(networkFirst(event, req, path));
});

// ── 꼬리표 붙은 그림·목소리: 보관함 먼저
let puts = 0;
async function stamped(event, req, url) {
  const cache = await caches.open(ASSET_CACHE);
  const key = url.href;
  let res = await cache.match(key);
  if (!res) {
    res = await fetch(key, { credentials: 'same-origin' }); // 범위(Range) 없이 통째로 받아 보관한다
    if (res.status === 200) {
      const copy = res.clone();
      event.waitUntil((async () => {
        await cache.put(key, copy);
        for (const old of await cache.keys(key, { ignoreSearch: true })) if (old.url !== key) await cache.delete(old);
        if (++puts % 25 === 0) await trim(cache);
      })().catch(() => {}));
    }
  }
  const range = req.headers.get('range');
  return range && res.status === 200 ? sliced(res, range) : res;
}

async function trim(cache) {
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - ASSET_MAX))) await cache.delete(k);
}

// 목소리(<audio>)는 'bytes=0-' 같은 범위 요청을 보낸다 — 보관한 통짜 응답에서 그 부분을 잘라 206으로 돌려준다.
async function sliced(res, range) {
  const blob = await res.blob();
  const size = blob.size;
  const type = res.headers.get('content-type') || '';
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) return new Response(blob, { status: 200, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes' } });
  let start; let end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

// ── 페이지·코드·모양: 인터넷 먼저, 끊기면 보관본
async function networkFirst(event, req, path) {
  const cache = await caches.open(SHELL_CACHE);
  const nav = req.mode === 'navigate';
  // 첫 화면은 주소 뒤 ?…와 상관없이 한 자리('./')에 보관한다.
  const key = nav ? new URL('./', self.registration.scope).href : req;
  const keep = nav ? path === '' || path === 'index.html' : !path.startsWith('assets/') || path.startsWith('assets/icons/');
  try {
    const res = await fetch(req);
    if (keep && res.status === 200 && res.type === 'basic') {
      const copy = res.clone();
      event.waitUntil(cache.put(key, copy).catch(() => {}));
    }
    return res;
  } catch (err) {
    const hit = (await cache.match(key, { ignoreSearch: nav })) ?? (nav ? await cache.match('index.html') : null);
    if (hit) return hit;
    throw err;
  }
}
