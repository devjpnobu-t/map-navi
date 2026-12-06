// 地図上の計算の共通関数。位置は [緯度, 経度] の配列で扱う。

const EARTH_RADIUS_M = 6371000;

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

// 2点間の距離(m)
export function distance([lat1, lon1], [lat2, lon2]) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

// 点 p を線分 a-b に下ろしたときの位置。短い線分なので、平面とみなして計算する。
// t は線分上の位置(0 = a、1 = b)、distance は p から線分までの距離(m)
export function projectOnSegment(p, a, b) {
  const metersPerDeg = (EARTH_RADIUS_M * Math.PI) / 180;
  const kx = Math.cos(toRad(a[0])) * metersPerDeg; // 経度1度あたりの距離
  const ky = metersPerDeg;                          // 緯度1度あたりの距離
  const bx = (b[1] - a[1]) * kx;
  const by = (b[0] - a[0]) * ky;
  const px = (p[1] - a[1]) * kx;
  const py = (p[0] - a[0]) * ky;
  const len2 = bx * bx + by * by;
  const t = len2 > 0 ? Math.min(1, Math.max(0, (px * bx + py * by) / len2)) : 0;
  return { t, distance: Math.hypot(px - t * bx, py - t * by) };
}

// 線分 a-b 上の、位置 t(0〜1)の点
export function interpolate(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// 点 from から点 to への方位(度。北が0、時計回りに0〜360)
export function bearing([lat1, lon1], [lat2, lon2]) {
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
