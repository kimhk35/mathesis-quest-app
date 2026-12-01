// 인트로(그림 8컷 · 해설 더빙). 원본 = docs/대본/00-인트로.md (확정 2026-10-21) — 대사·길이는 그 파일 그대로.
// 컷 id = 그림 id(game/assets/art/<id>.webp) = 목소리 열쇠 앞부분(assets/voice/intro/<id>-<줄 번호>.mp3).
// who: 'narration' = 해설, 'npc:목소리' = 낯선 목소리(정체는 10장 할레에서 회수).
// title: true 인 컷은 그림 한가운데 빈 곳에 제목(UI.intro.title·sub)을 얹고 자막 상자는 숨긴다.
const N = 'narration';
const V = 'npc:목소리';

export const INTRO = {
  cuts: [
    { id: 'intro-1', art: 'intro-1', ms: 10000, lines: [
      { who: N, text: '모두가 돌아간 밤, 학교 도서관.' },
      { who: N, text: '가장 안쪽 서가에서 금빛이 새어 나왔다.' },
    ] },
    { id: 'intro-2', art: 'intro-2', ms: 13000, lines: [
      { who: N, text: '지도 위의 사람들은 금실로 이어져 있었다.' },
      { who: N, text: '2,400년 동안 하나의 질문을 붙든 사람들.' },
      { who: N, text: '끝없음에도, 끝이 있을까.' },
    ] },
    { id: 'intro-3', art: 'intro-3', ms: 13000, lines: [
      { who: N, text: '시작은 바닷가 도시 엘레아, 제논의 질문이었다.' },
      { who: N, text: '끝없이 쪼개면, 끝에 닿을 수 있는가?' },
      { who: N, text: '답이 나지 않자, 질문의 그림자가 빠져나왔다.' },
    ] },
    { id: 'intro-4', art: 'intro-4', ms: 14000, lines: [
      { who: N, text: '그림자는 답 없는 질문을 먹고 자랐다.' },
      { who: N, text: '모래 위의 원, 야자잎 책, 칠판의 곡선을 지나며' },
      { who: N, text: '사람과 사람을 잇던 금실을 갉아먹었다.' },
    ] },
    { id: 'intro-5', art: 'intro-5', ms: 11000, lines: [
      { who: N, text: '실이 끊어지자, 초상이 하나씩 빛을 잃었다.' },
      { who: N, text: '이대로라면, 이 이야기는 없던 일이 된다.' },
    ] },
    { id: 'intro-6', art: 'intro-6', ms: 13000, lines: [
      { who: N, text: '그때, 지도 한가운데 엘레아가 빛나며 문이 열렸다.' },
      { who: V, text: '답을 찾아 줄 사람이 필요해.' },
      { who: V, text: '…너라면, 끝까지 물어봐 줄 것 같아.' },
    ] },
    { id: 'intro-7', art: 'intro-7', ms: 9000, lines: [
      { who: N, text: '한 학생이 빛 속으로 손을 뻗었다.' },
    ] },
    { id: 'intro-8', art: 'intro-8', ms: 8000, title: true, lines: [
      { who: N, text: '수학사 모험 — 무한과 극한.' },
    ] },
  ],
};

/** 목소리 도구(spokenLines)가 읽는 모양: 컷 id → 대사 줄. */
export const introScenes = () => Object.fromEntries(INTRO.cuts.map((c) => [c.id, c.lines]));
