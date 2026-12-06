// 外部サービスとの通信の共通処理。時間切れ・エラーの判定と、呼び出し間隔の制限。

import { REQUEST_TIMEOUT_MS } from './config.js';

// 通信エラー。kind で種類を区別する(design.md 6.3節)
export class ApiError extends Error {
  constructor(kind, { status = null, data = null } = {}) {
    super(kind);
    this.kind = kind; // timeout / offline / network / rate-limit / server / http / bad-response / no-route
    this.status = status;
    this.data = data;
  }
}

// JSON を取得する。失敗したら ApiError を投げる
export async function fetchJson(url, { timeout = REQUEST_TIMEOUT_MS } = {}) {
  if (!navigator.onLine) throw new ApiError('offline');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch (e) {
    if (e.name === 'AbortError') throw new ApiError('timeout');
    throw new ApiError(navigator.onLine ? 'network' : 'offline');
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // 本文が JSON でない
  }

  if (res.status === 429) throw new ApiError('rate-limit', { status: res.status });
  if (res.status >= 500) throw new ApiError('server', { status: res.status });
  if (!res.ok) throw new ApiError('http', { status: res.status, data });
  if (data === null) throw new ApiError('bad-response', { status: res.status });
  return data;
}

// 呼び出しの間隔を intervalMs 以上あける。呼ぶ前に await する
export function createRateLimiter(intervalMs) {
  let nextAllowed = 0;
  return async function waitTurn() {
    const now = Date.now();
    const wait = Math.max(0, nextAllowed - now);
    nextAllowed = Math.max(now, nextAllowed) + intervalMs;
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  };
}

// エラーを利用者向けの文と、再試行できるかどうかに変える
export function describeError(err) {
  switch (err?.kind) {
    case 'timeout':
      return { text: '通信に時間がかかっています。もう一度お試しください', retry: true };
    case 'offline':
      return { text: 'ネットワークにつながっていません', retry: true };
    case 'network':
      return { text: '通信できませんでした。もう一度お試しください', retry: true };
    case 'rate-limit':
      return { text: 'サーバーが混み合っています。しばらくしてからお試しください', retry: false };
    case 'server':
      return { text: 'サービスに一時的につながりません', retry: true };
    case 'no-route':
      return { text: 'ルートが見つかりませんでした。目的地を変えてください', retry: false };
    default:
      console.error(err);
      return { text: 'サービスから正しい応答がありませんでした', retry: true };
  }
}
