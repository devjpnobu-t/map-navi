// アプリ全体の設定値。数値やURLはここにまとめ、ほかのファイルに直接書かない。

// 地図タイル(OpenStreetMap)
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const MAX_ZOOM = 19;

// 現在地が取れるまでの表示位置(東京駅付近。design.md 確認事項3)
export const DEFAULT_CENTER = [35.6812, 139.7671];
export const DEFAULT_ZOOM = 15;

// 現在地や出発地を表示するときの拡大率
export const LOCATED_ZOOM = 17;

// デモ用の出発地(design.md 確認事項4)
export const DEMO_START = {
  name: '東京駅 八重洲中央口',
  latlng: [35.6813, 139.7697],
};

// 地図で指定した出発地・目的地の名前(design.md 確認事項12)
export const PICKED_POINT_NAME = '地図で指定した地点';

// 位置情報(Geolocation API)の取得条件
export const GEOLOCATION_OPTIONS = {
  enableHighAccuracy: true, // GPS を使う
  timeout: 15000,           // 15秒で時間切れ
  maximumAge: 0,            // 古い位置を使い回さない
};

// これより誤差が大きい位置は「精度が悪い」として扱う(m)
export const POOR_ACCURACY_M = 100;

// 進行方向を求める条件
export const HEADING_MIN_SPEED = 0.5; // GPS の向きを信じる最低速度(m/s)
export const HEADING_MIN_MOVE_M = 10; // 位置の変化から向きを出すときの最低移動距離(m)

// メッセージを自動で消すまでの時間(ミリ秒)
export const MESSAGE_TIMEOUT_MS = 4000;

// 外部サービスの応答を待つ時間(ミリ秒。design.md 6.3節)
export const REQUEST_TIMEOUT_MS = 10000;

// 住所・施設検索(Nominatim。design.md 4.1節)
export const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
export const NOMINATIM_INTERVAL_MS = 1000; // 1秒に1回まで
export const SEARCH_LIMIT = 5;

// ルート検索(FOSSGIS の OSRM サーバー。design.md 4.2節・確認事項1)
export const OSRM_URLS = {
  foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot',
  car: 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
};
export const OSRM_INTERVAL_MS = 1000; // 1秒に1回までを目安にする

// 最初に選ばれている移動手段(デモは車で行う。requirements.md 8章)
export const DEFAULT_TRAVEL_MODE = 'car';

// ナビ中の地図の拡大率
export const NAV_ZOOM = 17;

// 目的地までの残りがこの距離以下になったら到着とする(m。design.md 3.6節・確認事項5)
export const ARRIVE_DISTANCE_M = { foot: 20, car: 30 };

// 曲がり角の手前で読み上げる距離(design.md 5.2節・確認事項5)。
// 「基本の距離」と「今の速度で ANNOUNCE_LEAD_SECONDS 秒進む距離」の大きいほうで読み上げる
export const ANNOUNCE_DISTANCE_M = { foot: 30, car: 200 };
export const ANNOUNCE_LEAD_SECONDS = 8;

// 読み上げの速さ(1 が標準)
export const VOICE_RATE = 1.1;
// 選んだ声の名前を記憶するときのキー(端末のブラウザにだけ保存する)
export const VOICE_STORAGE_KEY = 'map-navi.voice';

// シミュレーション走行(design.md 5.1節)
export const SIM_TICK_MS = 100; // 0.1秒ごとに位置を進める
export const SIM_DEFAULT_SPEED_MPS = { foot: 4.8 / 3.6, car: 30 / 3.6 }; // 所要時間0の区間の速度
