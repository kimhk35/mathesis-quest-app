// 「잎 엮기」(대본 03-케랄라 leaf-bind): 그린 베란다(ev-leaf-bundle) 바닥에 야자잎(그린 조각 palm-leaf)들이 흩어져 있다.
// 잎을 끌어(또는 '잎 얹기' 단추로) 오른쪽의 새긴 판 위에 한 장씩 쌓는다 — 세 장을 쌓으면 한 묶음으로 엮이고(금빛이 살짝 돈다) 사건이 끝난다.
// 코드로 그린 모양은 없다: 움직이는 것은 그린 야자잎 조각의 left·top·rotate(2D)뿐. 움직임 없음 설정이면 쌓인 모습으로 바로 바뀐다.
// 잎은 화면(보이는 그림) 안에서만 끌린다 — 좁은 화면은 그림이 화면보다 넓어서, 보이는 쪽 안으로 끌어 넣는다.
// 좌표는 그림(1536×1024)에서 잰 값(% = 그림 폭·높이 %): 새긴 판(x 57~88%, y 48~78%) 위 쌓는 자리, 흩어진 잎 더미(x 4~56%)의 오른쪽 가장자리.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { onDrag } from './drag.js';
import { animSet } from './sand-board.js';

export const LEAF_W = 18; // 잎 한 장의 폭(그림 폭 %) — 판 위 그린 잎(약 22%)보다 조금 작게
const ASPECT = 1327 / 179; // 잎 그림(palm-leaf) 몸체의 가로:세로
// 처음 놓인 자리(더미의 오른쪽 가) — 첫 잎이 맨 위. 쌓이는 자리(판 위, 위로 한 장씩 조금 올라간다)
export const START = [{ x: 52.5, y: 50.5, rot: -4 }, { x: 51.5, y: 56, rot: 3 }, { x: 53, y: 61.5, rot: -7 }]; // 넓은 화면의 단추 묶음(아래 약 66%~)에 가리지 않게 위쪽에
export const STACK = [{ x: 66, y: 63, rot: 30 }, { x: 67, y: 61.5, rot: 26 }, { x: 68, y: 60, rot: 34 }];
const TAKE = 13; // 쌓는 자리에서 이 안(그림 폭 %)에 놓으면 쌓는다
const MOVE_MS = 700;
const BACK_MS = 320;
const EASE = 'cubic-bezier(.3,.6,.3,1)';
const RATIO = 1536 / 1024;

export function make({ stage, T, sfx, def, done, say = () => {} }) {
  const total = def?.presses ?? 3;
  const reduced = reducedMotion();
  const leaves = Array.from({ length: total }, (_, i) => {
    const e = el('div', { class: 'lb-leaf', 'aria-hidden': 'true' });
    e.style.backgroundImage = `url("${artUrl('palm-leaf')}")`;
    e.style.width = `${LEAF_W}%`;
    return e;
  });
  const tag = el('p', { class: 'ev-tag lb-tag on', 'aria-hidden': 'true', text: T.hint });
  const node = el('div', { class: 'ev-layer ev-leaf-bind' }, ...leaves, tag);
  const anims = animSet();
  let count = 0; // 쌓은 잎 수

  const put = (leaf, p) => Object.assign(leaf.style, { left: `${p.x}%`, top: `${p.y}%`, rotate: `${p.rot}deg` });
  const where = (leaf) => ({ x: parseFloat(leaf.style.left), y: parseFloat(leaf.style.top), rot: parseFloat(leaf.style.rotate) || 0 });
  function mark() {
    leaves.forEach((l, i) => {
      l.classList.toggle('set', i < count);
      l.classList.toggle('next', i === count);
      l.style.zIndex = i < count ? String(3 + i) : i === count ? '2' : '1';
    });
    node.classList.toggle('bound', count >= total);
  }
  leaves.forEach((l, i) => put(l, START[i]));
  mark();
  say(T.hint);

  function glide(leaf, from, to, ms) {
    if (reduced || !ms) return null;
    return anims.add(leaf.animate([
      { left: `${from.x}%`, top: `${from.y}%`, rotate: `${from.rot}deg` },
      { left: `${to.x}%`, top: `${to.y}%`, rotate: `${to.rot}deg` },
    ], { duration: ms, easing: EASE }));
  }
  function announce() {
    const text = T.tags[count - 1];
    tag.textContent = text;
    say(text);
  }

  // 끌 때 잎이 머물 수 있는 그림 % 범위: 그림 ∩ 화면 ∩ 대화 상자 위
  function room(leaf) {
    const r = stage.getBoundingClientRect();
    const box = stage.closest('.talk-screen')?.querySelector('.talk-box')?.getBoundingClientRect();
    const right = Math.min(r.right, document.documentElement.clientWidth);
    const bottom = Math.min(r.bottom, box ? box.top : Infinity, window.innerHeight);
    const rot = (((parseFloat(leaf.style.rotate) || 0) * Math.PI) / 180);
    const w = (LEAF_W / 100) * r.width;
    const h = w / ASPECT;
    const ex = (Math.abs(w * Math.cos(rot)) + Math.abs(h * Math.sin(rot))) / 2;
    const ey = (Math.abs(w * Math.sin(rot)) + Math.abs(h * Math.cos(rot))) / 2;
    return {
      x0: ((Math.max(r.left, 0) + ex - r.left) / r.width) * 100, x1: ((right - ex - r.left) / r.width) * 100,
      y0: ((Math.max(r.top, 0) + ey - r.top) / r.height) * 100, y1: ((bottom - ey - r.top) / r.height) * 100,
    };
  }
  const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));

  function lay(i, animate) {
    const leaf = leaves[i];
    const from = where(leaf);
    anims.finishAll();
    put(leaf, STACK[i]);
    if (animate) return glide(leaf, from, STACK[i], MOVE_MS);
    return null;
  }

  return {
    node,
    label: () => T.act,
    act() {
      if (count >= total) return;
      const i = count;
      count += 1;
      sfx('stop');
      const a = lay(i, true);
      mark();
      announce();
      if (count < total) return;
      if (a) a.finished.then(() => { if (node.isConnected) done(); }, () => {});
      else done();
    },
    // 끌기: 다음 잎(.next)을 잡아 끈다. 쌓는 자리 가까이(그림 폭 13% 안)에 놓으면 쌓는다. 아니면 처음 자리로 돌아간다.
    drag(onUnit) {
      let grab = null;
      leaves.forEach((leaf, i) => onDrag(leaf, stage, {
        start(p) {
          if (i !== count) return;
          anims.finishAll();
          const w = where(leaf);
          grab = { dx: p.x - w.x, dy: p.y - w.y };
          leaf.classList.add('held');
          tag.classList.remove('on');
        },
        move(p) {
          if (!grab || i !== count) return;
          const rm = room(leaf);
          put(leaf, { x: clamp(p.x - grab.dx, rm.x0, rm.x1), y: clamp(p.y - grab.dy, rm.y0, rm.y1), rot: where(leaf).rot });
        },
        end(p, cancelled) {
          if (!grab) return;
          grab = null;
          leaf.classList.remove('held');
          tag.classList.add('on');
          const at = where(leaf);
          const tgt = STACK[i];
          if (!cancelled && Math.hypot(at.x - tgt.x, (at.y - tgt.y) / RATIO) <= TAKE) { onUnit(); return; }
          put(leaf, START[i]);
          glide(leaf, at, START[i], BACK_MS);
        },
      }));
    },
    finish() {
      anims.finishAll();
      while (count < total) { put(leaves[count], STACK[count]); count += 1; }
      mark();
      announce();
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
