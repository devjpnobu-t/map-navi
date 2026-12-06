// 画面の部品(地図以外)の表示と、ボタン操作の受け付け。

const $ = (id) => document.getElementById(id);

const els = {
  message: $('message'),
  startRow: $('start-row'),
  startName: $('start-name'),
  useGpsButton: $('use-gps-button'),
  pickStartButton: $('pick-start-button'),
  pickPanel: $('pick-panel'),
  demoStartButton: $('demo-start-button'),
  pickCancelButton: $('pick-cancel-button'),
};

let messageTimer = null;

// 画面上部にメッセージを出す。timeout が 0 なら自動では消さない
export function showMessage(text, { type = 'info', timeout = 0 } = {}) {
  clearTimeout(messageTimer);
  els.message.textContent = text;
  els.message.className = `message message--${type}`;
  els.message.hidden = false;
  if (timeout > 0) {
    messageTimer = setTimeout(hideMessage, timeout);
  }
}

export function hideMessage() {
  clearTimeout(messageTimer);
  els.message.hidden = true;
}

export function setDemoStartLabel(name) {
  els.demoStartButton.textContent = name;
}

// 下部パネルの出発地の表示を更新する
export function renderStart({ text, canUseGps, picking }) {
  els.startName.textContent = text;
  els.useGpsButton.hidden = !canUseGps;
  els.startRow.hidden = picking;
  els.pickPanel.hidden = !picking;
}

export function bindHandlers({ onPickStart, onUseGps, onDemoStart, onPickCancel }) {
  els.pickStartButton.addEventListener('click', onPickStart);
  els.useGpsButton.addEventListener('click', onUseGps);
  els.demoStartButton.addEventListener('click', onDemoStart);
  els.pickCancelButton.addEventListener('click', onPickCancel);
}
