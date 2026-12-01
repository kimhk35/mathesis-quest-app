// 3장 놋쇠 눈금판(ev-alt-scale) 위의 금빛 추 — 「더했다 뺐다」(alt-sum.js)·「꼬리 보정」(tail-fix.js)이 같이 쓴다.
// 추는 그린 gold-bob 그림 한 장. 가로 자리 = rules/shapes.js scaleX(값)(그린 잔눈금과 맞춘 그림 %), 뾰족한 끝이 눈금 줄에 닿는다.
// 코드로 그린 눈금·선은 없다. 움직임은 left·rotate(2D)뿐.
import { el } from '../dom.js';
import { artUrl } from '../art.js';
import { scaleX, SCALE } from '../../rules/shapes.js';

// 눈금 줄(놋쇠 띠: 그림 y 47.6~52%, 잔눈금 y 49.8~51.3%)에서 추 끝이 닿는 높이(%), 추 판(정사각)의 폭(그림 폭 %)
export const BOB = { tipY: 49.6, w: 9 };
// 좁은 화면의 '카메라'(--cx): 추의 자리를 따라가되 절반쯤만(가운데 금 눈금도 함께 보이게). 이름표도 카메라 가운데를 따라간다(quest.css)
export const camFor = (x) => +(0.5 + ((x - SCALE.cx) / 100) * 0.6).toFixed(4);

export function makeScale(stage) {
  const img = el('img', { class: 'at-bob-img', src: artUrl('gold-bob'), alt: '', decoding: 'async', draggable: 'false' });
  const bob = el('div', { class: 'at-bob' }, img);
  bob.style.top = `${BOB.tipY}%`;
  bob.style.width = `${BOB.w}%`;
  const tag = el('p', { class: 'ev-tag at-tag', 'aria-hidden': 'true' });
  const mark = el('p', { class: 'ev-tag on at-mark', 'aria-hidden': 'true', text: 'π/4' });
  const node = el('div', { class: 'ev-layer ev-alt-scale' }, mark, bob, tag);
  const put = (v) => { bob.style.left = `${scaleX(v)}%`; };
  /** 추의 지금 가로 자리(그림 폭 %) — 움직이는 도중에도 */
  const nowX = () => (parseFloat(getComputedStyle(bob).left) / node.clientWidth) * 100;
  const say = (s) => { tag.textContent = s; tag.classList.add('on'); };
  let cx = Number(stage?.style.getPropertyValue('--cx')) || 0.5;
  /** 카메라를 cx로(animate가 있으면 Web Animations로 같은 시간 동안 옮긴다 — 탭이 가려지면 함께 멈춘다) */
  const camera = (to, anims, ms, easing) => {
    const old = cx;
    cx = to;
    stage?.style.setProperty('--cx', String(to));
    if (anims && ms && old !== to) anims.add(stage.animate([{ '--cx': old }, { '--cx': to }], { duration: ms, easing }));
  };
  return { node, bob, tag, put, nowX, say, camera };
}
