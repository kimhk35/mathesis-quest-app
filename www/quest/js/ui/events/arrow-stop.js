// 「멈춘 화살」(설계서 10.13 표 3, 장면 gate-intro): ev-arrow-sky 하늘(그림 y 약 28%)을 화살(arrow-fly)이 왼쪽 밖 → 오른쪽 밖으로
// 2.2초마다 되풀이해 난다(살짝 포물선, 2D translate·rotate). '멈춰!'를 누르면 그 자리에 굳고(.frozen) 900ms 뒤 다시 난다.
// 넷째 '멈춰!' 뒤에는 멈춘 채 단추가 '놓기' — 누르면 다시 날아간다. end(): 화살이 다시 들어와 하늘 가운데에 굳고 번쩍인다.
// 진행값 --ap(0~1, @property 숫자)를 Web Animations로 움직이고, 화면에 보이는 그림 범위(--x0·--xs)는 JS가 잰다 —
// 좁은 화면에서도 화살은 보이는 하늘을 가로지르고, 멈출 때는 늘 화면 안에 선다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';

const FLY_MS = 2200;
const SKY_Y = 28; // 그림 높이 %
const E = 0.3; // 화살 판 폭(그림 폭에 대한 비). 판은 3:2, 화살은 판 가로 11.6%~80.3%, 세로 가운데 49%
const ARROW = { x0: 0.116, x1: 0.803, cy: 0.49 };

export function make({ stage, T, clock, sfx }) {
  const img = el('img', { class: 'as-arrow', src: artUrl('arrow-fly'), alt: '', decoding: 'async', draggable: 'false' });
  const arrow = el('div', { class: 'as-fly' }, img);
  arrow.style.width = `${E * 100}%`;
  arrow.style.top = `${SKY_Y - ARROW.cy * E * 100}%`;
  const node = el('div', { class: 'ev-layer ev-arrow' }, arrow);
  node.style.setProperty('--ap', '0.5');

  let range = { vl: 0, vr: 1 };
  // 화면에 보이는 그림 가로 범위(0~1)를 재서 날아가는 길을 맞춘다
  function measure() {
    const box = stage.closest('.backdrop') ?? stage.parentElement;
    const s = stage.getBoundingClientRect();
    const b = box?.getBoundingClientRect();
    if (!s.width || !b?.width) return;
    const vl = Math.max(0, (b.left - s.left) / s.width);
    const vr = Math.min(1, (b.right - s.left) / s.width);
    range = { vl, vr };
    // 판 왼쪽 = (x0 + xs·p)·판 폭. p=0이면 화살 끝이 보이는 왼쪽 밖, p=1이면 꼬리가 오른쪽 밖.
    const start = vl - ARROW.x1 * E - 0.01;
    const stop = vr - ARROW.x0 * E + 0.01;
    node.style.setProperty('--x0', (start / E).toFixed(4));
    node.style.setProperty('--xs', ((stop - start) / E).toFixed(4));
  }
  // 멈춰도 화살이 화면 안에 다 보이는 진행값 범위
  function visibleP() {
    const { vl, vr } = range;
    const start = vl - ARROW.x1 * E - 0.01;
    const span = vr - ARROW.x0 * E + 0.01 - start;
    const half = ((ARROW.x1 - ARROW.x0) / 2) * E + 0.02;
    const c0 = start + ((ARROW.x0 + ARROW.x1) / 2) * E; // p=0일 때 화살 가운데
    const lo = (vl + half - c0) / span;
    const hi = (vr - half - c0) / span;
    return lo < hi ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2];
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
  let dead = false;
  requestAnimationFrame(() => {
    if (dead || !node.isConnected) return; // 첫 그림 틀 전에 사건이 닫혔으면 아무것도 지켜보지 않는다
    measure();
    ro?.observe(stage.closest('.backdrop') ?? stage);
  });

  const reduced = reducedMotion();
  let fly = null; // 되풀이 비행
  let held = [];
  const extras = new Set();
  let unfreeze = null;
  const track = (a) => { extras.add(a); a.finished.then(() => extras.delete(a), () => extras.delete(a)); return a; };

  function startFly() {
    arrow.classList.remove('gone');
    if (reduced) { node.style.setProperty('--ap', '0.5'); return; }
    if (!fly) {
      fly = node.animate([{ '--ap': 0 }, { '--ap': 1 }], { duration: FLY_MS, iterations: Infinity, easing: 'linear' });
    }
    fly.play();
  }
  function flash(from = 'brightness(1.9) drop-shadow(0 0 18px rgba(255,236,170,.95))') {
    if (reduced) return;
    track(img.animate([{ filter: from }, { filter: 'brightness(1.2) drop-shadow(0 0 10px rgba(255,226,150,.75))' }], { duration: 400, easing: 'ease-out' }));
  }
  function freeze() {
    unfreeze?.();
    unfreeze = null;
    if (fly && !reduced) {
      fly.pause();
      const [lo, hi] = visibleP();
      const t = fly.currentTime ?? 0;
      const p = (t % FLY_MS) / FLY_MS;
      const q = Math.min(hi, Math.max(lo, p));
      fly.currentTime = t - (p - q) * FLY_MS;
    }
    arrow.classList.add('frozen');
    flash();
  }
  function release() {
    unfreeze?.();
    unfreeze = null;
    arrow.classList.remove('frozen');
    if (reduced) arrow.classList.add('gone'); // 움직임 줄임: 날아가 버린 모습
    else startFly();
  }

  startFly();
  sfx('whoosh');

  return {
    node,
    label: (k, last) => (last ? T.last : T.act),
    act(k, last) {
      if (last || k >= 4) { release(); sfx('whoosh'); return; }
      freeze();
      sfx('stop');
      if (k < 3) {
        unfreeze = clock.after(900, () => {
          unfreeze = null;
          arrow.classList.remove('frozen');
          if (!reduced) fly?.play();
        });
      }
    },
    finish() { release(); },
    end() {
      unfreeze?.();
      unfreeze = null;
      fly?.cancel();
      fly = null;
      arrow.classList.remove('gone', 'frozen');
      const [lo, hi] = visibleP();
      const mid = Math.min(hi, Math.max(lo, 0.5));
      node.style.setProperty('--ap', String(mid));
      if (reduced) { arrow.classList.add('frozen'); return; }
      const a = track(node.animate([{ '--ap': 0 }, { '--ap': mid }], { duration: 1100, easing: 'cubic-bezier(.15,.75,.3,1)' }));
      sfx('whoosh');
      a.finished.then(() => {
        if (!node.isConnected) return;
        arrow.classList.add('frozen');
        flash('brightness(2.6) drop-shadow(0 0 28px rgba(255,244,200,1))');
        sfx('stop');
      }, () => {});
    },
    pause() {
      held = [fly, ...extras].filter((a) => a && a.playState === 'running');
      held.forEach((a) => a.pause());
    },
    resume() {
      held.forEach((a) => { try { a.play(); } catch { /* 끝남 */ } });
      held = [];
    },
    destroy() {
      dead = true;
      unfreeze?.();
      ro?.disconnect();
      fly?.cancel();
      extras.forEach((a) => a.cancel());
      node.remove();
    },
  };
}
