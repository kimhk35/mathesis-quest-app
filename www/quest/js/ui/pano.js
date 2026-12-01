// 도시 배경: 도시 자료의 art.city 그림(3:2 유화)을 깐다. 인장 좌표(places x·y)는 이 그림의 %다.
import { backdrop } from './art.js';
import { CITIES } from '../data/cities/index.js';

/** 도시 배경 요소. 인장은 돌려준 요소의 .art-stage 안에 넣는다. 그림이 없는 도시는 빈 그림판. */
export function cityPano(cityId) {
  return backdrop(CITIES[cityId]?.art?.city, 'pano');
}
