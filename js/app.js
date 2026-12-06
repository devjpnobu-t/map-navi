// 入口。状態を持ち、操作やイベントを受けて状態を変え、表示に反映する。

import {
  DEMO_START, PICKED_POINT_NAME, LOCATED_ZOOM, POOR_ACCURACY_M, MESSAGE_TIMEOUT_MS,
} from './config.js';
import { watchLocation, LocationError } from './location.js';
import { createMapView } from './map.js';
import * as ui from './ui.js';

const state = {
  screen: 'MAP',          // 画面の状態(design.md 1章)。今は MAP のみ
  gps: null,              // 最新の GPS の位置 { latlng, accuracy, heading, poor }
  gpsStatus: 'waiting',   // waiting: 取得中 / ok: 取得できた / error: 取れない / off: 使えない
  manualStart: null,      // 手動で指定した出発地 { name, latlng }
  picking: false,         // 地図をタップして出発地を指定している途中か
  pickingAuto: false,     // GPS が取れないために自動で指定に切り替えたか
  follow: true,           // 地図を現在地に付いていかせるか
};

const mapView = createMapView('map', {
  onLocateClick: handleLocateClick,
  onMapClick: handleMapClick,
  onUserMove: () => {
    // 利用者が地図を動かしたら、現在地への追従をやめる
    state.follow = false;
    render();
  },
  onTileError: () => {
    ui.showMessage('地図を読み込めません。通信の状態を確認してください', { type: 'error' });
  },
});

ui.setDemoStartLabel(DEMO_START.name);
ui.bindHandlers({
  onPickStart: () => startPicking(false),
  onUseGps: handleUseGps,
  onDemoStart: () => setManualStart(DEMO_START.name, DEMO_START.latlng),
  onPickCancel: () => {
    stopPicking();
    ui.hideMessage();
    render();
  },
});

const stopWatching = watchLocation({ onPosition: handlePosition, onError: handleLocationError });
render();

// ---- 出発地 -----------------------------------------------------------

// ルート検索に使う出発地。手動指定があればそれを、なければ GPS の現在地を使う
export function getStartPoint() {
  if (state.manualStart) return state.manualStart;
  if (state.gps) return { name: '現在地', latlng: state.gps.latlng };
  return null;
}

function startPicking(auto) {
  state.picking = true;
  state.pickingAuto = auto;
  render();
}

function stopPicking() {
  state.picking = false;
  state.pickingAuto = false;
}

function setManualStart(name, latlng) {
  state.manualStart = { name, latlng };
  state.follow = false;
  stopPicking();
  ui.hideMessage();
  mapView.setView(latlng, LOCATED_ZOOM);
  render();
}

function handleMapClick(latlng) {
  if (state.picking) {
    setManualStart(PICKED_POINT_NAME, latlng);
  }
}

function handleUseGps() {
  state.manualStart = null;
  if (state.gps) {
    state.follow = true;
    mapView.setView(state.gps.latlng, LOCATED_ZOOM);
  } else {
    ui.showMessage('現在地を取得しています。しばらくお待ちください', { timeout: MESSAGE_TIMEOUT_MS });
  }
  render();
}

// ---- 現在地 -----------------------------------------------------------

function handlePosition(pos) {
  const isFirst = !state.gps;
  const recovered = state.gpsStatus === 'error';
  state.gps = { ...pos, poor: pos.accuracy > POOR_ACCURACY_M };
  state.gpsStatus = 'ok';

  mapView.showUserLocation(state.gps);
  if (state.follow) {
    if (isFirst) mapView.setView(pos.latlng, LOCATED_ZOOM);
    else mapView.panTo(pos.latlng);
  }

  // GPS が取れないために出発地の指定へ切り替えていたが、その後に取れた
  if (state.pickingAuto) {
    stopPicking();
  }
  if (recovered) {
    ui.showMessage('現在地を取得しました', { timeout: MESSAGE_TIMEOUT_MS });
  }
  render();
}

function handleLocationError(code) {
  switch (code) {
    case LocationError.INSECURE:
    case LocationError.UNSUPPORTED:
      state.gpsStatus = 'off';
      ui.showMessage(
        code === LocationError.INSECURE
          ? 'HTTPS でないため現在地を使えません。地図をタップして出発地を指定してください'
          : 'この環境では現在地を使えません。地図をタップして出発地を指定してください',
        { type: 'error' },
      );
      break;

    case LocationError.DENIED:
      state.gpsStatus = 'off';
      stopWatching();
      ui.showMessage('位置情報が許可されていません。地図をタップして出発地を指定してください', { type: 'error' });
      break;

    default: // 取れない・時間切れ。受け取りは続け、取れたら現在地に切り替える
      if (state.gps || state.gpsStatus === 'error') {
        return; // 一度取れていれば次の位置を待つ。メッセージは1回だけ出す
      }
      state.gpsStatus = 'error';
      ui.showMessage('現在地を取得できませんでした。地図をタップして出発地を指定してください', { type: 'error' });
  }

  if (!state.manualStart) {
    startPicking(true);
  }
  render();
}

function handleLocateClick() {
  if (state.gps) {
    state.follow = true;
    mapView.setView(state.gps.latlng, LOCATED_ZOOM);
  } else if (state.manualStart) {
    mapView.setView(state.manualStart.latlng, LOCATED_ZOOM);
  } else {
    ui.showMessage('現在地をまだ取得できていません', { timeout: MESSAGE_TIMEOUT_MS });
  }
  render();
}

// ---- 表示 -------------------------------------------------------------

function startText() {
  if (state.manualStart) return state.manualStart.name;
  if (state.gps) {
    const accuracy = Math.round(state.gps.accuracy);
    return state.gps.poor
      ? `現在地(精度が低い・誤差 約${accuracy}m)`
      : `現在地(誤差 約${accuracy}m)`;
  }
  if (state.gpsStatus === 'waiting') return '現在地を取得中…';
  return '未指定';
}

function render() {
  ui.renderStart({
    text: startText(),
    canUseGps: !!state.manualStart && state.gpsStatus !== 'off',
    picking: state.picking,
  });
  mapView.setPicking(state.picking);
  mapView.setStartMarker(state.manualStart?.latlng ?? null);
  mapView.setLocateActive(state.follow && !!state.gps && !state.manualStart);
}
