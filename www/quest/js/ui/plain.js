import { UI, fill } from '../data/ui-text.js';
// MATHESIS 자료 글(HTML 엔티티·<sup>·KaTeX $…$)을 textContent로 안전하게 보일 평문으로 바꾼다.
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' };
const TEX = { pi: 'π', infty: '∞', sum: 'Σ', Sigma: 'Σ', varepsilon: 'ε', epsilon: 'ε', delta: 'δ', cdot: '·', int: '∫', le: '≤', ge: '≥', times: '×' };

function tex(s) {
  return s
    .replace(/(\d)\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 $2/$3')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
    .replace(/\\([A-Za-z]+)\s?/g, (m, name) => TEX[name] ?? name)
    .replace(/[{}]/g, '');
}

export function plain(s) {
  if (s == null) return '';
  let out = String(s)
    .replace(/<sup>(.*?)<\/sup>/g, '^$1')
    .replace(/<[^>]*>/g, '');
  out = out.replace(/\$([^$]*)\$/g, (m, inner) => tex(inner)).replace(/\$/g, '');
  out = out.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENT[e] ?? m;
  });
  return out.replace(/\s+/g, ' ').trim();
}

/** 생몰 연도. ca(MATHESIS): 0 = 정확, 1 = 태어난 해가 대략, 2 = 두 해 모두 대략 → '경'. */
export function lifespan(p) {
  if (!p || p.b == null) return '';
  const Y = UI.years;
  const year = (y, approx) => fill(y < 0 ? Y.bc : Y.ad, { n: Math.abs(y) }) + (approx ? Y.approx : '');
  const ca = p.ca ?? 0;
  const birth = year(p.b, ca >= 1);
  return p.d == null ? fill(Y.alive, { b: birth }) : fill(Y.span, { b: birth, d: year(p.d, ca >= 2) });
}
