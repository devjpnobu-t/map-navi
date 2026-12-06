// 曲がり角の情報を日本語の文に変える(design.md 5.3節)。

const DIRECTIONS = {
  straight: '直進',
  'slight right': '斜め右方向',
  right: '右方向',
  'sharp right': '大きく右方向',
  'slight left': '斜め左方向',
  left: '左方向',
  'sharp left': '大きく左方向',
  uturn: 'Uターン',
};

// 曲がり方の表現(例:「右方向」「突き当たりを左方向」「目的地」)
export function describeManeuver(step) {
  const dir = DIRECTIONS[step.modifier] ?? '';
  switch (step.type) {
    case 'arrive':
      return '目的地';
    case 'end of road':
      return dir ? `突き当たりを${dir}` : '突き当たり';
    case 'fork':
      return dir ? `分岐を${dir}` : '分岐';
    case 'merge':
      return dir ? `${dir}に合流` : '合流';
    case 'on ramp':
      return dir ? `${dir}の入口へ` : '入口へ';
    case 'off ramp':
      return dir ? `${dir}の出口へ` : '出口へ';
    case 'roundabout':
    case 'rotary':
    case 'roundabout turn':
      return 'ロータリーに入る';
    case 'exit roundabout':
    case 'exit rotary':
      return 'ロータリーを出る';
    default: // turn、continue など
      return dir || '直進';
  }
}

// 画面に出す距離(100m 未満は10m単位、1km 未満は50m単位、1km 以上は0.1km単位)
export function formatGuidanceDistance(meters) {
  if (meters < 100) return `${Math.max(10, Math.round(meters / 10) * 10)}m`;
  if (meters < 1000) return `${Math.round(meters / 50) * 50}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

// 読み上げる案内(例:「200メートル先、右方向。」)。
// following を渡すと、曲がり角が続くときに「その先、左方向」を続けて読む(design.md 5.2節)
export function guidanceForSpeech(turn, following = null) {
  const distance = formatGuidanceDistance(turn.distance)
    .replace(/km$/, 'キロメートル')
    .replace(/m$/, 'メートル');
  let text = `${distance}先、${describeManeuver(turn.step)}`;
  if (following) text += `、その先、${describeManeuver(following.step)}`;
  return `${text}。`;
}

// 画面上部に出す案内(例:{ distance: '200m先', action: '右方向', road: '桜田通り' })
export function guidanceForDisplay(turn) {
  return {
    distance: `${formatGuidanceDistance(turn.distance)}先`,
    action: describeManeuver(turn.step),
    road: turn.step.type === 'arrive' ? '' : turn.step.name,
  };
}
