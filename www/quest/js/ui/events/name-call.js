// 「이름 부르기」(대본 05-상트페테르부르크 pet-boss): 깊은 밤 서재(ev-name-gold) 가운데에 「이름 없는 합」(mon-nameless-sum)이 서 있고,
// 그 앞을 긴 숫자 띠(scroll-strip, 그린 두루마리)가 가로지른다. 숫자(1.6449340668…)는 게임이 띠 위에 글자로 얹는다.
// 단계형 세 번(대본 사건 표 — 줄 하나에 누름 하나):
//   1번: 띠가 왼쪽으로 더 길게 풀린다(같은 그림을 clip-path로 드러냄) — 숫자 1.64493406684822643647…
//   2번: 금박 글자 'π²/6'이 위에서 천천히 내려와 보스 머리 위에 멈춘다("그 위로 금박 글자가 천천히 내려온다").
//   3번(오일러의 외침 "네 이름은 π²/6이다!"): 금박이 띠 위에 내려앉아 빛나고(숫자는 옅어짐), 보스 그림이 흔들린다(대본) —
//   짙기가 출렁이고, 그림이 옆으로 몇 px 떨린 뒤(translateX만, 약 0.6초) 제자리에 멈춘다. 움직임 줄임이면 떨림 없이 짙기 끝 모습만.
// 금박 글자는 금박 그림(fx-gold-leaf)을 글자 모양으로 잘라 얹는다(background-clip: text — 코드로 그린 선·도형 없음).
// 움직임은 top·opacity·clip-path(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { NAME } from '../../rules/shapes.js';

const UNROLL_MS = 1100;
const DESCEND_MS = 1600; // "천천히 내려온다"
const LAND_MS = 800;
const SHAKE_MS = 600; // 3번: 보스 그림의 옆 떨림
const SHAKE_PX = 5;
export const BOSS_LOOK = { calm: 1, flinch: 0.62 };
export const DIGITS_DIM = 0.2; // 3번: 금박 이름 아래 옅어진 숫자

const NARROW = '(max-width:1023px),(orientation:portrait)';
const EDGE = 8; // 좁은 화면: 띠 양 끝과 화면 가장자리 사이(px)

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const B = NAME.boss;
  const S = NAME.strip;
  const G = NAME.gold;
  const boss = el('img', { class: 'nc-boss', src: artUrl('mon-nameless-sum'), alt: '', decoding: 'async', draggable: 'false' });
  const bw = B.h / (B.paint[3] - B.paint[1]); // 판 높이(그림 높이 %) = 판 폭(그림 폭 %) — 판과 그림이 같은 3:2
  Object.assign(boss.style, { left: `${B.x}%`, top: `${B.base}%`, width: `${bw}%`, translate: `-50% -${B.paint[3] * 100}%` });
  const stripImg = el('img', { class: 'nc-strip-art', src: artUrl('scroll-strip'), alt: '', decoding: 'async', draggable: 'false' });
  const digits = el('span', { class: 'nc-digits', text: T.digits[0] });
  const strip = el('div', { class: 'nc-strip' }, stripImg, digits);
  // 좁은 화면(그림 폭의 약 35%만 보임): 띠를 보이는 폭에 맞춰 줄이고 화면 가운데에 둔다(그린 띠 양 끝이 화면 안)
  let sw = S.w;
  let sx = S.x;
  if (stage && globalThis.matchMedia?.(NARROW).matches) {
    const box = stage.parentElement?.getBoundingClientRect();
    const r = stage.getBoundingClientRect();
    if (box?.width && r.width) {
      const fit = ((box.width - 2 * EDGE) / r.width / (S.paint[2] - S.paint[0])) * 100;
      if (fit < sw) {
        sw = +fit.toFixed(3);
        const mid = ((box.left + box.width / 2 - r.left) / r.width) * 100; // 화면 가운데의 그림 자리
        sx = +(mid - (((S.paint[0] + S.paint[2]) / 2) - 0.5) * sw).toFixed(3);
      }
    }
  }
  Object.assign(strip.style, { left: `${sx}%`, top: `${S.y}%`, width: `${sw}%`, translate: `-50% -${((S.paint[1] + S.paint[3]) / 2) * 100}%` });
  strip.style.setProperty('--sw', String(sw / 100));
  const closed = `inset(0 0 0 ${S.start * 100}%)`;
  const open = 'inset(0 0 0 0%)';
  const name = el('span', { class: 'nc-name', text: T.name });
  name.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  Object.assign(name.style, { left: `${G.x}%`, top: `${G.from}%` });
  const tag = el('p', { class: 'ev-tag on nc-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-name-call' }, boss, strip, name, tag);
  let k = 0;

  const unrolled = (on) => {
    stripImg.style.clipPath = on ? open : closed;
    digits.textContent = T.digits[on ? 1 : 0];
    digits.style.left = `${NAME.digits[on ? 1 : 0] * 100}%`;
  };
  const look = (state) => { boss.style.opacity = String(BOSS_LOOK[state]); node.dataset.boss = state; };
  unrolled(false);
  look('calm');
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    const go = animate && !reduced;
    // 1번 이상: 띠가 다 풀림
    if (n >= 1 && was < 1) {
      unrolled(true);
      if (go) {
        anims.add(stripImg.animate([{ clipPath: closed }, { clipPath: open }], { duration: UNROLL_MS, easing: 'cubic-bezier(.3,.7,.4,1)' }));
        anims.add(digits.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: UNROLL_MS }));
      }
    }
    // 2번: 금박 이름이 내려와 머리 위에 멈춤 / 3번: 띠 위에 내려앉아 빛남
    const at = n >= 3 ? G.land : n >= 2 ? G.hover : G.from;
    const from = parseFloat(name.style.top);
    name.style.top = `${at}%`;
    name.classList.toggle('on', n >= 2);
    name.classList.toggle('lit', n >= 3);
    digits.classList.toggle('dim', n >= 3);
    if (go && n === 2 && was < 2) anims.add(name.animate([{ opacity: 0, top: `${G.from}%` }, { opacity: 1, top: `${G.from + (G.hover - G.from) * 0.3}%`, offset: 0.3 }, { opacity: 1, top: `${G.hover}%` }], { duration: DESCEND_MS, easing: 'ease-in-out' }));
    if (go && n >= 3 && was < 3) {
      const start = was >= 2 ? from : G.from;
      anims.add(name.animate([{ opacity: was >= 2 ? 1 : 0, top: `${start}%` }, { opacity: 1, top: `${G.land}%` }], { duration: LAND_MS, easing: 'cubic-bezier(.5,0,.7,1)' }));
      anims.add(digits.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: DIGITS_DIM }], { duration: LAND_MS + 300 }));
    }
    if (n >= 3 && node.dataset.boss !== 'flinch') {
      look('flinch');
      // 이름이 불리자 짙기가 흔들린다(짙기만)
      if (go) anims.add(boss.animate([{ opacity: 1 }, { opacity: 0.3, offset: 0.25 }, { opacity: 0.9, offset: 0.45 }, { opacity: 0.4, offset: 0.65 }, { opacity: 0.85, offset: 0.82 }, { opacity: BOSS_LOOK.flinch }],
        { duration: 1100, delay: LAND_MS * 0.85, easing: 'ease-in-out', fill: 'backwards' }));
      // 보스 그림이 흔들린다: 옆으로만(2D translateX) 짧게 떨린 뒤 멈춤
      if (go) {
        const x = (v) => ({ transform: `translateX(${v}px)` });
        node.dataset.shake = 'on';
        const a = anims.add(boss.animate([x(0), x(-SHAKE_PX), x(SHAKE_PX), x(-SHAKE_PX * 0.8), x(SHAKE_PX * 0.6), x(-SHAKE_PX * 0.3), x(0)],
          { duration: SHAKE_MS, delay: LAND_MS * 0.85, easing: 'linear' }));
        a.finished.then(() => { node.dataset.shake = 'done'; }, () => {});
      }
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
