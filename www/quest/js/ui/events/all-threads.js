// 「모두 빛나는 지도」(대본 10-할레 all-glow): 시간 지도 전체(ev-map-all — 나선 액자 열하나와 맨 끝의 빈 쪽)에
// 금실(fx-gold-thread)을 이웃한 액자 사이 길 자리마다 얹고(frameLink — 두 액자 가운데를 잇는 곧은 줄을 액자 둘레에서 자른 것), 게임이 가진 초상을 액자에 얹는다.
// 단계형 두 번(해설 한 줄에 누름 하나), 이름표 없음(대본 — 누름마다 화면 읽기에만 알린다):
//   1번: 엘레아에서 할레까지 이어 붙인 금실 열 가닥이 장 순서대로 하나씩 반짝인다
//   2번: 열한 초상이 한꺼번에 빛나고, 지도 맨 끝의 빈 쪽(그린 빈 쪽을 그 모양대로 오린 밝은 사본)이 은은히 남는다
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로 — 끝 모습 = 모든 금실과 초상이 빛나는 지도, 끝에 빈 쪽.
// 폰: 그림판을 줄여(fitStage) 나선 전체와 빈 쪽이 들게 하고, 카메라(EVENT_FOCUS ev-map-all)를 그 가운데로(9장 edge-clear 폰 규칙). 넓은 화면은 액자가 대화 상자 위에(fitWide).
// 움직임은 opacity·filter·clip-path(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { portrait } from '../../data/people.js';
import { fitStage, fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { threadPiece } from './chair-pair.js';
import { cutPiece } from './line-square.js';
import { ALL_THREADS as A, ATLAS_WHO, MAP_ALL_FRAMES, MAP_ALL_PAGE, frameLink, threadBetween } from '../../rules/shapes.js';

const ONE_MS = 520; // 금실 한 가닥이 반짝이는 시간
const GAP_MS = 230; // 장 순서대로의 사이
const FACE_MS = 900;
const FLASH = 'brightness(1.9) saturate(1.1)';

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 2;
  const reduced = reducedMotion();
  const anims = animSet();
  const unfit = fitStage(stage, A.fit.need);
  const wide = fitWide(stage, A.fit.y);
  const threads = MAP_ALL_FRAMES.slice(1).map((_, i) => threadPiece('ath-thread', threadBetween(...frameLink(i)), A.thick, { 'data-i': String(i) }));
  const faces = ATLAS_WHO.map((who) => el('img', { class: 'ath-face', src: portrait(who, 320), alt: '', decoding: 'sync', draggable: 'false' }));
  const cells = MAP_ALL_FRAMES.map((F, i) => {
    const c = el('div', { class: 'ath-cell', 'data-i': String(i), 'data-who': ATLAS_WHO[i] }, faces[i]);
    putBox(c, { left: F.x - F.rx, top: F.y - F.ry, w: 2 * F.rx, h: 2 * F.ry });
    return c;
  });
  const { e: page, box } = cutPiece('ath-page', 'ev-map-all', MAP_ALL_PAGE);
  putBox(page, box);
  const node = el('div', { class: `ev-layer ev-all-threads ${reduced ? 'still' : 'live'}` }, ...threads, ...cells, page);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const look = (e) => getComputedStyle(e).filter; // 밝기는 quest.css(.ath-*) 한 곳에
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    threads.forEach((t) => t.classList.toggle('on', n >= 1));
    cells.forEach((c) => c.classList.toggle('on', n >= 2));
    page.classList.toggle('on', n >= 2);
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    if (n === 1) {
      const rest = look(threads[0]);
      threads.forEach((t, i) => anims.add(t.animate([{ opacity: 0, filter: rest }, { opacity: 1, filter: FLASH, offset: 0.5 }, { opacity: 1, filter: rest }],
        { duration: ONE_MS, delay: i * GAP_MS, easing: 'ease-in-out', fill: 'backwards' })));
    } else if (n === 2) {
      if (was < 1) threads.forEach((t) => anims.add(t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ONE_MS, fill: 'backwards' })));
      cells.forEach((c) => anims.add(c.animate([{ opacity: 0, filter: 'brightness(.4)' }, { opacity: 1, filter: FLASH, offset: 0.6 }, { opacity: 1, filter: 'brightness(1)' }], { duration: FACE_MS, easing: 'ease-in-out', fill: 'backwards' })));
      anims.add(page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FACE_MS, delay: FACE_MS * 0.6, fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 2), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(2, false); }
      wide.calm(true);
    },
    end() {},
    pause() { anims.pause(); wide.calm(true); },
    resume() { anims.resume(); wide.calm(false); },
    destroy() { anims.cancelAll(); node.remove(); unfit(); wide.undo(); },
  };
}
