// 큰 인물 대화(설계서 10.12)의 등장인물 그림.
//  - 수학자(PEOPLE_Q에 있는 사람): 배경을 오려 낸 초상(assets/portraits/<id>-cut.webp, 720×960 투명)
//  - 주민: 오려 낸 반신 그림(game/assets/art/bust-*.webp, 배경 투명)
//  - 해설·주인공(나)·그림이 없는 사람: null — 무대에 서지 않고 작은 상자로만 말한다
import { PEOPLE_Q, portrait } from './people.js';
import { artUrl } from '../ui/art.js';

export const BUST_OF = {
  'npc:레온': 'bust-leon',
  'npc:어부': 'bust-fisher',
  'npc:상인': 'bust-merchant',
  'npc:여관 주인': 'bust-innkeeper',
  'npc:리코스': 'bust-lykos',
  'npc:니코': 'bust-niko',
  'npc:장인': 'bust-smith',
  'npc:병사': 'bust-soldier',
  'npc:고빈다': 'bust-govinda',
  'npc:파라메슈바라': 'bust-parameshvara',
  'npc:후추 상인': 'bust-pepper',
  'npc:아누': 'bust-anu',
  'npc:쉼터 주인': 'bust-restkeeper',
  'npc:톰': 'bust-tom',
  'npc:역참 주인': 'bust-postmaster',
  'npc:양철장이': 'bust-tinsmith',
  'npc:해나': 'bust-hannah',
  'npc:올덴부르크': 'bust-oldenburg',
  'npc:사샤': 'bust-sasha',
  'npc:시장 상인': 'bust-amber',
  'npc:카타리나': 'bust-katharina',
  'npc:프리츠': 'bust-fritz',
  'npc:장터 상인': 'bust-got-merchant',
  'npc:민나': 'bust-minna',
  'npc:마르그리트': 'bust-marguerite',
  'npc:카페 주인': 'bust-cafe-owner',
  // 8장 괴팅겐(1854년): 늙은 가우스는 동료 가우스(오린 초상)와 다른 화자, 늙은 프리츠는 6장 프리츠의 마흔두 해 뒤
  'npc:늙은 가우스': 'bust-old-gauss',
  'npc:늙은 프리츠': 'bust-old-fritz',
  // 9장 베를린(1872년)
  'npc:책 장수': 'bust-ber-bookwoman',
  'npc:식당 주인': 'bust-ber-cook',
  'npc:칠판 학생': 'bust-chalk-student',
  // 10장 할레(1891년)
  'npc:소금 장수': 'bust-salt-seller',
  'npc:여관 안주인': 'bust-inn-hostess',
  'npc:대학 사환': 'bust-porter',
};

// 같은 이름의 다른 사람(도시마다 다른 얼굴): 5장 상트페테르부르크·6장 괴팅겐의 '여관 주인'은 1장 엘레아의 여관 주인과 다른 사람이다.
// 7장 파리의 '시장 상인'은 5장 상트페테르부르크의 시장 상인(bust-amber)과 다른 사람이다.
// 8장 괴팅겐(1854년)의 '여관 주인'은 아버지의 여관을 이어받은 사람(gtr-inn) — 6장 여관 주인과 다른 얼굴이다.
export const BUST_IN_CITY = {
  'st-petersburg': { 'npc:여관 주인': 'bust-pet-innkeeper' },
  gottingen: { 'npc:여관 주인': 'bust-got-innkeeper' },
  paris: { 'npc:시장 상인': 'bust-par-merchant' },
  'gottingen-riemann': { 'npc:여관 주인': 'bust-gtr-innkeeper' },
};

/** 화자의 반신 그림 id(그 도시에 따로 정한 얼굴이 있으면 그것) */
export const bustOf = (who, city) => BUST_IN_CITY[city]?.[who] ?? BUST_OF[who];

/** 화자 → 큰 그림 {kind:'portrait'|'bust', src} 또는 null. city = 도시 id(도시마다 다른 얼굴, BUST_IN_CITY) */
export function bigArt(who, city) {
  if (!who || who === 'narration' || who === 'hero') return null;
  const bust = bustOf(who, city);
  if (bust) return { kind: 'bust', src: artUrl(bust) };
  if (PEOPLE_Q[who]) return { kind: 'portrait', src: portrait(who, 'cut') };
  return null;
}
