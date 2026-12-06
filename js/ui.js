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
  modeButtons: document.querySelectorAll('.mode-switch__button'),
  routeSummary: $('route-summary'),
  panelHint: $('panel-hint'),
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
export function renderSearch({ searching, results, query, onSelect }) {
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
  els.startRow.hidden = picking;
  els.pickPanel.hidden = !picking;

  const previewing = screen === 'ROUTE_PREVIEW';
  els.routePanel.hidden = !previewing;
  els.destName.textContent = destination?.name ?? '';
  els.panelHint.hidden = previewing || picking;

  for (const button of els.modeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    button.disabled = routing;
  }
  els.routeSummary.textContent = routing
    ? 'ルートを検索中…'
    : route ? `${formatDistance(route.distance)} ・ ${formatDuration(route.duration)}` : '';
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

// ---- 操作の受け付け ---------------------------------------------------

export function bindHandlers({
  onSearch, onSearchClose,
  onPickStart, onUseGps, onDemoStart, onPickCancel,
  onRouteCancel, onModeChange,
}) {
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
