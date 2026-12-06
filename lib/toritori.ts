import { acquire } from "./rate-limit";
import type { AuctionHit, OrderHit, PlayerListing, PlayerOrder, PlayerStats, TeamMember, TeamSummary } from "./types";

const BASE = "https://api.toritorismp.net";

async function getJson<T>(path: string, bucket: string, priority: number, attempt = 0): Promise<T | null> {
  await acquire(bucket, priority);
  const response = await fetch(`${BASE}${path}`, {
    cache: "no-store",
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 404) return null;
  if ((response.status === 429 || response.status === 502 || response.status === 503 || response.status === 504) && attempt < 4) {
    await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    return getJson(path, bucket, priority, attempt + 1);
  }
  if (!response.ok) {
    throw new Error(`Toritori API returned ${response.status} (${path})`);
  }
  return (await response.json()) as T;
}

function userPath(username: string): string {
  return encodeURIComponent(username);
}

export async function fetchPlayerStats(username: string, priority = 0): Promise<PlayerStats | null> {
  const data = await getJson<Partial<PlayerStats>>(`/players/mcid/${userPath(username)}/stats`, "player-stats", priority);
  if (!data?.uuid || !data.username) return null;
  return {
    uuid: data.uuid,
    username: data.username,
    balance: Number(data.balance ?? 0),
    playerKills: Number(data.playerKills ?? 0),
    deaths: Number(data.deaths ?? 0),
    mobKills: Number(data.mobKills ?? 0),
    playtimeTicks: Number(data.playtimeTicks ?? 0),
    shards: Number(data.shards ?? 0),
    placeBlocks: Number(data.placeBlocks ?? 0),
    brokeBlocks: Number(data.brokeBlocks ?? 0),
    shop: Number(data.shop ?? 0),
  };
}

export async function fetchSell(username: string, priority = 0): Promise<number | null> {
  const data = await getJson<{ sell?: number }>(`/statistics/mcid/${userPath(username)}/sell`, "sell", priority);
  if (!data || typeof data.sell !== "number") return null;
  return data.sell;
}

export async function fetchAuctionSearch(material: string, priority = 0): Promise<AuctionHit[]> {
  const data = await getJson<AuctionHit[]>(
    `/auction/search?item=${encodeURIComponent(material)}`,
    "auction-search",
    priority,
  );
  return Array.isArray(data) ? data : [];
}

export async function fetchOrderSearch(material: string, priority = 0): Promise<OrderHit[]> {
  const data = await getJson<OrderHit[]>(
    `/orders/search?item=${encodeURIComponent(material)}`,
    "orders-search",
    priority,
  );
  return Array.isArray(data) ? data : [];
}

export async function fetchPlayerAuction(username: string, priority = 0): Promise<PlayerListing[]> {
  const data = await getJson<PlayerListing[]>(
    `/players/mcid/${userPath(username)}/auction`,
    "player-auction",
    priority,
  );
  return Array.isArray(data) ? data : [];
}

export async function fetchTeams(priority = 0): Promise<TeamSummary[]> {
  const data = await getJson<Partial<TeamSummary>[]>("/teams", "teams", priority);
  if (!Array.isArray(data)) return [];
  return data.flatMap((team) => {
    if (!team.name || !team.leaderUuid || !team.leaderName) return [];
    return [
      {
        name: team.name,
        displayName: team.displayName ?? null,
        leaderUuid: team.leaderUuid,
        leaderName: team.leaderName,
        memberCount: Number(team.memberCount ?? 0),
        pvpEnabled: Boolean(team.pvpEnabled),
        createdAt: Number(team.createdAt ?? 0),
      },
    ];
  });
}

export async function fetchTeamMembers(teamName: string, priority = 0): Promise<TeamMember[] | null> {
  const data = await getJson<Partial<TeamMember>[]>(`/teams/${encodeURIComponent(teamName)}/members`, "team-members", priority);
  if (data == null) return null;
  if (!Array.isArray(data)) return [];
  return data.flatMap((member) => {
    if (!member.uuid || !member.username) return [];
    return [
      {
        uuid: member.uuid,
        username: member.username,
        leader: Boolean(member.leader),
        joinedAt: Number(member.joinedAt ?? 0),
      },
    ];
  });
}

export async function fetchPlayerOrders(username: string, priority = 0): Promise<PlayerOrder[]> {
  const data = await getJson<PlayerOrder[]>(
    `/players/mcid/${userPath(username)}/orders`,
    "player-orders",
    priority,
  );
  return Array.isArray(data) ? data : [];
}
