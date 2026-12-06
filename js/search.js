// Nominatim での住所・施設検索(design.md 4.1節)。
// 利用ポリシーに従い、1秒に1回まで・ボタン操作のときだけ呼ぶ。

import { NOMINATIM_SEARCH_URL, NOMINATIM_INTERVAL_MS, SEARCH_LIMIT } from './config.js';
import { fetchJson, createRateLimiter } from './http.js';

const waitTurn = createRateLimiter(NOMINATIM_INTERVAL_MS);

// 同じ検索の結果は、ページを開いている間だけ使い回す
const cache = new Map();

// 検索して候補の配列を返す。viewbox は [西, 北, 東, 南](今の地図の範囲。近くを優先する)
// 候補の形:{ id, name, address, latlng: [緯度, 経度] }
export async function searchPlaces(query, viewbox) {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: String(SEARCH_LIMIT),
    'accept-language': 'ja',
    countrycodes: 'jp',
    viewbox: viewbox.map((v) => v.toFixed(4)).join(','),
    bounded: '0',
  });
  const url = `${NOMINATIM_SEARCH_URL}?${params}`;

  // 地図の範囲が少し違うだけなら、同じ検索とみなす
  const key = `${query}|${viewbox.map((v) => v.toFixed(2)).join(',')}`;
  if (cache.has(key)) return cache.get(key);

  await waitTurn();
  const data = await fetchJson(url);
  const results = data.map(toPlace);
  cache.set(key, results);
  return results;
}

function toPlace(item) {
  // display_name は「東京タワー, 4-2-8, 芝公園, 港区, 東京都, 105-0011, 日本」のように
  // 小さい単位から並ぶので、日本の住所の順(大きい単位から)に並べ替える
  const parts = item.display_name.split(',').map((s) => s.trim());
  const name = item.name || parts[0];
  const addressParts = parts
    .filter((p, i) => !(i === 0 && p === name))
    .filter((p) => p !== '日本' && !/^\d{3}-?\d{4}$/.test(p));
  return {
    id: item.place_id,
    name,
    address: addressParts.reverse().join(' '),
    latlng: [Number(item.lat), Number(item.lon)],
  };
}
