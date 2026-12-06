// ナビ中の判定(design.md 3.5節・3.6節)。
// 位置を受け取り、ルート上のどこにいるか、次の曲がり角、残りの道のり、到着を計算する。
// 位置の元(GPS かシミュレーションか)は区別しない。表示や音声には触らない。

import { distance, projectOnSegment } from './geo.js';

// ルート上の位置を探すとき、前回の位置から後ろ・前に何区間まで見るか
const SEARCH_BACK_SEGMENTS = 20;
const SEARCH_AHEAD_SEGMENTS = 500;
// この距離より離れていたら、ルート全体から探し直す(m)
const RESEARCH_DISTANCE_M = 50;

// 案内する曲がり角かどうか(design.md 5.3節)。
// 出発・道の名前が変わるだけ・直進は案内しない
export function isGuidedStep(step) {
  switch (step.type) {
    case 'depart':
    case 'new name':
    case 'notification':
      return false;
    case 'continue':
      return step.modifier !== 'straight';
    default:
      return true;
  }
}

export function createNavigator(route, { arriveDistance }) {
  const { points, cumulative } = route;
  const total = cumulative[cumulative.length - 1];
  const destination = points[points.length - 1];
  const turns = route.steps.filter(isGuidedStep);

  let segmentIndex = 0; // 前回いた線分(points[i] → points[i + 1])

  // 残りの所要時間(秒)。各区間の所要時間を、その区間の残りの道のりの割合で按分して足す(design.md 3.7節)
  function remainingDuration(progress) {
    let seconds = 0;
    route.steps.forEach((step, i) => {
      const start = step.distanceFromStart;
      const end = route.steps[i + 1]?.distanceFromStart ?? total;
      if (progress >= end || end <= start) return;
      const ratio = (end - Math.max(progress, start)) / (end - start);
      seconds += step.duration * ratio;
    });
    return seconds;
  }

  // 現在地からいちばん近いルート上の点を探し、出発地からの道のりを返す
  function locate(latlng) {
    const last = points.length - 2;
    if (last < 0) return { progress: total, distanceFromRoute: distance(latlng, destination) };

    const searchRange = (from, to) => {
      let best = null;
      for (let i = from; i <= to; i++) {
        const { t, distance: d } = projectOnSegment(latlng, points[i], points[i + 1]);
        if (!best || d < best.distance) best = { index: i, t, distance: d };
      }
      return best;
    };

    // ルートが行き来する場所で後ろに飛ばないよう、前回の位置の近くから探す
    let best = searchRange(
      Math.max(0, segmentIndex - SEARCH_BACK_SEGMENTS),
      Math.min(last, segmentIndex + SEARCH_AHEAD_SEGMENTS),
    );
    if (best.distance > RESEARCH_DISTANCE_M) {
      const all = searchRange(0, last);
      if (all.distance < best.distance) best = all;
    }

    segmentIndex = best.index;
    const i = best.index;
    return {
      progress: cumulative[i] + (cumulative[i + 1] - cumulative[i]) * best.t,
      distanceFromRoute: best.distance,
    };
  }

  return {
    // 位置を受け取り、案内に必要な値を返す
    update(position) {
      const { progress, distanceFromRoute } = locate(position.latlng);
      const remaining = Math.max(0, total - progress);

      const nextIndex = turns.findIndex((turn) => turn.distanceFromStart > progress);
      const toTurn = (turn) => turn && { step: turn, distance: turn.distanceFromStart - progress };

      return {
        progress,
        remaining,
        remainingDuration: remainingDuration(progress),
        distanceFromRoute,
        nextTurn: nextIndex >= 0 ? toTurn(turns[nextIndex]) : null,
        followingTurn: nextIndex >= 0 ? toTurn(turns[nextIndex + 1]) : null,
        arrived: remaining <= arriveDistance || distance(position.latlng, destination) <= arriveDistance,
      };
    },
  };
}
