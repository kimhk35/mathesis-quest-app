// 점검 F8: 첫 도시(1장 엘레아) 첫 장면 그림 미리 받기.
// 느린 인터넷에서 지도 → 엘레아에 들어가면 1장 그림을 받느라 약 6초 기다렸다 → 인트로(약 93초)를 보는 동안과,
// 처음 도시에 들어가기 전의 지도 화면에서 낮은 우선순위로 미리 받아 둔다.
//  - 받는 것: 도시 그림(도착 장면 무대) · 첫 본 이야기 장소 그림(학당) · 두 장면의 사건 그림 · 두 장면 화자의 큰 그림(초상·반신)과 대사 상자 얼굴
//  - <img>처럼 서비스 워커를 거치므로(sw.js — 꼬리표 붙은 그림은 '보관함 먼저') 받은 파일이 그 보관함에 들어가고, 들어갈 때 다시 받지 않는다
//  - 한 번만(같은 주소는 다시 부르지 않음), 이미 보관함에 있으면 건너뜀, 데이터 절약 모드(navigator.connection.saveData)면 아예 받지 않는다
import { artUrl } from './art.js';
import { bigArt } from '../data/cast.js';
import { speaker } from './talkbox.js';
import { ELEA } from '../data/cities/elea.js';

const asked = new Set();
const live = new Set(); // 받는 동안 그림 객체를 붙잡아 둔다

/** 도시의 첫 장면들(들어올 때 장면 + 첫 본 이야기 장면)에 쓰이는 그림 주소 */
export function firstSceneArt(city = ELEA) {
  const urls = [];
  const add = (u) => { if (u && !urls.includes(u)) urls.push(u); };
  if (city.art?.city) add(artUrl(city.art.city));
  const enter = city.triggers?.find((t) => t.on === 'enter')?.scene;
  const first = city.main?.[0];
  const firstPlace = city.triggers?.find((t) => t.scene === first)?.on?.match(/^place:(.+)$/)?.[1];
  const placeArt = city.placeArt?.[firstPlace];
  if (placeArt) add(artUrl(placeArt));
  const st = { place: { city: city.id } };
  for (const id of [enter, first]) {
    for (const l of city.scenes?.[id] ?? []) {
      if (typeof l.art === 'string') add(artUrl(l.art));
      if (!l.who) continue;
      add(bigArt(l.who, city.id)?.src);
      add(speaker(st, l.who).img);
    }
  }
  return urls;
}

async function cached(url) {
  try {
    if (!globalThis.caches) return false;
    return !!(await caches.match(new URL(url, location.href).href));
  } catch { return false; }
}

/** 주소들을 낮은 우선순위로 한 번씩 받아 둔다. 받기를 시작한 주소 목록을 돌려준다(시험용). */
export async function prefetchArt(urls) {
  if (navigator.connection?.saveData) return [];
  const started = [];
  for (const u of urls) {
    if (asked.has(u)) continue;
    asked.add(u);
    if (await cached(u)) continue;
    const img = new Image();
    img.fetchPriority = 'low';
    img.decoding = 'async';
    live.add(img);
    const off = () => live.delete(img);
    img.addEventListener('load', off, { once: true });
    img.addEventListener('error', off, { once: true });
    img.src = u;
    started.push(u);
  }
  return started;
}

/** 1장 첫 도시의 첫 장면 그림을 미리 받는다(인트로·첫 지도에서 부른다) */
export const prefetchFirstCity = () => prefetchArt(firstSceneArt(ELEA));
