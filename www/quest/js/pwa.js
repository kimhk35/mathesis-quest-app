// 홈 화면 앱(PWA): 서비스 워커 등록 · 새 판 알림 · 설치 단추 상태.
//
// 서비스 워커 켜는 규칙: 공개 주소(localhost·127.0.0.1·[::1]이 아닌 곳)에서는 항상 켠다.
// 내 컴퓨터(개발·시험 서버)에서는 주소에 ?sw=1 이 있을 때만 켠다 — 시험·개발이 옛 보관본에 붙잡히지 않게.
// ?sw=1 없이 내 컴퓨터에서 열면, 예전에 남은 서비스 워커를 지운다.
import { el } from './ui/dom.js';
import { UI } from './data/ui-text.js';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
/** @param {{hostname:string,search:string}} loc */
export const swWanted = (loc = location) => !LOCAL.test(loc.hostname) || new URLSearchParams(loc.search).get('sw') === '1';

// ── 설치 단추
let deferred = null; // beforeinstallprompt 사건(안드로이드·크롬·엣지). 아이폰 사파리에는 없다.
const subs = new Set();
const notify = () => subs.forEach((fn) => { try { fn(); } catch { /* 무시 */ } });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; notify(); });
addEventListener('appinstalled', () => { deferred = null; notify(); });

export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** 'prompt'(바로 설치 창) · 'ios'(공유 → 홈 화면에 추가 안내) · null(단추 숨김: 이미 앱으로 열렸거나 설치할 길이 없음) */
export function installMode() {
  if (isStandalone()) return null;
  if (deferred) return 'prompt';
  if (isIOS()) return 'ios';
  return null;
}
export async function promptInstall() {
  const e = deferred;
  if (!e) return;
  deferred = null;
  try { await e.prompt(); await e.userChoice; } catch { /* 사용자가 닫음 */ }
  notify();
}
/** 설치 가능 여부가 바뀌면 부른다. 돌려받은 함수로 끊는다. */
export function onInstallChange(fn) { subs.add(fn); return () => subs.delete(fn); }

/** 아이폰·아이패드: 공유 → 홈 화면에 추가 안내 창. 닫으면 opener에 초점을 돌린다. */
export function showIOSGuide(opener) {
  const A = UI.app;
  document.querySelector('.ios-veil')?.remove();
  const close = el('button', { class: 'btn primary', type: 'button', text: A.iosClose });
  const share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H6v11h12V9h-2M12 3v12M8.5 6.5 12 3l3.5 3.5"/></svg>';
  const steps = el('ol', { class: 'ios-steps' }, ...A.iosSteps.map((t, i) => {
    const li = el('li', { text: t });
    if (i === 0) li.insertAdjacentHTML('afterbegin', share);
    return li;
  }));
  const box = el('div', { class: 'result sheet ios-guide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ios-title' },
    el('h2', { id: 'ios-title', text: A.iosTitle }), steps, el('p', { class: 'ios-note', text: A.iosNote }), el('div', { class: 'actions' }, close));
  const veil = el('div', { class: 'result-veil ios-veil' }, box);
  const done = () => { veil.remove(); document.removeEventListener('keydown', onKey, true); opener?.focus?.({ preventScroll: true }); };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); done(); }
    else if (e.key === 'Tab') { e.preventDefault(); close.focus(); } // 단추가 하나뿐 — 초점을 안에 가둔다
  };
  close.addEventListener('click', done);
  veil.addEventListener('click', (e) => { if (e.target === veil) done(); });
  document.addEventListener('keydown', onKey, true);
  document.body.append(veil);
  close.focus({ preventScroll: true });
  return done;
}

// ── 새 판 알림
let wantReload = false;
/** 새 판 알림 띄우기(시험에서도 부른다). worker = 기다리는 새 서비스 워커 */
export function showUpdate(worker) {
  if (document.querySelector('.update-toast')) return;
  const A = UI.app;
  const btn = el('button', { class: 'btn primary', type: 'button', text: A.reopen });
  const bar = el('div', { class: 'update-toast', role: 'status' },
    el('p', {}, el('b', { text: A.update }), el('small', { text: A.updateSub })), btn);
  btn.addEventListener('click', () => {
    btn.disabled = true;
    wantReload = true;
    worker.postMessage({ type: 'skip-waiting' }); // → 새 판이 일을 맡으면(controllerchange) 한 번 다시 연다
  });
  document.body.append(bar);
}

/** 서비스 워커를 등록한다(규칙은 위). 등록하지 않으면 null. */
export async function startSW() {
  const sw = navigator.serviceWorker;
  if (!sw) return null;
  if (!swWanted()) {
    try { for (const r of await sw.getRegistrations()) await r.unregister(); } catch { /* 무시 */ }
    return null;
  }
  let reloaded = false;
  sw.addEventListener('controllerchange', () => {
    // 첫 설치 때도 controllerchange가 온다(clients.claim) — 그때는 다시 열지 않는다.
    if (!wantReload || reloaded) return;
    reloaded = true;
    location.reload();
  });
  let reg;
  try { reg = await sw.register('./sw.js', { updateViaCache: 'none' }); } catch { return null; }
  const watch = (w) => {
    if (!w) return;
    const check = () => { if (w.state === 'installed' && sw.controller) showUpdate(w); };
    check();
    w.addEventListener('statechange', check);
  };
  if (reg.waiting && sw.controller) showUpdate(reg.waiting);
  watch(reg.installing);
  reg.addEventListener('updatefound', () => watch(reg.installing));
  // 오래 켜 둔 앱도 새 판을 알아채게: 화면으로 돌아올 때마다 확인한다.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  return reg;
}
