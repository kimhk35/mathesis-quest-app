// 주소 뒤에 붙이는 캐시 꼬리표(?v=파일해시8자). 목록에 없으면 '' — 주소를 깨뜨리지 않는다.
// 주소 틀 글자(템플릿 문자열)는 건드리지 않고, 이 꼬리표를 따로 이어 붙인다.
import { ART_MANIFEST } from './art-manifest.js';

const tag = (h) => (typeof h === 'string' && h ? `?v=${h.slice(0, 8)}` : '');
const has = (o, k) => Object.hasOwn(o ?? {}, k);

export const artStamp = (id) => tag(has(ART_MANIFEST.art, id) ? ART_MANIFEST.art[id] : '');
/** name = `<id>-<size>` (예: 'zeno-720', 'zeno-cut') */
export const portraitStamp = (name) => tag(has(ART_MANIFEST.portraits, name) ? ART_MANIFEST.portraits[name] : '');
/** hash = mp3 내용 해시(game/js/data/voice-stamps.js) */
export const voiceStamp = (hash) => tag(hash);
