// 位置情報(GPS)の取得。進行方向も求めて、決まった形で渡す。
//
// 渡す位置の形(シミュレーション走行も同じ形にする。design.md 2.1節)
//   { latlng: [緯度, 経度], accuracy: 誤差(m), heading: 進行方向(度) または null,
//     speed: 速度(m/s) または null, timestamp }

import { GEOLOCATION_OPTIONS, HEADING_MIN_SPEED, HEADING_MIN_MOVE_M } from './config.js';
import { distance, bearing } from './geo.js';

export const LocationError = {
  INSECURE: 'insecure',       // HTTPS でない
  UNSUPPORTED: 'unsupported', // ブラウザが位置情報に非対応
  DENIED: 'denied',           // 利用者が許可しなかった
  UNAVAILABLE: 'unavailable', // 取れない
  TIMEOUT: 'timeout',         // 時間切れ
};

// 位置の受け取りを始める。止めるための関数を返す。
export function watchLocation({ onPosition, onError }) {
  if (!window.isSecureContext) {
    onError(LocationError.INSECURE);
    return () => {};
  }
  if (!('geolocation' in navigator)) {
    onError(LocationError.UNSUPPORTED);
    return () => {};
  }

  let heading = null;
  let headingBase = null; // 向きを求めるときの基準の位置

  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const { latitude, longitude, accuracy, heading: gpsHeading, speed } = pos.coords;
      const latlng = [latitude, longitude];

      if (Number.isFinite(gpsHeading) && Number.isFinite(speed) && speed >= HEADING_MIN_SPEED) {
        // 動いているときは、端末が出す向きを使う
        heading = gpsHeading;
        headingBase = latlng;
      } else if (!headingBase) {
        headingBase = latlng;
      } else if (distance(headingBase, latlng) >= HEADING_MIN_MOVE_M) {
        // 端末が向きを出さないときは、一定以上動いた方向を向きにする
        heading = bearing(headingBase, latlng);
        headingBase = latlng;
      }
      // 止まっているときは、最後の向きを保つ

      onPosition({
        latlng,
        accuracy,
        heading,
        speed: Number.isFinite(speed) ? speed : null,
        timestamp: pos.timestamp,
      });
    },
    (err) => {
      const codes = {
        [err.PERMISSION_DENIED]: LocationError.DENIED,
        [err.POSITION_UNAVAILABLE]: LocationError.UNAVAILABLE,
        [err.TIMEOUT]: LocationError.TIMEOUT,
      };
      onError(codes[err.code] ?? LocationError.UNAVAILABLE);
    },
    GEOLOCATION_OPTIONS,
  );

  return () => navigator.geolocation.clearWatch(watchId);
}
