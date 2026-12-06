// 音声の読み上げ(Web Speech API。design.md 5.2節)。

const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

let enabled = true;
let japaneseVoice = null;
let currentKind = null; // 読み上げ中の種類:intro(開始の案内)/ guidance / arrival など

// 日本語の声を選ぶ。声の一覧は後から届くことがあるので、届いたら選び直す
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  japaneseVoice = voices.find((v) => v.lang === 'ja-JP') ?? voices.find((v) => v.lang?.startsWith('ja')) ?? null;
}
if (supported) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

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

// 読み上げる。読みかけの案内は止めてから読む(古い案内を後から読まない)。
// ただし「案内を開始します」などの開始の案内は、最後まで読んでから次を読む
export function speak(text, kind = 'guidance') {
  if (!supported || !enabled) return;
  const waitForIntro = speechSynthesis.speaking && currentKind === 'intro';
  if (!waitForIntro) {
    speechSynthesis.cancel();
    currentKind = kind;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  if (japaneseVoice) utterance.voice = japaneseVoice;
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
