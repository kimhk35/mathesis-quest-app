// 「금 가는 알」(대본 06-괴팅겐 crack-egg): 보고만 넘기는 사건. 알 없는 책상(ev-egg-crack) 위로 5장의 검은 알(mon-both-egg)이
// 오른쪽 책상 끝에서 굴러 와 가운데에 멈추고(2D 이동·회전), 잠깐 흔들린 뒤 금 간 알(fx-egg-crack)로 바뀐다(두 알 그림을 겹쳐 짙기만 바꿈).
// 두 알은 판 안 그린 알의 아래 끝·가운데를 맞추고, 조금 크게 그린 금 간 알은 같은 키로 줄인다(rules/shapes.js EGG_CRACK).
// 금이 가면 done → 다음 줄('알 껍데기에 가느다란 금이 한 줄 간다'). 끝 모습 = 책상 위에 멈춘 금 간 알.
// 움직임은 left·rotate·opacity·scale(2D)뿐. 움직임 줄임이면 끝 모습으로 바로 끝낸다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { EGG_CRACK } from '../../rules/shapes.js';

const START_MS = 300;
const ROLL_MS = 2100;
const ROCK_MS = 700; // 멈춘 뒤 흔들림
const HOLD_MS = 350;
const CRACK_MS = 650;

export function make({ T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const E = EGG_CRACK;
  const [wl, , wr, wb] = E.paint.whole;
  const [cl, , cr, cb] = E.paint.crack;
  const egg = (id, cls, w, l, r, b) => {
    const img = el('img', { class: `ec-egg ${cls}`, src: artUrl(id), alt: '', decoding: 'async', draggable: 'false' });
    // 판 안 그린 알의 아래 끝 가운데가 (left, top)에 온다 — 회전도 그 알의 가운데를 축으로
    Object.assign(img.style, { left: `${E.rest[0]}%`, top: `${E.rest[1]}%`, width: `${w}%`, translate: `-${((l + r) / 2) * 100}% -${b * 100}%`, transformOrigin: `${((l + r) / 2) * 100}% ${(b - 0.36) * 100}%` });
    return img;
  };
  const whole = egg('mon-both-egg', 'whole', E.w, wl, wr, wb);
  const crack = egg('fx-egg-crack', 'crack', E.w * E.crackScale, cl, cr, cb);
  const box = el('div', { class: 'ec-at' }, whole, crack);
  const tag = el('p', { class: 'ev-tag on ec-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-egg-crack' }, box, tag);
  let ended = false;
  // 알 둘을 담은 그림판 크기 칸 — 굴러오는 동안 칸째 가로로 옮긴다(translate %, 그림 폭 기준)
  const off = (x) => `${(x - E.rest[0]).toFixed(3)}% 0`;
  const place = (x) => { box.style.translate = off(x); };
  const look = (cracked) => { whole.style.opacity = cracked ? '0' : '1'; crack.style.opacity = cracked ? '1' : '0'; node.dataset.egg = cracked ? 'cracked' : 'whole'; };

  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancelAll();
    place(E.rest[0]);
    box.style.opacity = '1';
    look(true);
    node.dataset.at = 'rest';
    tag.textContent = T.gone;
    say(T.gone);
    done();
  }

  place(E.from[0]);
  look(false);
  box.style.opacity = '0';
  node.dataset.at = 'edge';
  say(T.start);

  function roll() {
    if (ended || !node.isConnected) return;
    sfx('whoosh');
    box.style.opacity = '1';
    place(E.rest[0]);
    node.dataset.at = 'rolling';
    // 오른쪽 책상 끝에서 굴러 와 천천히 멈춘다(돌며 — 마지막에 똑바로 선다)
    anims.add(box.animate([{ translate: off(E.from[0]), opacity: 0 }, { opacity: 1, offset: 0.12 }, { translate: off(E.rest[0]), opacity: 1 }], { duration: ROLL_MS, easing: 'cubic-bezier(.2,.6,.35,1)' }));
    const r = anims.add(whole.animate([{ rotate: `${-E.turn}deg` }, { rotate: '0deg' }], { duration: ROLL_MS, easing: 'cubic-bezier(.2,.6,.35,1)' }));
    r.finished.then(() => {
      if (ended || !node.isConnected) return;
      node.dataset.at = 'rest';
      sfx('stop');
      const rock = anims.add(whole.animate([{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '5deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: ROCK_MS, easing: 'ease-out' }));
      return rock.finished.then(() => new Promise((ok) => clock.after(HOLD_MS, ok)));
    }, () => {}).then(() => {
      if (ended || !node.isConnected) return;
      // 금이 간다: 금 간 알이 짙어지며 알이 한 번 움찔한다
      sfx('stop');
      look(true);
      anims.add(whole.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CRACK_MS, easing: 'ease-in' }));
      anims.add(crack.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CRACK_MS, easing: 'ease-out' }));
      const jolt = anims.add(crack.animate([{ scale: '1' }, { scale: '1.035', offset: 0.35 }, { scale: '1' }], { duration: CRACK_MS, easing: 'ease-out' }));
      jolt.finished.then(() => { if (node.isConnected) finishNow(); }, () => {});
    }, () => {});
  }

  if (reduced) queueMicrotask(() => { if (node.isConnected) finishNow(); });
  else clock.after(START_MS, roll);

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
