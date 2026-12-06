// シミュレーション走行(design.md 5.1節)。
// GPS を使わず、ルートに沿って一定間隔で「次の位置」を作る。位置は GPS と同じ形で渡す。

import { SIM_TICK_MS, SIM_DEFAULT_SPEED_MPS } from './config.js';
import { bearing, interpolate } from './geo.js';

export function createSimulator(route, { onPosition }) {
  const { points, cumulative, steps, mode } = route;
  const total = cumulative[cumulative.length - 1];

  // 区間ごとの速度。OSRM の想定どおり(距離 ÷ 時間)に進むので、等倍なら所要時間どおりに着く
  const speeds = steps.map((step) =>
    step.distance > 0 && step.duration > 0 ? step.distance / step.duration : SIM_DEFAULT_SPEED_MPS[mode]);

  let progress = 0;   // 出発地から進んだ道のり(m)
  let multiplier = 1; // 速度の倍率
  let pointIndex = 0; // 今いる線分(points[i] → points[i + 1])
  let timer = null;
  let lastTime = 0;

  // 道のり p の地点の速度(m/s。倍率をかける前)
  function speedAt(p) {
    let i = steps.length - 1;
    while (i > 0 && steps[i].distanceFromStart > p) i--;
    return speeds[i] ?? SIM_DEFAULT_SPEED_MPS[mode];
  }

  // 道のり p の地点の位置と向き
  function positionAt(p) {
    while (pointIndex < points.length - 2 && cumulative[pointIndex + 1] < p) pointIndex++;
    const a = points[pointIndex];
    const b = points[pointIndex + 1] ?? a;
    const length = (cumulative[pointIndex + 1] ?? cumulative[pointIndex]) - cumulative[pointIndex];
    const t = length > 0 ? Math.min(1, (p - cumulative[pointIndex]) / length) : 0;
    return { latlng: interpolate(a, b, t), heading: bearing(a, b) };
  }

  function emit() {
    const { latlng, heading } = positionAt(progress);
    onPosition({
      latlng,
      accuracy: 0,
      heading,
      speed: speedAt(progress) * multiplier,
      timestamp: Date.now(),
    });
  }

  function tick() {
    // タイマーの遅れで速度がぶれないよう、実際の経過時間で進める
    const now = performance.now();
    const elapsed = (now - lastTime) / 1000;
    lastTime = now;
    progress = Math.min(total, progress + speedAt(progress) * multiplier * elapsed);
    if (progress >= total) stop();
    emit();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      lastTime = performance.now();
      emit();
      timer = setInterval(tick, SIM_TICK_MS);
    },
    stop,
    // 走行中に切り替えられる。切り替えた時点から速度が変わる
    setMultiplier(value) {
      multiplier = value;
    },
    getMultiplier() {
      return multiplier;
    },
  };
}
