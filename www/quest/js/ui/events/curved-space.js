// 「휘어진 공간」(대본 08-괴팅겐-리만 aula-lecture): 보기만 하는 단계형 둘(리만의 대사 한 줄에 누름 하나).
//   그림(ev-curved-space)에 그려진 금박 삼각형은 정삼각형이 아니라서(FLAT_PAINTED, 65°·65°·49°), 금박 그림(fx-gold-leaf)을 정확한 정삼각형(FLAT_TRI)으로
//   오려 그 위에 얹어 완전히 덮는다 — 누르기 전부터 보인다.
//   1번: 금박 정삼각형의 세 꼭짓점 곁에 '60°'×3, 가운데 '합 180°'
//   2번: 금박 공 위 삼각형(fx-sphere-triangle — 북극에서 적도로 내린 두 줄과 적도 4분의 1)이 칠판 오른쪽 빈자리(SPHERE_SPOT)에 2D로 내려앉고,
//        조각에서 잰 세 모서리 곁에 '90°'×3, 가운데 '합 270°'
// 움직임 줄임(정지 그림): 두 삼각형이 나란히, 아래에 '평평한 판: 180°' · '공 위: 270° — 180°보다 크다'.
// 좁은 화면(폰): 그림판을 키우고(.art-stage.ev-zoom, 2D) 카메라를 칠판 오른쪽 빈자리로 옮겨, 같은 금박 정삼각형(FLAT_STACK) 아래 공을 쌓는다 — 둘 다 칠판 위.
//   그림의 큰 삼각형은 같은 칠판의 빈 결을 옮겨 쓴 덮개(.cv-cover)로 덮는다. 정지 그림도 같은 쌓기.
// 움직임은 translate·opacity(2D)뿐(공은 굴리지 않는다 — 3D 없음). 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet, leafSheet } from './sand-board.js';
import { NARROW, put } from './line-order.js';
import { FLAT_TRI, FLAT_STACK, flatTags as flatTagsAt, SPHERE_SPOT, SPHERE_PIECE, spherePlace, cornerTags, CURVED_SPACE as C } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const DROP_MS = 900;
const TAG_MS = 380;
const px = (p) => [(p[0] / W) * 100, (p[1] / H) * 100];

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 2;
  const reduced = reducedMotion();
  const anims = animSet();
  // 금박 정삼각형: 오린 금박(삼각형에 꼭 맞는 상자 안의 위 가운데·왼쪽 아래·오른쪽 아래) — 그림자는 바깥 상자에
  const tri = el('div', { class: 'cv-tri' }, leafSheet('cv-tri-leaf', 'polygon(50% 0%, 0% 100%, 100% 100%)', { pos: '30% 85%', light: 0.92 }));
  // 덮개: 그림에 그려진 큰 삼각형 자리에 같은 칠판의 오른쪽 빈 결(dx만큼 옮겨)을 깐다(좁은 화면에서만 보임)
  const [bx0, by0, bx1, by1] = C.cover.box;
  const cover = el('div', { class: 'cv-cover' });
  put(cover, ...px([bx0, by0]), ((bx1 - bx0) / W) * 100, ((by1 - by0) / H) * 100);
  cover.style.backgroundImage = `url("${artUrl('ev-curved-space')}")`;
  cover.style.backgroundPosition = `calc(var(--w) * ${(-(bx0 + C.cover.dx) / W).toFixed(5)}) calc(var(--h) * ${(-by0 / H).toFixed(5)})`;
  const sphere = el('div', { class: 'cv-sphere' }, el('img', { src: artUrl('fx-sphere-triangle'), alt: '', decoding: 'async', draggable: 'false' }));
  const flatTags = T.flat.map((t, i) => el('span', { class: 'cv-label cv-flat', 'data-i': String(i), text: t }));
  const sphTags = T.sphere.map((t, i) => el('span', { class: 'cv-label cv-sph', 'data-i': String(i), text: t }));
  const sums = T.sums.map((t, i) => el('span', { class: 'cv-label cv-sum', 'data-k': String(i + 1), text: t }));
  const stills = T.still.map((t, i) => el('span', { class: 'cv-label cv-still', 'data-k': String(i + 1), text: t }));
  const tag = el('p', { class: 'ev-tag on cv-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-curved-space ${reduced ? 'still' : 'live'}` }, cover, tri, sphere, ...flatTags, ...sphTags, ...sums, ...(reduced ? stills : []), tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const cx0 = stage.style.getPropertyValue('--cx');
  const mq = globalThis.matchMedia?.(NARROW);
  const plain = () => {
    stage.classList.remove('ev-zoom');
    stage.style.removeProperty('--need');
    if (cx0) stage.style.setProperty('--cx', cx0);
    else stage.style.removeProperty('--cx');
  };
  function place() {
    const m = mq?.matches ? 'narrow' : 'wide';
    node.classList.toggle('stack', m === 'narrow');
    // 좁은 화면: 그림판을 키우고 카메라를 칠판 오른쪽 빈자리로 — 사건이 닫히면 되돌린다(destroy)
    if (m === 'narrow') {
      stage.classList.add('ev-zoom');
      stage.style.setProperty('--need', String(C.narrow.zoom));
      stage.style.setProperty('--cx', String(C.narrow.focus));
    } else plain();
    const T3 = m === 'narrow' ? FLAT_STACK : FLAT_TRI;
    const [top, left, right] = T3;
    put(tri, ...px([left[0], top[1]]), ((right[0] - left[0]) / W) * 100, ((left[1] - top[1]) / H) * 100);
    flatTagsAt(T3, C.flatTag[m]).forEach((p, i) => put(flatTags[i], ...px(p)));
    put(sums[0], ...px([top[0], left[1] - C.sumUp[m]]));
    // 공 조각: 넓은 화면 = 칠판 오른쪽 빈자리, 좁은 화면 = 금박 삼각형 아래
    const spot = m === 'narrow' ? C.narrow.sphere : SPHERE_SPOT;
    const P = spherePlace(spot);
    put(sphere, (P.left / W) * 100, (P.top / H) * 100, (P.size / W) * 100, (P.size / H) * 100);
    const onSphere = (p) => [P.left + p[0] * P.k, P.top + p[1] * P.k];
    const S = cornerTags(SPHERE_PIECE.tri.map(onSphere), C.sphereTag[m]);
    S.corners.forEach((p, i) => put(sphTags[i], ...px(p)));
    put(sums[1], ...px([S.center[0], S.center[1] + P.size * 0.045]));
    // 정지 그림 이름표: 각 삼각형 아래
    put(stills[0], ...px([top[0], C.still[m][0]]));
    put(stills[1], ...px([spot.x, C.still[m][1]]));
  }
  place();
  mq?.addEventListener?.('change', place);

  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    const fresh = [];
    const on = (e) => { if (!e.classList.contains('on')) { e.classList.add('on'); fresh.push(e); } };
    [...flatTags, sums[0]].forEach(on);
    if (reduced) on(stills[0]);
    if (n >= 2) {
      [sphere, ...sphTags, sums[1]].forEach(on);
      if (reduced) on(stills[1]);
    }
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    let delay = 0;
    if (fresh.includes(sphere)) {
      // 공 조각이 위에서 내려앉는다(2D 이동 + 옅기)
      anims.add(sphere.animate([{ translate: '0 -40%', opacity: 0 }, { translate: '0 3%', opacity: 1, offset: 0.75 }, { translate: '0 0', opacity: 1 }], { duration: DROP_MS, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' }));
      delay = DROP_MS * 0.85;
    }
    fresh.filter((e) => e !== sphere).forEach((e, i) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: delay + i * 120, fill: 'backwards' })));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 2), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(2, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancelAll();
      mq?.removeEventListener?.('change', place);
      node.remove();
      if (!stage.closest('.stage-event.off')) plain();
    },
  };
}
