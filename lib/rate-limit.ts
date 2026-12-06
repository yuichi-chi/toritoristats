type Waiter = {
  priority: number;
  enqueuedAt: number;
  resolve: () => void;
};

type Bucket = {
  stamps: number[];
  queue: Waiter[];
  pumping: boolean;
  lastLow: number;
};

type RateState = {
  buckets: Map<string, Bucket>;
};

const globalState = globalThis as unknown as { toritoriRate?: RateState };

const USER_MAX = 45;
const COLLECTOR_MAX = 25;
const WINDOW_MS = 60_000;
const COLLECTOR_GAP_MS = 1500;
const PAGE_MAX = 8;

const globalForPages = globalThis as unknown as { toritoriPageFetches?: number[] };

export function allowPageFetch(): boolean {
  const now = Date.now();
  const stamps = (globalForPages.toritoriPageFetches ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (stamps.length >= PAGE_MAX) {
    globalForPages.toritoriPageFetches = stamps;
    return false;
  }
  stamps.push(now);
  globalForPages.toritoriPageFetches = stamps;
  return true;
}

function state(): RateState {
  if (!globalState.toritoriRate) {
    globalState.toritoriRate = { buckets: new Map() };
  }
  return globalState.toritoriRate;
}

function pump(bucket: Bucket) {
  if (bucket.pumping) return;
  bucket.pumping = true;

  const step = () => {
    const now = Date.now();
    bucket.stamps = bucket.stamps.filter((stamp) => now - stamp < WINDOW_MS);
    const waiter = bucket.queue[0];
    if (!waiter) {
      bucket.pumping = false;
      return;
    }
    const limit = waiter.priority > 0 ? USER_MAX : COLLECTOR_MAX;
    if (waiter.priority <= 0) {
      const since = now - bucket.lastLow;
      if (since < COLLECTOR_GAP_MS) {
        setTimeout(step, COLLECTOR_GAP_MS - since);
        return;
      }
    }
    if (bucket.stamps.length >= limit) {
      const windowWait = bucket.stamps.length === 0 ? 300 : WINDOW_MS - (now - bucket.stamps[0]) + 25;
      setTimeout(step, Math.min(Math.max(windowWait, 50), 300));
      return;
    }
    bucket.queue.shift();
    const sentAt = Date.now();
    bucket.stamps.push(sentAt);
    if (waiter.priority <= 0) bucket.lastLow = sentAt;
    waiter.resolve();
    setTimeout(step, 0);
  };

  step();
}

export function acquire(bucketKey: string, priority = 0): Promise<void> {
  const buckets = state().buckets;
  let bucket = buckets.get(bucketKey);
  if (!bucket) {
    bucket = { stamps: [], queue: [], pumping: false, lastLow: 0 };
    buckets.set(bucketKey, bucket);
  }
  return new Promise((resolve) => {
    bucket.queue.push({ priority, enqueuedAt: Date.now(), resolve });
    bucket.queue.sort((a, b) => b.priority - a.priority || a.enqueuedAt - b.enqueuedAt);
    pump(bucket);
  });
}
