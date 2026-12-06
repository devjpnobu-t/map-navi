// 東京タワーの位置(緯度・経度)
const TOKYO_TOWER = [35.6586, 139.7454];

// 東京タワーを中心に地図を作る
const map = L.map('map').setView(TOKYO_TOWER, 16);

// OpenStreetMap のタイル(利用ポリシーに従いクレジットを表示する)
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// 東京タワーにマーカーを置く
L.marker(TOKYO_TOWER)
  .addTo(map)
  .bindPopup('東京タワー')
  .openPopup();
