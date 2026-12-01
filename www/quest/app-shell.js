// 앱 공통 도우미(prepare-web.mjs 가 앱 묶음의 index.html 에만 넣는다 · 웹 사이트에는 들어가지 않음)
// 게임 코드(js/main.js, 모듈이라 나중에 실행)보다 먼저 돈다.
(function () {
  // 1) 앱 표시: 게임이 나중에 「앱으로 받기」 숨김·새 판 확인에 쓸 수 있게(지금 게임은 읽지 않는다)
  var T = window.__TAURI__;
  var C = window.Capacitor;
  window.__MQ_APP__ = C ? 'android' : (/Mac/.test(navigator.platform) ? 'mac' : 'windows');

  // 2) 서비스 워커 끄기: 앱은 파일이 모두 안에 있어 보관(캐시)할 필요가 없고, 윈도우 앱 주소(http://tauri.localhost)는
  //    게임의 "내 컴퓨터" 판단(localhost)에 걸리지 않아 서비스 워커가 켜져 옛 판을 붙잡을 수 있다.
  //    navigator.serviceWorker 를 없는 것으로 보이게 하면 게임(js/pwa.js startSW)은 등록하지 않고 넘어간다.
  try {
    Object.defineProperty(Navigator.prototype, 'serviceWorker', { configurable: true, get: function () { return undefined; } });
  } catch (e) { /* 무시 */ }

  // 3) 윈도우·맥: F11 = 전체 화면 켜고 끄기
  if (T && T.window) {
    addEventListener('keydown', function (e) {
      if (e.key !== 'F11') return;
      e.preventDefault();
      var w = T.window.getCurrentWindow();
      w.isFullscreen().then(function (on) { return w.setFullscreen(!on); });
    });
  }

  // 4) 새 판 알림: 인터넷이 되면 사이트의 판 번호(sw.js 의 BUILD)를 앱 안의 것과 견주어, 다르면 아래에 작게 알린다.
  //    앱은 저절로 바뀌지 않으므로(새로 설치) 내려받기 주소만 알려 준다. 인터넷이 없거나 실패하면 아무것도 하지 않는다.
  var SITE = 'https://mathquest.mathmckay.kr/';
  function buildOf(text) { var m = /const BUILD = '([^']+)'/.exec(text || ''); return m ? m[1] : ''; }
  function show() {
    if (document.getElementById('mq-app-update')) return;
    var bar = document.createElement('div');
    bar.id = 'mq-app-update';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99999;max-width:calc(100% - 24px);' +
      'padding:10px 14px 10px 16px;border-radius:12px;background:#1b2130ee;color:#f3e7c9;border:1px solid #d9b46a88;' +
      'font:15px/1.5 "Noto Serif KR",serif;box-shadow:0 6px 24px #0008;display:flex;gap:12px;align-items:center';
    var t = document.createElement('span');
    t.textContent = '새 판이 나왔어요. 브라우저에서 mathquest.mathmckay.kr/download 를 열어 새 앱을 받아 주세요(저장은 그대로예요).';
    var x = document.createElement('button');
    x.type = 'button';
    x.textContent = '닫기';
    x.style.cssText = 'flex:none;font:inherit;padding:4px 12px;border-radius:8px;border:1px solid #d9b46a;background:none;color:#f3e7c9;cursor:pointer';
    x.onclick = function () { bar.remove(); };
    bar.append(t, x);
    document.body.appendChild(bar);
  }
  function check() {
    if (!window.fetch || navigator.onLine === false) return;
    Promise.all([
      fetch('sw.js', { cache: 'no-store' }).then(function (r) { return r.text(); }),
      fetch(SITE + 'sw.js', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }),
    ]).then(function (v) {
      var mine = buildOf(v[0]), site = buildOf(v[1]);
      if (mine && site && mine !== 'dev' && mine !== site) show();
    }).catch(function () { /* 인터넷 없음 등 — 조용히 넘어간다 */ });
  }
  addEventListener('load', function () { setTimeout(check, 4000); });
})();
