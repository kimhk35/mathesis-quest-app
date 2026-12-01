// 입구 화면: 아카데메이아 문, 새 모험, 이어 하기, 저장 칸 고르기, 이름 짓기, 전시관 단추(장을 하나라도 끝낸 뒤)
import { TIERS } from '../rules/tier.js';
import { UI, fill } from '../data/ui-text.js';
import { newGame, saveSlot, loadSlot, listSlots } from '../state.js';
import { makeSaveFile, saveFileName, readSaveFile } from '../rules/save-file.js';
import { installMode, promptInstall, onInstallChange, showIOSGuide, isIOS } from '../pwa.js';
import { svg } from './dom.js';
import { artUrl } from './art.js';

const MOTTO = '기하학을 모르는 자 이 문으로 들어오지 말라';
const SVG_NS = 'http://www.w3.org/2000/svg';
// 전시관 규칙(rules/museum.js)은 도시 자료를 함께 불러 무거우므로 첫 화면이 뜬 뒤에 불러온다.
const museumRules = () => import('../rules/museum.js');

function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  const { class: cls, text, ...rest } = props;
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  for (const [k, v] of Object.entries(rest)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}

function gate() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 240');
  svg.setAttribute('class', 'gate');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '아카데메이아의 문');
  svg.innerHTML = `
    <g fill="none" stroke="var(--gold)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M30 230 V100 A70 70 0 0 1 170 100 V230"/>
      <path d="M48 230 V102 A52 52 0 0 1 152 102 V230" stroke-width="1.5" stroke="var(--gold-3)"/>
      <path d="M20 230 H180"/>
      <path d="M100 30 L116 62 H84 Z" stroke-width="2"/>
      <circle cx="100" cy="132" r="26" stroke-width="2"/>
      <path d="M100 106 V158 M74 132 H126" stroke-width="1.2" stroke="var(--gold-3)"/>
    </g>`;
  return svg;
}

export function mount(root, ctx) {
  const { storage, go } = ctx;
  const sec = el('section', { class: 'screen' });
  root.append(sec);

  function frame(...kids) {
    sec.replaceChildren();
    sec.classList.toggle('has-art', !!kids[0]?.classList?.contains('title-art'));
    if (!storage.persistent) {
      sec.append(el('div', { class: 'banner', role: 'status', text: '이 브라우저에서는 저장되지 않아요. 일반 창에서 열어 주세요.' }));
    }
    sec.append(...kids);
  }

  let view = 'main';
  function showMain() {
    view = 'main';
    const hasSave = listSlots(storage).some(Boolean);
    const btns = el('div', { class: 'stack' });
    const newBtn = el('button', { class: 'btn primary', type: 'button', text: '새 모험' });
    newBtn.addEventListener('click', () => showSlots('new'));
    btns.append(newBtn);
    if (hasSave) {
      const contBtn = el('button', { class: 'btn', type: 'button', text: '이어 하기' });
      contBtn.addEventListener('click', () => showSlots('continue'));
      btns.append(contBtn);
    }
    // 보조 단추(작게, 한 줄): 인트로 다시 보기 · 저장 파일 가져오기(저장이 없을 때) · 앱으로 설치(설치할 수 있을 때)
    const sub = el('div', { class: 'title-sub' });
    const introBtn = el('button', { class: 'btn ghost', type: 'button', text: UI.intro.replay });
    introBtn.addEventListener('click', () => go('intro', { next: { screen: 'title' } }));
    sub.append(introBtn);
    // 저장이 하나도 없을 때: 다른 기기·브라우저에서 내보낸 저장 파일을 가져오는 길
    if (!hasSave && storage.persistent) {
      const impBtn = el('button', { class: 'btn ghost', type: 'button', text: UI.saveFile.importMain });
      impBtn.addEventListener('click', () => showSlots('continue'));
      sub.append(impBtn);
    }
    const mode = installMode();
    if (mode) {
      const A = UI.app;
      const inst = el('button', { class: 'btn ghost install', type: 'button', 'data-install': mode, title: A.installHint },
        svg('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }),
        el('span', { text: A.install }));
      inst.addEventListener('click', () => (mode === 'ios' ? showIOSGuide(inst) : promptInstall()));
      sub.append(inst);
    }
    // 설치 앱 내려받기 쪽(설계서 10.18 ⑤): 웹에서만. 앱(app-shell.js가 __MQ_APP__ 표시) 안에서는 숨긴다.
    btns.append(sub);
    if (!window.__MQ_APP__) {
      btns.append(el('a', { class: 'title-app-link', href: 'download/', title: UI.app.downloadHint, text: UI.app.download }));
    }
    // 전시관(설계서 10.18): 어느 저장 칸에서든 장을 하나라도 끝냈거나 전시관 기록이 기억하면 보조 줄 맨 앞에 나타난다.
    museumRules().then((m) => {
      const states = [1, 2, 3].map((n) => loadSlot(n, storage));
      // 저장 칸의 별을 기록 칸에 기억해 둔다 — 이 화면에서 새 모험으로 칸을 덮어써도 별이 남게
      const stored = m.loadMuseum(storage);
      const mus = m.rememberStars(stored, states);
      if (mus !== stored) m.saveMuseum(storage, mus);
      if (view !== 'main' || !sub.isConnected || !m.museumOpen(mus, states)) return;
      const mb = el('button', { class: 'btn ghost museum-open', type: 'button', text: UI.museum.open, title: UI.museum.openHint });
      mb.addEventListener('click', () => go('museum'));
      sub.prepend(mb);
    }).catch(() => { /* 불러오지 못하면 단추 없이 */ });
    // 뒤에 깔리는 그린 그림(인트로 마지막 컷 — 금실 고리와 엘레아 바다). 글자는 그림 위 어두운 막 위에
    const art = el('div', { class: 'title-art', 'aria-hidden': 'true' }, el('img', { src: artUrl('intro-8'), alt: '', decoding: 'async' }));
    frame(art, gate(), el('h1', { text: '수학사 모험' }), el('p', { class: 'motto', text: MOTTO }), btns);
  }
  // 설치 가능 여부가 늦게 알려지면(beforeinstallprompt) 첫 화면을 다시 그린다.
  const offInstall = onInstallChange(() => { if (view === 'main') showMain(); });

  // ── 저장 파일 내보내기·가져오기(이어 하기 화면)
  const F = UI.saveFile;
  const picker = el('input', { class: 'save-file-input', type: 'file', hidden: '', tabindex: '-1', 'aria-hidden': 'true' });
  // 아이폰·아이패드는 모르는 확장자(.mqsave)를 accept에 쓰면 파일을 고를 수 없게 막는 일이 있어 거르지 않는다.
  if (!isIOS()) picker.setAttribute('accept', '.mqsave,.json,application/json');
  let pickFor = null;
  let msg = null; // 다음 저장 칸 화면에 띄울 알림 {ok, text}

  async function exportSlot(n, info) {
    const s = loadSlot(n, storage);
    if (!s) return showSlots('continue');
    // 전시관 기록도 함께 담는다(다른 기기로 옮길 때 같이 가게). 못 불러오면 저장만.
    let museum = null;
    try { const m = await museumRules(); museum = m.rememberStars(m.loadMuseum(storage), [1, 2, 3].map((k) => loadSlot(k, storage))); } catch { /* 저장만 */ }
    const body = JSON.stringify(makeSaveFile(s, info?.savedAt ?? Date.now(), museum));
    // octet-stream: 사파리가 .json을 덧붙이지 않게
    const url = URL.createObjectURL(new Blob([body], { type: 'application/octet-stream' }));
    const a = el('a', { href: url, download: saveFileName(n) });
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    msg = { ok: true, text: fill(F.exported, { n }) };
    showSlots('continue');
  }

  function pickImport(n) {
    pickFor = n;
    picker.value = '';
    picker.click();
  }
  picker.addEventListener('change', async () => {
    const file = picker.files?.[0];
    const n = pickFor;
    picker.value = '';
    if (!file || n == null) return;
    let text;
    try { text = await file.text(); } catch { msg = { ok: false, text: F.fail.read }; return showSlots('continue'); }
    const r = readSaveFile(text);
    if (!r.ok) { msg = { ok: false, text: F.fail[r.reason] ?? F.fail.state }; return showSlots('continue'); }
    const old = listSlots(storage)[n - 1];
    if (old) showConfirm(n, old, r);
    else writeImport(n, r);
  });

  async function writeImport(n, r) {
    const ok = saveSlot(n, r.state, storage, r.savedAt ?? Date.now());
    // 파일에 전시관 기록이 있으면 이 기기의 기록과 합친다(더 좋은 쪽을 남김)
    if (ok && r.museum) {
      try { const m = await museumRules(); m.saveMuseum(storage, m.mergeMuseum(m.loadMuseum(storage), r.museum)); } catch { /* 기록은 그대로 */ }
    }
    msg = ok ? { ok: true, text: fill(F.imported, { n, name: r.state.name, level: r.state.level }) } : { ok: false, text: F.fail.write };
    showSlots('continue');
  }

  function showConfirm(n, old, r) {
    view = 'confirm';
    const yes = el('button', { class: 'btn', type: 'button', text: F.confirmYes });
    const no = el('button', { class: 'btn ghost', type: 'button', text: F.confirmNo });
    yes.addEventListener('click', () => writeImport(n, r));
    no.addEventListener('click', () => showSlots('continue'));
    frame(el('h2', { text: fill(F.confirmTitle, { n }) }),
      el('p', { class: 'save-confirm', text: fill(F.confirmBody, { n, old: old.name, oldLevel: old.level, name: r.state.name, level: r.state.level }) }),
      el('div', { class: 'stack' }, yes, no));
    no.focus();
  }

  function showSlots(mode) {
    view = mode;
    const list = el('div', { class: 'stack' });
    listSlots(storage).forEach((info, i) => {
      const n = i + 1;
      const b = el('button', { class: 'btn', type: 'button', text: `${n}번 칸` });
      b.append(el('small', { text: info ? `${info.name} · 레벨 ${info.level}` : '비어 있음' }));
      if (mode === 'continue' && !info) b.disabled = true;
      b.addEventListener('click', () => {
        if (mode === 'continue') {
          const s = loadSlot(n, storage);
          if (!s) return showSlots(mode);
          ctx.state = s; ctx.slot = n;
          // 도시 안에서 저장됐으면 그 도시로 바로 돌아간다.
          if (s.place?.at === 'city' && s.place.city) go('city', { city: s.place.city });
          else go('map');
        } else {
          showName(n, info);
        }
      });
      if (mode !== 'continue' || !storage.persistent) { list.append(b); return; }
      const tools = el('div', { class: 'slot-tools' });
      if (info) {
        const ex = el('button', { class: 'btn ghost', type: 'button', 'data-act': 'export', text: F.export, 'aria-label': fill(F.slotLabel, { n, a: F.export }) });
        ex.addEventListener('click', () => exportSlot(n, info));
        tools.append(ex);
      }
      const im = el('button', { class: 'btn ghost', type: 'button', 'data-act': 'import', text: F.import, 'aria-label': fill(F.slotLabel, { n, a: F.import }) });
      im.addEventListener('click', () => pickImport(n));
      tools.append(im);
      list.append(el('div', { class: 'slot-row', 'data-slot': String(n) }, b, tools));
    });
    const back = el('button', { class: 'btn ghost', type: 'button', text: '뒤로' });
    back.addEventListener('click', showMain);
    const kids = [el('h2', { text: mode === 'continue' ? '어느 모험을 이어 할까요?' : '저장 칸을 고르세요' })];
    if (mode === 'continue' && storage.persistent) {
      const live = el('p', { class: `save-msg${msg ? (msg.ok ? ' ok' : ' bad') : ''}`, role: 'status', 'aria-live': 'polite', text: msg?.text ?? '' });
      msg = null;
      kids.push(live, list, el('p', { class: 'save-note', text: F.note }), picker);
    } else kids.push(list);
    kids.push(back);
    frame(...kids);
  }

  function showName(n, existing) {
    view = 'name';
    const input = el('input', { class: 'field', type: 'text', maxlength: '8', placeholder: '이름 (1~8글자)', 'aria-label': '이름', autocomplete: 'off' });
    const start = el('button', { class: 'btn primary', type: 'button', text: '시작' });
    const back = el('button', { class: 'btn ghost', type: 'button', text: '뒤로' });
    const refresh = () => { start.disabled = [...input.value.trim()].length < 1; };
    input.addEventListener('input', refresh);
    refresh();
    const begin = () => {
      const name = input.value.trim();
      const len = [...name].length;
      if (len < 1 || len > 8) return;
      showTier(n, name);
    };
    start.addEventListener('click', begin);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !start.disabled) begin(); });
    back.addEventListener('click', () => showSlots('new'));
    const kids = [el('h2', { text: '이름을 지어 주세요' }), input];
    if (existing) kids.push(el('p', { class: 'hint', text: `${n}번 칸의 옛 모험(${existing.name})은 지워져요.` }));
    kids.push(el('div', { class: 'stack' }, start, back));
    frame(...kids);
    input.focus();
  }

  // 이름 다음: 난이도(눈높이) 고르기
  function showTier(n, name) {
    const T = UI.tier;
    const list = el('div', { class: 'stack' });
    let adultBtn = null;
    // 아직 아무것도 고르지 않았으므로 어느 카드도 금색으로 채우지 않는다(점검 F3 — 성인 카드가 이미 고른 것처럼 보였다).
    // 초점만 기본값(성인, newGame의 기본 난이도)에 둔다: 이름 칸에서 Enter를 이어 누르는 사람은 예전처럼 성인으로 시작한다.
    TIERS.forEach((t) => {
      const b = el('button', { class: 'btn', type: 'button', 'data-tier': t.id, text: t.name });
      b.append(el('small', { text: t.hint }));
      b.addEventListener('click', () => beginAdventure(n, name, t.id));
      if (t.id === 'adult') adultBtn = b;
      list.append(b);
    });
    const back = el('button', { class: 'btn ghost', type: 'button', text: '뒤로' });
    back.addEventListener('click', () => showName(n, listSlots(storage)[n - 1]));
    frame(el('h2', { text: T.title }), el('p', { class: 'hint', text: T.sub }), list, back);
    adultBtn?.focus();
  }

  // 난이도까지 정해지면 모험이 시작된다: 인트로(그림 8컷)를 보고 지도로 간다.
  function beginAdventure(n, name, tier) {
    const s = newGame(name, tier);
    saveSlot(n, s, storage);
    ctx.state = s; ctx.slot = n;
    go('intro', { next: { screen: 'map' } });
  }

  showMain();
  return () => { offInstall(); sec.remove(); };
}
