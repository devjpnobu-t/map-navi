// OSRM でのルート検索と、アプリで使う形へのデータ変換(design.md 3.3節・4.2節)。
// 座標の並びは OSRM が「経度,緯度」、アプリが「緯度,経度」。並べ替えはこのファイルの中だけで行う。

import { OSRM_URLS, OSRM_INTERVAL_MS } from './config.js';
import { fetchJson, createRateLimiter, ApiError } from './http.js';
import { distance } from './geo.js';

const waitTurn = createRateLimiter(OSRM_INTERVAL_MS);

// ルートが見つからないときに OSRM が返すコード
const NO_ROUTE_CODES = ['NoRoute', 'NoSegment'];

// ルートを検索する。mode は 'foot'(徒歩)か 'car'(車)。
// 返す形:
//   {
//     mode, distance: 全体の距離(m), duration: 全体の所要時間(秒),
//     points: ルートの点列 [[緯度, 経度], ...],
//     cumulative: 出発地から各点までの道のり(m)。points と同じ長さ,
//     steps: 曲がり角ごとの区間 [{ startIndex, distanceFromStart, distance, duration,
//                                  name, type, modifier, location }],
//   }
export async function findRoute(start, dest, mode) {
  const coords = [start, dest]
    .map(([lat, lon]) => `${lon.toFixed(6)},${lat.toFixed(6)}`)
    .join(';');
  const params = new URLSearchParams({ overview: 'false', steps: 'true', geometries: 'geojson' });
  const url = `${OSRM_URLS[mode]}/${coords}?${params}`;

  await waitTurn();
  let data;
  try {
    data = await fetchJson(url);
  } catch (err) {
    if (err.kind === 'http' && NO_ROUTE_CODES.includes(err.data?.code)) {
      throw new ApiError('no-route');
    }
    throw err;
  }

  if (NO_ROUTE_CODES.includes(data.code)) throw new ApiError('no-route');
  if (data.code !== 'Ok' || !data.routes?.length) throw new ApiError('bad-response');
  return toRoute(data.routes[0], mode);
}

// 各区間(steps)の線をつなげてルート全体の点列を作り、
// 各曲がり角が点列の何番目か・出発地からの道のりを記録する
function toRoute(route, mode) {
  const points = [];
  const cumulative = [];
  const steps = [];

  for (const leg of route.legs) {
    for (const step of leg.steps) {
      const coords = step.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
      let startIndex = points.length;

      coords.forEach((p, i) => {
        const last = points[points.length - 1];
        if (last && samePoint(last, p)) {
          // 直前と同じ点は重ねない。区間の最初の点なら、直前の点を区間の始まりとする
          if (i === 0) startIndex = points.length - 1;
          return;
        }
        cumulative.push(last ? cumulative[cumulative.length - 1] + distance(last, p) : 0);
        points.push(p);
      });

      steps.push({
        startIndex,
        distanceFromStart: cumulative[startIndex],
        distance: step.distance,
        duration: step.duration,
        name: step.name ?? '',
        type: step.maneuver.type,
        modifier: step.maneuver.modifier ?? null,
        location: [step.maneuver.location[1], step.maneuver.location[0]],
      });
    }
  }

  return {
    mode,
    distance: route.distance,
    duration: route.duration,
    points,
    cumulative,
    steps,
  };
}

function samePoint(a, b) {
  return Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
}
