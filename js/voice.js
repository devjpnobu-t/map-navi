// 音声の読み上げ(Web Speech API。design.md 5.2節)。

import { VOICE_RATE, VOICE_STORAGE_KEY } from './config.js';

const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

let enabled = true;
let japaneseVoices = []; // 使える日本語の声(おすすめ順)
let currentVoice = null; // 読み上げに使う声
let currentKind = null;  // 読み上げ中の種類:intro(開始の案内)/ guidance / arrival など
const voicesListeners = [];

// ---- 声の選び方 -------------------------------------------------------

function isJapanese(voice) {
  // Android では「ja_JP」のように書かれることがある
  return (voice.lang ?? '').replace('_', '-').toLowerCase().startsWith('ja');
}

// おすすめ順:名前に「Natural」を含む声(Edge の Nanami など)→「Google 日本語」→ その他
function voiceRank(voice) {
  if (/natural/i.test(voice.name)) return 0;
  if (voice.name === 'Google 日本語') return 1;
  return 2;
}

// ブラウザに記憶した声の名前(なければ null =「自動」)
function savedVoiceName() {
  try {
    return localStorage.getItem(VOICE_STORAGE_KEY);
  } catch {
    return null; // プライベートブラウズなどで使えないとき
  }
}

function saveVoiceName(name) {
  try {
    if (name) localStorage.setItem(VOICE_STORAGE_KEY, name);
    else localStorage.removeItem(VOICE_STORAGE_KEY);
  } catch {
    // 記憶できなくても、今回の読み上げには使う
  }
}

// 声の一覧を読み直し、使う声を決める。記憶した声がこのブラウザになければ、おすすめ順の先頭にする
function loadVoices() {
  japaneseVoices = speechSynthesis
    .getVoices()
    .filter(isJapanese)
    .map((voice, index) => ({ voice, index }))
    .sort((a, b) => voiceRank(a.voice) - voiceRank(b.voice) || a.index - b.index)
    .map(({ voice }) => voice);

  const saved = savedVoiceName();
  currentVoice = japaneseVoices.find((v) => v.name === saved) ?? japaneseVoices[0] ?? null;
  voicesListeners.forEach((listener) => listener());
}

// 声の一覧は後から届くことがあるので、届いたら選び直す
if (supported) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

// 声の一覧が変わったときに呼ぶ関数を登録する
export function onVoicesChanged(listener) {
  voicesListeners.push(listener);
}

// 選べる声の一覧(おすすめ順)と、選ばれている声。
// selected は記憶した声の名前。「自動」なら null
export function getVoiceChoices() {
  const saved = savedVoiceName();
  return {
    voices: japaneseVoices.map((v) => ({ name: v.name, label: shortVoiceName(v.name) })),
    selected: japaneseVoices.some((v) => v.name === saved) ? saved : null,
    auto: japaneseVoices[0] ? shortVoiceName(japaneseVoices[0].name) : null,
  };
}

// 声を選んで記憶し、試しに読み上げる。name が null なら「自動」に戻す
export function selectVoice(name) {
  saveVoiceName(name);
  loadVoices();
  if (supported) {
    speechSynthesis.cancel();
    speechSynthesis.speak(createUtterance('この声で案内します'));
  }
}

// メニュー用に短くした名前(例:「Microsoft Nanami Online (Natural) - Japanese (Japan)」→「Nanami Online (Natural)」)
function shortVoiceName(name) {
  return name.replace(/^Microsoft\s+/, '').replace(/\s+-\s+Japanese.*$/, '');
}

// ---- 読み上げ ---------------------------------------------------------

export function isSupported() {
  return supported;
}

export function isEnabled() {
  return supported && enabled;
}

export function setEnabled(on) {
  enabled = on;
  if (!supported) return;
  if (on) {
    // ボタン操作の中で読み上げるので、iPhone でもここで読み上げが有効になる
    speak('音声案内をオンにしました', 'intro');
  } else {
    speechSynthesis.cancel();
  }
}

function createUtterance(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = currentVoice?.lang ?? 'ja-JP';
  utterance.rate = VOICE_RATE;
  if (currentVoice) utterance.voice = currentVoice;
  return utterance;
}

// 読み上げる。読みかけの案内は止めてから読む(古い案内を後から読まない)。
// ただし「案内を開始します」などの開始の案内は、最後まで読んでから次を読む
export function speak(text, kind = 'guidance') {
  if (!supported || !enabled) return;
  const waitForIntro = speechSynthesis.speaking && currentKind === 'intro';
  if (!waitForIntro) {
    speechSynthesis.cancel();
    currentKind = kind;
  }
  const utterance = createUtterance(text);
  utterance.onstart = () => {
    currentKind = kind;
  };
  speechSynthesis.speak(utterance);
}

// 読み上げを止める
export function stop() {
  if (supported) speechSynthesis.cancel();
}

// 「案内開始」などのボタン操作の中で呼ぶ。iPhone の Safari は、ボタン操作の中で一度読み上げないと
// その後の読み上げが鳴らないため(design.md 5.2節)
export function unlock(text) {
  if (!supported) return;
  if (enabled) {
    speak(text, 'intro');
  } else {
    speechSynthesis.speak(new SpeechSynthesisUtterance('')); // 音を出さずに有効にする
  }
}
