// Leaflet の地図、マーカー、地図上のボタン。表示だけを受け持ち、判断は app.js に任せる。

import {
  TILE_URL, TILE_ATTRIBUTION, MAX_ZOOM, DEFAULT_CENTER, DEFAULT_ZOOM,
} from './config.js';

const ACCENT = '#1a73e8';
const POOR = '#80868b';

const LOCATE_ICON = `
<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
  <circle cx="12" cy="12" r="4" fill="currentColor"/>
  <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="2"/>
</svg>`;

export function createMapView(elementId, { onLocateClick, onMapClick, onUserMove, onTileError }) {
  const map = L.map(elementId, { zoomControl: false }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

  const tiles = L.tileLayer(TILE_URL, { maxZoom: MAX_ZOOM, attribution: TILE_ATTRIBUTION }).addTo(map);
  tiles.once('tileerror', onTileError);

  // 右下に、上から「現在地に戻る」「拡大・縮小」「クレジット」の順で並べる
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  const LocateControl = L.Control.extend({
    options: { position: 'bottomright' },
    onAdd() {
      const button = L.DomUtil.create('button', 'leaflet-bar locate-button');
      button.type = 'button';
      button.title = '現在地に戻る';
      button.setAttribute('aria-label', '現在地に戻る');
      button.innerHTML = LOCATE_ICON;
      L.DomEvent.disableClickPropagation(button);
      L.DomEvent.on(button, 'click', onLocateClick);
      return button;
    },
  });
  const locateControl = new LocateControl().addTo(map);

  map.on('click', (e) => onMapClick([e.latlng.lat, e.latlng.lng]));
  map.on('dragstart', onUserMove);

  // 下部パネルの高さや画面の向きが変わったら、地図の大きさを合わせ直す
  new ResizeObserver(() => map.invalidateSize()).observe(map.getContainer());

  let userMarker = null;
  let accuracyCircle = null;
  let startMarker = null;

  return {
    // 現在地のマーカー(進行方向の矢印つき)と誤差の円を表示する
    showUserLocation({ latlng, accuracy, heading, poor }) {
      const color = poor ? POOR : ACCENT;
      if (!userMarker) {
        userMarker = L.marker(latlng, {
          icon: L.divIcon({
            className: 'user-location',
            html: '<div class="user-location__heading"></div><div class="user-location__dot"></div>',
            iconSize: [48, 48],
          }),
          interactive: false,
          keyboard: false,
          zIndexOffset: 1000,
        }).addTo(map);
        accuracyCircle = L.circle(latlng, {
          radius: accuracy, interactive: false, weight: 1, opacity: 0.5, fillOpacity: 0.12,
        }).addTo(map);
      } else {
        userMarker.setLatLng(latlng);
        accuracyCircle.setLatLng(latlng).setRadius(accuracy);
      }
      accuracyCircle.setStyle({ color, fillColor: color });

      const el = userMarker.getElement();
      el.classList.toggle('user-location--no-heading', heading == null);
      el.classList.toggle('user-location--poor', poor);
      if (heading != null) {
        el.querySelector('.user-location__heading').style.transform = `rotate(${heading}deg)`;
      }
    },

    // 手動で指定した出発地のマーカー。null なら消す
    setStartMarker(latlng) {
      if (!latlng) {
        startMarker?.remove();
        startMarker = null;
        return;
      }
      if (!startMarker) {
        startMarker = L.marker(latlng, {
          icon: L.divIcon({
            className: 'start-pin',
            html: '<span>出発</span>',
            iconSize: [52, 30],
            iconAnchor: [26, 38],
          }),
          keyboard: false,
          interactive: false,
        }).addTo(map);
      } else {
        startMarker.setLatLng(latlng);
      }
    },

    // 指定の位置を中心にする。今より引いた拡大率にはしない
    setView(latlng, zoom) {
      map.setView(latlng, Math.max(map.getZoom(), zoom));
    },

    panTo(latlng) {
      map.panTo(latlng);
    },

    // 出発地を指定する操作の間は、カーソルを十字にする
    setPicking(on) {
      map.getContainer().classList.toggle('picking', on);
    },

    // 地図が現在地に付いていっている間は、ボタンを青くする
    setLocateActive(on) {
      locateControl.getContainer().classList.toggle('locate-button--active', on);
    },
  };
}
