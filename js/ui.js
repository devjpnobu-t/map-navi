// 画面の部品(地図以外)の表示と、ボタン操作の受け付け。

const $ = (id) => document.getElementById(id);

const els = {
  message: $('message'),
  messageText: $('message-text'),
  messageAction: $('message-action'),

  searchForm: $('search-form'),
  searchInput: $('search-input'),
  searchButton: $('search-button'),
  searchResults: $('search-results'),
  searchResultsTitle: $('search-results-title'),
  searchResultsList: $('search-results-list'),
  searchResultsEmpty: $('search-results-empty'),
  searchCloseButton: $('search-close-button'),

  startRow: $('start-row'),
  startName: $('start-name'),
  useGpsButton: $('use-gps-button'),
  pickStartButton: $('pick-start-button'),
  pickPanel: $('pick-panel'),
  demoStartButton: $('demo-start-button'),
  pickCancelButton: $('pick-cancel-button'),

  routePanel: $('route-panel'),
  destName: $('dest-name'),
  routeCancelButton: $('route-cancel-button'),
  modeButtons: document.querySelectorAll('[data-mode]'),
  speedSwitch: $('speed-switch'),
  speedButtons: document.querySelectorAll('[data-speed]'),
  startSimButton: $('start-sim-button'),
  routeSummary: $('route-summary'),
  panelHint: $('panel-hint'),
  startNavButton: $('start-nav-button'),

  guidance: $('guidance'),
  guidanceDistance: $('guidance-distance'),
  guidanceAction: $('guidance-action'),
  guidanceRoad: $('guidance-road'),
  navPanel: $('nav-panel'),
  navSummary: $('nav-summary'),
  navEndButton: $('nav-end-button'),
  voiceButton: $('voice-button'),
  voiceMenu: $('voice-menu'),
  voiceSelect: $('voice-select'),
  arrivedPanel: $('arrived-panel'),
  arrivedName: $('arrived-name'),
  arrivedBackButton: $('arrived-back-button'),
};

// ---- メッセージ -------------------------------------------------------

let messageTimer = null;
let messageActionHandler = null;

// 画面上部にメッセージを出す。timeout が 0 なら自動では消さない。
// action を渡すと、メッセージの横にボタン(例:「再試行」)を出す
export function showMessage(text, { type = 'info', timeout = 0, action = null } = {}) {
  clearTimeout(messageTimer);
  els.messageText.textContent = text;
  els.message.className = `message message--${type}`;
  els.messageAction.hidden = !action;
  els.messageAction.textContent = action?.label ?? '';
  messageActionHandler = action?.onClick ?? null;
  els.message.hidden = false;
  if (timeout > 0) {
    messageTimer = setTimeout(hideMessage, timeout);
  }
}

export function hideMessage() {
  clearTimeout(messageTimer);
  els.message.hidden = true;
  messageActionHandler = null;
}

els.messageAction.addEventListener('click', () => {
  const handler = messageActionHandler;
  hideMessage();
  handler?.();
});

// ---- 検索 -------------------------------------------------------------

let shownResults = null;

// 検索結果の一覧を表示する。results が null なら閉じる
export function renderSearch({ visible, searching, results, query, onSelect }) {
  els.searchForm.hidden = !visible;
  if (!visible) results = null;
  els.searchButton.disabled = searching;
  els.searchButton.textContent = searching ? '検索中…' : '検索';

  els.searchResults.hidden = !results;
  if (!results || results === shownResults) return;
  shownResults = results;

  els.searchResultsTitle.textContent = `「${query}」の検索結果`;
  els.searchResultsList.replaceChildren(
    ...results.map((place) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'search-results__item';
      const name = document.createElement('span');
      name.className = 'search-results__name';
      name.textContent = place.name;
      const address = document.createElement('span');
      address.className = 'search-results__address';
      address.textContent = place.address;
      button.append(name, address);
      button.addEventListener('click', () => onSelect(place));
      li.append(button);
      return li;
    }),
  );
  els.searchResultsEmpty.hidden = results.length > 0;
  els.searchResultsEmpty.textContent =
    `「${query}」は見つかりませんでした。別の言葉や住所で試すか、地図を長押しして目的地を指定してください`;
}

// ---- 下部のパネル -----------------------------------------------------

export function setDemoStartLabel(name) {
  els.demoStartButton.textContent = name;
}

export function renderPanel({
  startText, canUseGps, picking, screen, destination, mode, route, routing,
}) {
  els.startName.textContent = startText;
  els.useGpsButton.hidden = !canUseGps;
  els.pickPanel.hidden = !picking;

  const previewing = screen === 'ROUTE_PREVIEW';
  const navigating = screen === 'NAVIGATING';
  const arrived = screen === 'ARRIVED';
  els.startRow.hidden = picking || navigating || arrived;
  els.routePanel.hidden = !previewing;
  els.navPanel.hidden = !navigating;
  els.arrivedPanel.hidden = !arrived;
  els.destName.textContent = destination?.name ?? '';
  els.arrivedName.textContent = destination?.name ?? '';
  els.panelHint.hidden = previewing || picking || navigating || arrived;
  els.startNavButton.disabled = routing || !route;
  els.startSimButton.disabled = routing || !route;

  for (const button of els.modeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    button.disabled = routing;
  }
  els.routeSummary.textContent = routing
    ? 'ルートを検索中…'
    : route ? `${formatDistance(route.distance)} ・ ${formatDuration(route.duration)}` : '';
}

// ナビ中の表示。guidance は画面上部の案内(guidance.js の guidanceForDisplay の形)、
// remaining は目的地までの残りの道のり(m)
export function renderNavigation({ guidance, remaining, eta, voice, simSpeed }) {
  // simSpeed はシミュレーションの倍率。GPS の案内中は null で、速度の切替を出さない
  els.speedSwitch.hidden = simSpeed == null;
  for (const button of els.speedButtons) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.speed) === simSpeed));
  }

  // voice は { supported, enabled }。音声が使えないブラウザではボタンを出さない
  els.voiceButton.hidden = !voice.supported;
  els.voiceButton.setAttribute('aria-pressed', String(voice.enabled));
  els.voiceButton.textContent = voice.enabled ? '音声 オン' : '音声 オフ';

  els.guidance.hidden = !guidance;
  if (guidance) {
    els.guidanceDistance.textContent = guidance.distance;
    els.guidanceAction.textContent = guidance.action;
    els.guidanceRoad.textContent = guidance.road;
    els.guidanceRoad.hidden = !guidance.road;
  }
  // 下部:残りの道のりと到着予定時刻(F9)
  let summary = remaining == null ? '' : `残り ${formatDistance(remaining)}`;
  if (eta) summary += ` ・ 到着予定 ${formatClock(eta)}`;
  els.navSummary.textContent = summary;
}

// 時刻の表示(例:14:05)
function formatClock(date) {
  return date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
}

// 距離の表示(例:850m、3.2km)
function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters / 10) * 10}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

// 所要時間の表示(例:約12分、約1時間5分)
function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `約${minutes}分`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `約${hours}時間${rest}分` : `約${hours}時間`;
}

// ---- 声の選択 ---------------------------------------------------------

// 左下の声のメニュー。voices は [{ name, label }](おすすめ順)、selected は記憶した声の名前
// (「自動」なら null)、auto は「自動」のときに使われる声の名前
export function renderVoiceMenu({ voices, selected, auto }) {
  els.voiceMenu.hidden = voices.length === 0;
  const autoOption = new Option(auto ? `自動(${auto})` : '自動', '');
  els.voiceSelect.replaceChildren(
    autoOption,
    ...voices.map((v) => new Option(v.label, v.name)),
  );
  els.voiceSelect.value = selected ?? '';
}

// ---- 操作の受け付け ---------------------------------------------------

export function bindHandlers({
  onSearch, onSearchClose,
  onPickStart, onUseGps, onDemoStart, onPickCancel,
  onRouteCancel, onModeChange,
  onStartNav, onNavEnd, onArrivedBack, onVoiceToggle, onStartSim, onSpeedChange,
  onVoiceSelect,
}) {
  // 空の値は「自動」
  els.voiceSelect.addEventListener('change', () => onVoiceSelect(els.voiceSelect.value || null));
  els.startSimButton.addEventListener('click', onStartSim);
  for (const button of els.speedButtons) {
    button.addEventListener('click', () => onSpeedChange(Number(button.dataset.speed)));
  }
  els.voiceButton.addEventListener('click', onVoiceToggle);
  els.startNavButton.addEventListener('click', onStartNav);
  els.navEndButton.addEventListener('click', onNavEnd);
  els.arrivedBackButton.addEventListener('click', onArrivedBack);
  for (const button of els.modeButtons) {
    button.addEventListener('click', () => onModeChange(button.dataset.mode));
  }
  els.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.searchInput.blur(); // スマホのキーボードを閉じる
    onSearch(els.searchInput.value);
  });
  els.searchCloseButton.addEventListener('click', onSearchClose);

  els.pickStartButton.addEventListener('click', onPickStart);
  els.useGpsButton.addEventListener('click', onUseGps);
  els.demoStartButton.addEventListener('click', onDemoStart);
  els.pickCancelButton.addEventListener('click', onPickCancel);

  els.routeCancelButton.addEventListener('click', onRouteCancel);
}
