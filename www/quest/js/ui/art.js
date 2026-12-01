// 그려 둔 배경 그림(3:2, game/assets/art/<id>.webp) 도우미.
// 그림 주소는 반드시 artUrl()로만 만든다 — 한 파일 묶음 도구가 아래 주소 틀 글자를 그대로 찾아 바꾼다.
import { el } from './dom.js';
import { artStamp } from '../data/stamp.js';

export const artUrl = (id) => `assets/art/${id}.webp` + artStamp(id);

/**
 * 장면 배경: 흐린 그림(빈 곳 채움) + 3:2 그림판(.art-stage, 그 안의 % 좌표 = 그림의 % 좌표).
 * 그림판의 크기·위치는 quest.css 의 .backdrop 규칙이 상자 크기(cqw·cqh)로 정한다.
 * id가 없으면 빈 그림판만 돌려준다(그림 없는 도시).
 */
export function backdrop(id, cls = '') {
  const stage = el('div', { class: 'art-stage' });
  // 상자 자체는 숨기지 않는다: 도시 인장 단추가 그림판 안에 들어온다.
  const box = el('div', { class: `backdrop${cls ? ` ${cls}` : ''}` });
  if (!id) { box.append(stage); return box; }
  const url = artUrl(id);
  box.dataset.art = id;
  stage.append(el('img', { class: 'art', src: url, alt: '', decoding: 'async', draggable: 'false' }));
  // 주소를 요소에 직접 단다(CSS 변수로 넘기면 상대 주소가 css/ 기준으로 풀린다).
  const fillLayer = el('div', { class: 'art-fill', 'aria-hidden': 'true' });
  fillLayer.style.backgroundImage = `url("${url}")`;
  box.append(fillLayer, stage);
  return box;
}

/**
 * 밀랍 서판 테두리(유화풍 card-tablet 그림을 border-image로 늘려 씀): 나무틀 + 어두운 밀랍 안쪽.
 * 크기·글자 색은 quest.css 의 .wax 규칙. 그림을 못 읽으면 같은 색의 단색 틀로 보인다.
 */
export function waxTablet(node) {
  node.classList.add('wax');
  node.style.borderImageSource = `url("${artUrl('card-tablet')}")`;
  return node;
}
