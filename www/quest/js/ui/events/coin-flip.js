// 「뒤집히는 동전」(대본 05-상트페테르부르크 gap-egg): 보고만 넘기는 사건. 촛불 켠 밤 탁자(ev-coin-egg) 위에서 그린 동전이
// 앞(coin-front) · 뒤(coin-back)로 번갈아 뒤집힌다(1 − 1 + 1 − 1 + … — 둘씩 묶으면 0, 하나 떼면 1).
// 뒤집기 = 동전 판을 가로로 접었다 펴는 2D scaleX — 판이 가장 얇아질 때 앞·뒤 그림이 바뀐다(두 장을 겹쳐 짙기만 바꿈).
// 뒤집히는 사이, 동전 그림자 속에서 검은 알(mon-both-egg)이 굴러 나와 왼쪽 어둠 속으로 사라진다 → done(다음 줄).
// 끝난 뒤에도 동전은 '끝없이' 뒤집힌다(CSS 되풀이 — 탭이 가려지면 멈추고, 움직임 줄임이면 없음).
// 움직임은 2D 이동·회전·scaleX·짙기뿐. 움직임 줄임이면 끝 모습(앞면 동전, 알은 사라짐)으로 바로 끝낸다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { COIN_EGG } from '../../rules/shapes.js';

const START_MS = 400;
const FLIP_MS = 520; // 한 번 뒤집힘(앞 → 뒤)
const EGG_AT = 2; // 둘째 뒤집힘이 끝날 때 알이 나온다
const PEEK_MS = 500;
const ROLL_MS = 1900;

export function make({ T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const C = COIN_EGG.coin;
  const E = COIN_EGG.egg;
  const face = (id) => el('img', { class: `cf-face ${id === 'coin-front' ? 'front' : 'back'}`, src: artUrl(id), alt: '', decoding: 'async', draggable: 'false' });
  const front = face('coin-front');
  const back = face('coin-back');
  const coin = el('div', { class: 'cf-coin' }, front, back);
  Object.assign(coin.style, { left: `${C.x}%`, top: `${C.y}%`, width: `${C.w}%` });
  const egg = el('img', { class: 'cf-egg', src: artUrl('mon-both-egg'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(egg.style, { left: `${E.from[0]}%`, top: `${E.from[1]}%`, width: `${E.w}%` });
  const tag = el('p', { class: 'ev-tag on cf-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-coin-flip' }, egg, coin, tag);
  let ended = false;

  function side(isBack) { front.style.opacity = isBack ? '0' : '1'; back.style.opacity = isBack ? '1' : '0'; node.dataset.side = isBack ? 'back' : 'front'; }
  function eggGone() { Object.assign(egg.style, { left: `${E.to[0]}%`, top: `${E.to[1]}%`, opacity: '0', rotate: `${E.turn}deg` }); node.dataset.egg = 'gone'; }
  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancelAll();
    side(false);
    coin.style.scale = '';
    eggGone();
    tag.textContent = T.gone;
    say(T.gone);
    node.classList.add('endless'); // 끝없이 뒤집힘(CSS, 움직임 줄임이면 없음)
    done();
  }

  side(false);
  egg.style.opacity = '0';
  node.dataset.egg = 'hidden';
  say(T.start);

  // 한 번 뒤집힘: 판이 접혔다(scaleX 0) 펴지고, 가장 얇을 때 앞·뒤가 바뀐다
  function flip(n) {
    if (ended || !node.isConnected) return;
    sfx('coin');
    const toBack = n % 2 === 0;
    const a = anims.add(coin.animate([{ scale: '1 1' }, { scale: '0.04 1', offset: 0.5 }, { scale: '1 1' }], { duration: FLIP_MS, easing: 'ease-in-out' }));
    const fade = (img, on) => anims.add(img.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 0 : 1, offset: 0.5 }, { opacity: on ? 1 : 0, offset: 0.5 }, { opacity: on ? 1 : 0 }], { duration: FLIP_MS }));
    fade(front, !toBack);
    fade(back, toBack);
    side(toBack);
    a.finished.then(() => {
      if (ended || !node.isConnected) return;
      if (n + 1 === EGG_AT) rollEgg();
      flip(n + 1);
    }, () => {});
  }
  // 동전 그림자 속에서 알이 떠올라(짙어짐) 왼쪽 어둠 속으로 굴러 나가며 옅어진다
  function rollEgg() {
    sfx('seep');
    node.dataset.egg = 'out';
    egg.style.opacity = '1';
    const peek = anims.add(egg.animate([{ opacity: 0, translate: '0 2%' }, { opacity: 1, translate: '0 0' }], { duration: PEEK_MS, easing: 'ease-out' }));
    peek.finished.then(() => {
      if (ended || !node.isConnected) return;
      sfx('whoosh');
      const roll = anims.add(egg.animate([
        { left: `${E.from[0]}%`, top: `${E.from[1]}%`, rotate: '0deg', opacity: 1 },
        { left: `${(E.from[0] + E.to[0]) / 2}%`, top: `${(E.from[1] + E.to[1]) / 2}%`, rotate: `${E.turn / 2}deg`, opacity: 0.85, offset: 0.55 },
        { left: `${E.to[0]}%`, top: `${E.to[1]}%`, rotate: `${E.turn}deg`, opacity: 0 },
      ], { duration: ROLL_MS, easing: 'cubic-bezier(.45,.05,.6,1)' }));
      eggGone();
      roll.finished.then(() => { if (node.isConnected) finishNow(); }, () => {});
    }, () => {});
  }

  if (reduced) queueMicrotask(() => { if (node.isConnected) finishNow(); });
  else clock.after(START_MS, () => flip(0));

  return {
    node,
    label: () => T.label ?? '',
    act() {},
    finish() { finishNow(); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { ended = true; anims.cancelAll(); node.remove(); },
  };
}
