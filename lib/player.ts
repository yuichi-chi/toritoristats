import { allowPageFetch } from "./rate-limit";
import { fetchPlayerStats, fetchSell } from "./toritori";
import { getHistory, getPlayerByName, getRank, LEADERBOARD, markPlayerAttempt, savePlayerStats } from "./store";
import type { HistoryPoint, PlayerListing, PlayerOrder, PlayerRecord } from "./types";

export type PlayerRank = {
  key: string;
  label: string;
  rank: number;
  total: number;
};

export type PlayerPageData = {
  player: PlayerRecord;
  history: HistoryPoint[];
  ranks: PlayerRank[];
  listings: PlayerListing[];
  orders: PlayerOrder[];
  stale: boolean;
};

export function orderEscrowOf(orders: PlayerOrder[]): number {
  return orders.reduce((sum, order) => {
    const locked = Number(order.maxPaid) - Number(order.currentPaid);
    return sum + (Number.isFinite(locked) && locked > 0 ? locked : 0);
  }, 0);
}

export async function refreshPlayer(username: string, priority: number, countSearch: boolean): Promise<PlayerRecord | null> {
  const stats = await fetchPlayerStats(username, priority);
  if (!stats) {
    markPlayerAttempt(username);
    return getPlayerByName(username);
  }
  let sell: number | null | undefined;
  try {
    sell = await fetchSell(stats.username, priority);
  } catch {
    sell = undefined;
  }
  savePlayerStats(stats, sell, undefined, countSearch);
  return getPlayerByName(stats.username);
}

export type PlayerLoad = PlayerPageData | { busy: true } | null;

function pageFromRecord(player: PlayerRecord, stale: boolean): PlayerPageData {
  const ranks = LEADERBOARD.flatMap((stat) => {
    const rank = getRank(player.uuid, stat.key);
    return rank ? [{ key: stat.key, label: stat.label, rank: rank.rank, total: rank.total }] : [];
  });
  return {
    player,
    history: getHistory(player.uuid),
    ranks,
    listings: [],
    orders: [],
    stale,
  };
}

export async function loadPlayer(username: string): Promise<PlayerLoad> {
  const saved = getPlayerByName(username);
  if (saved?.balance != null) return pageFromRecord(saved, false);
  if (!allowPageFetch()) return { busy: true };

  let stale = false;
  let busy = false;
  let player: PlayerRecord | null = null;
  try {
    player = await refreshPlayer(username, 10, true);
  } catch (error) {
    stale = true;
    busy = String(error).includes("429");
    player = getPlayerByName(username);
  }
  if (!player || player.balance == null) {
    return busy ? { busy: true } : null;
  }
  return pageFromRecord(player, stale);
}
