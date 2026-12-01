// 한국어 조사 고르기(순수 함수). pair는 '받침 있을 때/없을 때' — '이/가' '은/는' '을/를' '과/와' '으로/로'.
// '으로/로'는 ㄹ 받침 뒤에도 '로'. 한글이 아닌 끝 글자: 숫자는 읽는 소리로, 그 밖은 '이(가)'처럼 둘 다 적는다.
const DIGIT_FINAL = { 0: 21, 1: 8, 2: 0, 3: 16, 4: 0, 5: 0, 6: 1, 7: 8, 8: 8, 9: 0 }; // 영 일 이 삼 사 오 육 칠 팔 구

// 끝 글자의 받침 번호(0 = 없음, 8 = ㄹ). 알 수 없으면 null.
function finalOf(word) {
  const ch = String(word ?? '').trim().slice(-1);
  if (!ch) return null;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  if (ch in DIGIT_FINAL) return DIGIT_FINAL[ch];
  return null;
}

export function particle(word, pair) {
  const [withF, withoutF] = pair.split('/');
  const f = finalOf(word);
  if (f == null) return `${withF}(${withoutF})`;
  if (withoutF === '로') return f === 0 || f === 8 ? '로' : withF;
  return f === 0 ? withoutF : withF;
}

export const josa = (word, pair) => `${word ?? ''}${particle(word, pair)}`;

/** '{t}' · '{t:이/가}' 자리 채우기. 모르는 자리는 그대로 둔다. */
export function fillTemplate(s, vars) {
  return s.replace(/\{(\w+)(?::([^{}/]+\/[^{}]+))?\}/g, (m, k, pair) => {
    if (!(k in vars)) return m;
    return pair ? josa(String(vars[k]), pair) : String(vars[k]);
  });
}
