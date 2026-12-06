// Leaflet の地図、マーカー、地図上のボタン。表示だけを受け持ち、判断は app.js に任せる。

import {
  TILE_URL, TILE_ATTRIBUTION, MAX_ZOOM, DEFAULT_CENTER, DEFAULT_ZOOM, LOCATED_ZOOM,
} from './config.js';

const ACCENT = '#1a73e8';
const POOR = '#80868b';

const LOCATE_ICON = `
<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
  <circle cx="12" cy="12" r="4" fill="currentColor"/>
  <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="2"/>
</svg>`;

export function createMapView(elementId, {
  onLocateClick, onMapClick, onMapLongPress, onUserMove, onTileError,
}) {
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
  // 長押し(PC は右クリック)。iPhone の Safari では Leaflet が長押しをこのイベントに変えてくれる
  map.on('contextmenu', (e) => onMapLongPress([e.latlng.lat, e.latlng.lng]));
  map.on('dragstart', onUserMove);

  // 下部パネルの高さや画面の向きが変わったら、地図の大きさを合わせ直す
  new ResizeObserver(() => map.invalidateSize()).observe(map.getContainer());

  let userMarker = null;
  let accuracyCircle = null;
  let startMarker = null;
  let destMarker = null;
  let routeLayer = null;
  let shownRoutePoints = null;

  // 文字入りのピン(出発・到着)を、置く・動かす・消す
  function placePin(marker, latlng, label, modifier) {
    if (!latlng) {
      marker?.remove();
      return null;
    }
    if (marker) return marker.setLatLng(latlng);
    return L.marker(latlng, {
      icon: L.divIcon({
        className: `pin pin--${modifier}`,
        html: `<span>${label}</span>`,
        iconSize: [52, 30],
        iconAnchor: [26, 38],
      }),
      keyboard: false,
      interactive: false,
    }).addTo(map);
  }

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

    // 現在地のマーカーと誤差の円を消す
    hideUserLocation() {
      userMarker?.remove();
      accuracyCircle?.remove();
      userMarker = null;
      accuracyCircle = null;
    },

    // ナビ中に、地図の中心を位置に合わせる。拡大率は変えない
    followTo(latlng, { animate }) {
      map.setView(latlng, map.getZoom(), { animate });
    },

    // 手動で指定した出発地のマーカー。null なら消す
    setStartMarker(latlng) {
      startMarker = placePin(startMarker, latlng, '出発', 'start');
    },

    // 目的地のマーカー。null なら消す
    setDestinationMarker(latlng) {
      destMarker = placePin(destMarker, latlng, '到着', 'dest');
    },

    // ルートの線を表示する。null なら消す
    showRoute(points) {
      if (points === shownRoutePoints) return;
      shownRoutePoints = points;
      routeLayer?.remove();
      routeLayer = null;
      if (!points) return;
      routeLayer = L.layerGroup([
        L.polyline(points, { color: '#fff', weight: 9, opacity: 0.9, interactive: false }),
        L.polyline(points, { color: ACCENT, weight: 6, opacity: 0.9, interactive: false }),
      ]).addTo(map);
    },

    // 渡した点がすべて入るように地図を合わせる。上は検索ボックスの分あける
    fitPoints(points) {
      map.fitBounds(L.latLngBounds(points), {
        paddingTopLeft: [30, 90],
        paddingBottomRight: [30, 30],
        maxZoom: LOCATED_ZOOM,
      });
    },

    // 今の地図の範囲 [西, 北, 東, 南](検索で近くを優先するため)
    getViewbox() {
      const b = map.getBounds();
      return [b.getWest(), b.getNorth(), b.getEast(), b.getSouth()];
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
