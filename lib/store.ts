import { getDb } from "./db";
import { CATALOG, displayItem, materialOf } from "./items";
import type { HistoryPoint, ItemSummary, PlayerRecord, PlayerStats, PricePoint, TeamMember, TeamSummary } from "./types";

const SNAPSHOT_GAP_MS = 20 * 60 * 1000;
const PRICE_GAP_MS = 10 * 60 * 1000;
const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

const PLAYER_SELECT = `
  uuid,
  username,
  balance,
  player_kills AS playerKills,
  deaths,
  mob_kills AS mobKills,
  playtime_ticks AS playtimeTicks,
  shards,
  place_blocks AS placeBlocks,
  broke_blocks AS brokeBlocks,
  shop,
  sell,
  order_escrow AS orderEscrow,
  updated_at AS updatedAt,
  first_seen_at AS firstSeenAt,
  search_count AS searchCount
`;

export const LEADERBOARD = [
  { key: "balance", column: "balance", label: "Money", kind: "money" },
  { key: "shards", column: "shards", label: "Shards", kind: "number" },
  { key: "player_kills", column: "player_kills", label: "Kills", kind: "number" },
  { key: "deaths", column: "deaths", label: "Deaths", kind: "number" },
  { key: "playtime_ticks", column: "playtime_ticks", label: "Playtime", kind: "playtime" },
  { key: "place_blocks", column: "place_blocks", label: "Blocks Placed", kind: "number" },
  { key: "broke_blocks", column: "broke_blocks", label: "Blocks Broken", kind: "number" },
  { key: "mob_kills", column: "mob_kills", label: "Mob Kills", kind: "number" },
  { key: "shop", column: "shop", label: "Shop", kind: "money" },
  { key: "sell", column: "sell", label: "Sell", kind: "money" },
] as const;

export type LeaderboardKey = (typeof LEADERBOARD)[number]["key"];

const COLUMN_BY_KEY = new Map(LEADERBOARD.map((stat) => [stat.key, stat.column]));

function statExpr(key: LeaderboardKey, alias = ""): string {
  const prefix = alias ? `${alias}.` : "";
  return `${prefix}${COLUMN_BY_KEY.get(key)}`;
}

function statPresent(key: LeaderboardKey, alias = ""): string {
  const prefix = alias ? `${alias}.` : "";
  return `${prefix}${COLUMN_BY_KEY.get(key)} IS NOT NULL`;
}

export function leaderboardStat(key: string | undefined) {
  return LEADERBOARD.find((stat) => stat.key === key) ?? LEADERBOARD[0];
}

export function rememberPlayer(uuid: string, username: string): boolean {
  if (!uuid || !username) return false;
  const db = getDb();
  const byUuid = db.prepare("SELECT uuid FROM players WHERE uuid = ?").get(uuid) as { uuid: string } | undefined;
  const byName = db.prepare("SELECT uuid FROM players WHERE username = ? COLLATE NOCASE").get(username) as
    | { uuid: string }
    | undefined;
  if (byUuid) {
    if (!byName || byName.uuid === uuid) {
      db.prepare("UPDATE players SET username = ? WHERE uuid = ?").run(username, uuid);
    }
    return false;
  }
  if (byName) return false;
  db.prepare(
    "INSERT INTO players (uuid, username, first_seen_at, updated_at, search_count) VALUES (?, ?, ?, 0, 0)",
  ).run(uuid, username, Date.now());
  return true;
}

export function getPlayerByName(username: string): PlayerRecord | null {
  const row = getDb().prepare(`SELECT ${PLAYER_SELECT} FROM players WHERE username = ? COLLATE NOCASE`).get(username);
  return (row as PlayerRecord | undefined) ?? null;
}

export function markPlayerAttempt(username: string) {
  getDb().prepare("UPDATE players SET updated_at = ? WHERE username = ? COLLATE NOCASE").run(Date.now(), username);
}

export function savePlayerStats(
  stats: PlayerStats,
  sell: number | null | undefined,
  orderEscrow: number | null | undefined,
  countSearch: boolean,
) {
  const db = getDb();
  const now = Date.now();
  const named = getPlayerByName(stats.username);
  if (named && named.uuid !== stats.uuid) {
    if (named.balance == null) {
      db.prepare("DELETE FROM players WHERE uuid = ?").run(named.uuid);
    } else {
      db.prepare("UPDATE players SET username = ? WHERE uuid = ?").run(`${named.username}_${named.uuid.slice(0, 8)}`, named.uuid);
    }
  }
  const existing = getPlayerByName(stats.username);
  const sellValue = sell === undefined ? (existing?.sell ?? null) : sell;
  const orderValue = orderEscrow === undefined ? (existing?.orderEscrow ?? null) : orderEscrow;
  db.prepare(`
    INSERT INTO players (
      uuid, username, balance, player_kills, deaths, mob_kills, playtime_ticks, shards,
      place_blocks, broke_blocks, shop, sell, order_escrow, updated_at, first_seen_at, search_count, last_searched_at
    ) VALUES (
      @uuid, @username, @balance, @playerKills, @deaths, @mobKills, @playtimeTicks, @shards,
      @placeBlocks, @brokeBlocks, @shop, @sell, @orderEscrow, @updatedAt, @firstSeenAt, @searchCount, @lastSearchedAt
    )
    ON CONFLICT(uuid) DO UPDATE SET
      username = excluded.username,
      balance = excluded.balance,
      player_kills = excluded.player_kills,
      deaths = excluded.deaths,
      mob_kills = excluded.mob_kills,
      playtime_ticks = excluded.playtime_ticks,
      shards = excluded.shards,
      place_blocks = excluded.place_blocks,
      broke_blocks = excluded.broke_blocks,
      shop = excluded.shop,
      sell = excluded.sell,
      order_escrow = excluded.order_escrow,
      updated_at = excluded.updated_at,
      search_count = players.search_count + excluded.search_count,
      last_searched_at = COALESCE(excluded.last_searched_at, players.last_searched_at)
  `).run({
    uuid: stats.uuid,
    username: stats.username,
    balance: stats.balance,
    playerKills: stats.playerKills,
    deaths: stats.deaths,
    mobKills: stats.mobKills,
    playtimeTicks: stats.playtimeTicks,
    shards: stats.shards,
    placeBlocks: stats.placeBlocks,
    brokeBlocks: stats.brokeBlocks,
    shop: stats.shop,
    sell: sellValue,
    orderEscrow: orderValue,
    updatedAt: now,
    firstSeenAt: existing?.firstSeenAt ?? now,
    searchCount: countSearch ? 1 : 0,
    lastSearchedAt: countSearch ? now : null,
  });

  const last = db
    .prepare("SELECT recorded_at AS recordedAt FROM player_snapshots WHERE uuid = ? ORDER BY recorded_at DESC LIMIT 1")
    .get(stats.uuid) as { recordedAt: number } | undefined;
  if (!last || now - last.recordedAt >= SNAPSHOT_GAP_MS) {
    db.prepare(`
      INSERT INTO player_snapshots (
        uuid, recorded_at, balance, player_kills, deaths, mob_kills, playtime_ticks, shards,
        place_blocks, broke_blocks, shop, sell, order_escrow
      ) VALUES (
        @uuid, @recordedAt, @balance, @playerKills, @deaths, @mobKills, @playtimeTicks, @shards,
        @placeBlocks, @brokeBlocks, @shop, @sell, @orderEscrow
      )
    `).run({
      uuid: stats.uuid,
      recordedAt: now,
      balance: stats.balance,
      playerKills: stats.playerKills,
      deaths: stats.deaths,
      mobKills: stats.mobKills,
      playtimeTicks: stats.playtimeTicks,
      shards: stats.shards,
      placeBlocks: stats.placeBlocks,
      brokeBlocks: stats.brokeBlocks,
      shop: stats.shop,
      sell: sellValue,
      orderEscrow: orderValue,
    });
  }
}

export function getHistory(uuid: string): HistoryPoint[] {
  const rows = getDb()
    .prepare(
      `SELECT
        recorded_at AS recordedAt,
        balance,
        player_kills AS playerKills,
        deaths,
        mob_kills AS mobKills,
        playtime_ticks AS playtimeTicks,
        shards,
        place_blocks AS placeBlocks,
        broke_blocks AS brokeBlocks,
        shop,
        sell,
        order_escrow AS orderEscrow
      FROM player_snapshots
      WHERE uuid = ?
      ORDER BY recorded_at ASC
      LIMIT 400`,
    )
    .all(uuid) as HistoryPoint[];
  return rows.map((row) => ({ ...row }));
}

export function getRank(uuid: string, key: LeaderboardKey): { rank: number; total: number } | null {
  if (!COLUMN_BY_KEY.has(key)) return null;
  const db = getDb();
  const current = db.prepare(`SELECT ${statExpr(key)} AS value FROM players WHERE uuid = ?`).get(uuid) as
    | { value: number | null }
    | undefined;
  if (!current || current.value == null) return null;
  const higher = db
    .prepare(`SELECT COUNT(*) AS count FROM players WHERE ${statPresent(key)} AND ${statExpr(key)} > ?`)
    .get(current.value) as { count: number };
  const total = db.prepare(`SELECT COUNT(*) AS count FROM players WHERE ${statPresent(key)}`).get() as {
    count: number;
  };
  return { rank: higher.count + 1, total: total.count };
}

export type LeaderboardRow = {
  uuid: string;
  username: string;
  value: number;
  rank: number;
};

export function getLeaderboard(key: LeaderboardKey, limit = 50): { rows: LeaderboardRow[]; unavailable: boolean } {
  if (!COLUMN_BY_KEY.has(key)) return { rows: [], unavailable: false };
  const db = getDb();
  const summary = db
    .prepare(`SELECT MAX(${statExpr(key)}) AS maxValue, COUNT(*) AS total FROM players WHERE ${statPresent(key)}`)
    .get() as { maxValue: number | null; total: number };
  if (!summary.total) return { rows: [], unavailable: false };
  if (summary.maxValue === 0) return { rows: [], unavailable: true };
  const rows = db
    .prepare(
      `SELECT
        uuid,
        username,
        ${statExpr(key)} AS value,
        (SELECT COUNT(*) + 1 FROM players AS higher
          WHERE ${statPresent(key, "higher")} AND ${statExpr(key, "higher")} > ${statExpr(key, "players")}) AS rank
      FROM players
      WHERE ${statPresent(key)}
      ORDER BY ${statExpr(key)} DESC, username COLLATE NOCASE ASC
      LIMIT ?`,
    )
    .all(limit) as LeaderboardRow[];
  return {
    rows: rows.map((row) => ({ ...row, value: Number(row.value), rank: Number(row.rank) })),
    unavailable: false,
  };
}

export function listNewPlayers(limit: number): string[] {
  const rows = getDb()
    .prepare("SELECT username FROM players WHERE updated_at = 0 ORDER BY first_seen_at DESC LIMIT ?")
    .all(limit) as { username: string }[];
  return rows.map((row) => row.username);
}

export function listOldestKnownPlayers(limit: number): string[] {
  const rows = getDb()
    .prepare("SELECT username FROM players WHERE updated_at > 0 ORDER BY updated_at ASC LIMIT ?")
    .all(limit) as { username: string }[];
  return rows.map((row) => row.username);
}

export function listPlayersToRefresh(limit: number, staleBefore: number): string[] {
  const rows = getDb()
    .prepare(
      `SELECT username FROM players
       WHERE updated_at = 0 OR updated_at < ?
       ORDER BY (updated_at = 0) DESC, search_count DESC, updated_at ASC
       LIMIT ?`,
    )
    .all(staleBefore, limit) as { username: string }[];
  return rows.map((row) => row.username);
}

export type EconomySummary = {
  players: number;
  balance: number;
  totalMoney: number;
  playtimeTicks: number;
  playerKills: number;
  deaths: number;
  placeBlocks: number;
  brokeBlocks: number;
  mobKills: number;
  shop: number;
  sell: number;
  moneyChange: number | null;
  moneyChangePlayers: number;
};

export function getEconomySummary(): EconomySummary {
  const db = getDb();
  const totals = db
    .prepare(
      `SELECT
        COUNT(balance) AS players,
        COALESCE(SUM(balance), 0) AS balance,
        COALESCE(SUM(balance + COALESCE(order_escrow, 0)), 0) AS totalMoney,
        COALESCE(SUM(playtime_ticks), 0) AS playtimeTicks,
        COALESCE(SUM(player_kills), 0) AS playerKills,
        COALESCE(SUM(deaths), 0) AS deaths,
        COALESCE(SUM(place_blocks), 0) AS placeBlocks,
        COALESCE(SUM(broke_blocks), 0) AS brokeBlocks,
        COALESCE(SUM(mob_kills), 0) AS mobKills,
        COALESCE(SUM(shop), 0) AS shop,
        COALESCE(SUM(CASE WHEN username COLLATE NOCASE = 'tamagokakegohan0' THEN 0 ELSE sell END), 0) AS sell
      FROM players
      WHERE balance IS NOT NULL`,
    )
    .get() as Omit<EconomySummary, "moneyChange" | "moneyChangePlayers">;
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const delta = db
    .prepare(
      `SELECT COUNT(*) AS players, COALESCE(SUM(p.balance - s.balance), 0) AS change
       FROM players p
       JOIN player_snapshots s ON s.uuid = p.uuid
       WHERE p.balance IS NOT NULL
         AND s.recorded_at = (
           SELECT MAX(recorded_at) FROM player_snapshots
           WHERE uuid = p.uuid AND recorded_at <= ?
         )`,
    )
    .get(cutoff) as { players: number; change: number };
  const compared = Number(delta.players);
  return {
    players: Number(totals.players),
    balance: Number(totals.balance),
    totalMoney: Number(totals.totalMoney),
    playtimeTicks: Number(totals.playtimeTicks),
    playerKills: Number(totals.playerKills),
    deaths: Number(totals.deaths),
    placeBlocks: Number(totals.placeBlocks),
    brokeBlocks: Number(totals.brokeBlocks),
    mobKills: Number(totals.mobKills),
    shop: Number(totals.shop),
    sell: Number(totals.sell),
    moneyChange: compared > 0 ? Number(delta.change) : null,
    moneyChangePlayers: compared,
  };
}

export function topPlayers(limit = 6): PlayerRecord[] {
  return getDb()
    .prepare(`SELECT ${PLAYER_SELECT} FROM players WHERE balance IS NOT NULL ORDER BY balance DESC LIMIT ?`)
    .all(limit) as PlayerRecord[];
}

export function listRichestPlayers(limit: number): { uuid: string; username: string }[] {
  return getDb()
    .prepare("SELECT uuid, username FROM players WHERE balance IS NOT NULL ORDER BY balance DESC LIMIT ?")
    .all(limit) as { uuid: string; username: string }[];
}

export function saveOrderEscrows(updates: { uuid: string; escrow: number }[], topUuids: string[]) {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (topUuids.length === 0) {
      db.prepare("UPDATE players SET order_escrow = NULL").run();
    } else {
      const placeholders = topUuids.map(() => "?").join(", ");
      db.prepare(`UPDATE players SET order_escrow = NULL WHERE uuid NOT IN (${placeholders})`).run(...topUuids);
    }
    const setEscrow = db.prepare("UPDATE players SET order_escrow = ? WHERE uuid = ?");
    for (const row of updates) setEscrow.run(row.escrow, row.uuid);
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already finished */
    }
    throw error;
  }
}

export function popularSearches(limit = 6): PlayerRecord[] {
  return getDb()
    .prepare(
      `SELECT ${PLAYER_SELECT} FROM players WHERE search_count > 0 AND balance IS NOT NULL ORDER BY search_count DESC, last_searched_at DESC LIMIT ?`,
    )
    .all(limit) as PlayerRecord[];
}

export function ensureTracked(material: string, source: "seed" | "search") {
  const db = getDb();
  db.prepare(`
    INSERT INTO tracked_items (material, display_name, source, updated_at)
    VALUES (?, ?, ?, 0)
    ON CONFLICT(material) DO NOTHING
  `).run(material, displayItem(material), source);
}

export function saveMarket(
  material: string,
  auction: { floorPrice: number | null; listingCount: number } | null,
  buy: { topBuyPrice: number | null; buyCount: number } | null,
) {
  const db = getDb();
  const now = Date.now();
  ensureTracked(material, "search");
  const current = getItemSummary(material);
  const floorPrice = auction ? auction.floorPrice : (current?.floorPrice ?? null);
  const listingCount = auction ? auction.listingCount : (current?.listingCount ?? 0);
  const topBuyPrice = buy ? buy.topBuyPrice : (current?.topBuyPrice ?? null);
  const buyCount = buy ? buy.buyCount : (current?.buyCount ?? 0);
  db.prepare(`
    UPDATE tracked_items
    SET last_floor_price = ?, last_buy_price = ?, last_listing_count = ?, last_buy_count = ?, updated_at = ?
    WHERE material = ?
  `).run(floorPrice, topBuyPrice, listingCount, buyCount, now, material);

  const last = db
    .prepare("SELECT recorded_at AS recordedAt FROM price_snapshots WHERE material = ? ORDER BY recorded_at DESC LIMIT 1")
    .get(material) as { recordedAt: number } | undefined;
  if (!last || now - last.recordedAt >= PRICE_GAP_MS) {
    db.prepare(`
      INSERT INTO price_snapshots (material, recorded_at, floor_price, listing_count, top_buy_price, buy_order_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(material, now, floorPrice, listingCount ?? 0, topBuyPrice, buyCount ?? 0);
  }
}

export function getPriceHistory(material: string): PricePoint[] {
  const rows = getDb()
    .prepare(
      `SELECT
        recorded_at AS recordedAt,
        floor_price AS floorPrice,
        listing_count AS listingCount,
        top_buy_price AS topBuyPrice,
        buy_order_count AS buyOrderCount
      FROM price_snapshots
      WHERE material = ?
      ORDER BY recorded_at ASC
      LIMIT 400`,
    )
    .all(material) as PricePoint[];
  return rows.map((row) => ({ ...row }));
}

export function getItemSummary(material: string): ItemSummary | null {
  const row = getDb()
    .prepare(
      `SELECT
        material,
        display_name AS displayName,
        last_floor_price AS floorPrice,
        last_buy_price AS topBuyPrice,
        last_listing_count AS listingCount,
        last_buy_count AS buyCount,
        updated_at AS updatedAt
      FROM tracked_items WHERE material = ?`,
    )
    .get(material);
  return (row as ItemSummary | undefined) ?? null;
}

export function listCollectMaterials(): string[] {
  const seeds = getDb().prepare("SELECT material FROM tracked_items WHERE source = 'seed'").all() as {
    material: string;
  }[];
  const searched = getDb()
    .prepare("SELECT material FROM tracked_items WHERE source = 'search' ORDER BY updated_at DESC LIMIT 20")
    .all() as { material: string }[];
  return [...new Set([...seeds.map((row) => row.material), ...searched.map((row) => row.material)])];
}

export function featuredItems(limit = 8): ItemSummary[] {
  const rows = getDb()
    .prepare(
      `SELECT
        material,
        display_name AS displayName,
        last_floor_price AS floorPrice,
        last_buy_price AS topBuyPrice,
        last_listing_count AS listingCount,
        last_buy_count AS buyCount,
        updated_at AS updatedAt
      FROM tracked_items
      WHERE source = 'seed'`,
    )
    .all() as ItemSummary[];
  const order = new Map(CATALOG.map((item, index) => [materialOf(item.id), index]));
  return rows
    .sort((a, b) => (order.get(a.material) ?? 999) - (order.get(b.material) ?? 999))
    .slice(0, limit);
}

export type SavedTeam = {
  name: string;
  displayName: string;
  leaderUuid: string;
  leaderName: string;
  memberCount: number;
  pvpEnabled: boolean;
  createdAt: number;
};

export type SavedTeamMember = {
  uuid: string;
  username: string;
  leader: boolean;
  joinedAt: number;
};

export type TeamMoneyRow = {
  name: string;
  displayName: string;
  leaderUuid: string;
  leaderName: string;
  memberCount: number;
  counted: number;
  value: number;
  rank: number;
};

export function saveTeams(teams: TeamSummary[]) {
  const db = getDb();
  const now = Date.now();
  const names = teams.map((team) => team.name).filter(Boolean);
  db.exec("BEGIN");
  try {
    const upsert = db.prepare(`
      INSERT INTO teams (
        name, display_name, leader_uuid, leader_name, member_count, pvp_enabled, created_at, updated_at, members_checked_at
      ) VALUES (
        @name, @displayName, @leaderUuid, @leaderName, @memberCount, @pvpEnabled, @createdAt, @updatedAt, 0
      )
      ON CONFLICT(name) DO UPDATE SET
        display_name = excluded.display_name,
        leader_uuid = excluded.leader_uuid,
        leader_name = excluded.leader_name,
        member_count = excluded.member_count,
        pvp_enabled = excluded.pvp_enabled,
        created_at = excluded.created_at,
        updated_at = excluded.updated_at
    `);
    for (const team of teams) {
      if (!team.name) continue;
      upsert.run({
        name: team.name,
        displayName: team.displayName,
        leaderUuid: team.leaderUuid,
        leaderName: team.leaderName,
        memberCount: team.memberCount,
        pvpEnabled: team.pvpEnabled ? 1 : 0,
        createdAt: team.createdAt,
        updatedAt: now,
      });
    }
    if (names.length > 0) {
      const marks = names.map(() => "?").join(",");
      db.prepare(`DELETE FROM team_members WHERE team_name NOT IN (${marks})`).run(...names);
      db.prepare(`DELETE FROM teams WHERE name NOT IN (${marks})`).run(...names);
    }
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already finished */
    }
    throw error;
  }
}

export function saveTeamMembers(teamName: string, members: TeamMember[]): number {
  const db = getDb();
  const existing = db.prepare("SELECT name FROM teams WHERE name = ? COLLATE NOCASE").get(teamName) as
    | { name: string }
    | undefined;
  const name = existing?.name ?? teamName;
  let added = 0;
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM team_members WHERE team_name = ?").run(name);
    const insert = db.prepare(
      "INSERT INTO team_members (team_name, uuid, username, leader, joined_at) VALUES (?, ?, ?, ?, ?)",
    );
    for (const member of members) {
      if (!member.uuid || !member.username) continue;
      insert.run(name, member.uuid, member.username, member.leader ? 1 : 0, member.joinedAt);
      if (rememberPlayer(member.uuid, member.username)) added += 1;
    }
    db.prepare("UPDATE teams SET members_checked_at = ?, member_count = ? WHERE name = ?").run(Date.now(), members.length, name);
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already finished */
    }
    throw error;
  }
  return added;
}

export function listTeams(): SavedTeam[] {
  const rows = getDb()
    .prepare(
      `SELECT
        name,
        COALESCE(display_name, name) AS displayName,
        leader_uuid AS leaderUuid,
        leader_name AS leaderName,
        member_count AS memberCount,
        pvp_enabled AS pvpEnabled,
        created_at AS createdAt
      FROM teams
      ORDER BY member_count DESC, displayName COLLATE NOCASE`,
    )
    .all() as (Omit<SavedTeam, "pvpEnabled"> & { pvpEnabled: number })[];
  return rows.map((row) => ({ ...row, pvpEnabled: row.pvpEnabled === 1 }));
}

export function getTeam(name: string): SavedTeam | null {
  const row = getDb()
    .prepare(
      `SELECT
        name,
        COALESCE(display_name, name) AS displayName,
        leader_uuid AS leaderUuid,
        leader_name AS leaderName,
        member_count AS memberCount,
        pvp_enabled AS pvpEnabled,
        created_at AS createdAt
      FROM teams
      WHERE name = ? COLLATE NOCASE`,
    )
    .get(name) as (Omit<SavedTeam, "pvpEnabled"> & { pvpEnabled: number }) | undefined;
  return row ? { ...row, pvpEnabled: row.pvpEnabled === 1 } : null;
}

export function getTeamMembers(name: string): SavedTeamMember[] {
  const rows = getDb()
    .prepare(
      `SELECT uuid, username, leader, joined_at AS joinedAt
       FROM team_members
       WHERE team_name = ? COLLATE NOCASE
       ORDER BY leader DESC, username COLLATE NOCASE`,
    )
    .all(name) as (Omit<SavedTeamMember, "leader"> & { leader: number })[];
  return rows.map((row) => ({ ...row, leader: row.leader === 1 }));
}

export function getPlayerTeam(uuid: string): { name: string; displayName: string } | null {
  const row = getDb()
    .prepare(
      `SELECT t.name AS name, COALESCE(t.display_name, t.name) AS displayName
       FROM team_members m
       JOIN teams t ON t.name = m.team_name
       WHERE m.uuid = ?
       ORDER BY m.joined_at DESC
       LIMIT 1`,
    )
    .get(uuid) as { name: string; displayName: string } | undefined;
  return row ?? null;
}

export function teamMembersCheckedAt(name: string): number {
  const row = getDb()
    .prepare("SELECT members_checked_at AS checkedAt FROM teams WHERE name = ? COLLATE NOCASE")
    .get(name) as { checkedAt: number } | undefined;
  return row?.checkedAt ?? 0;
}

export function listTeamsToCheck(limit: number): string[] {
  const rows = getDb()
    .prepare("SELECT name FROM teams ORDER BY members_checked_at ASC, member_count DESC LIMIT ?")
    .all(limit) as { name: string }[];
  return rows.map((row) => row.name);
}

export function getTeamMoneyLeaderboard(limit: number): TeamMoneyRow[] {
  const rows = getDb()
    .prepare(
      `SELECT
        t.name AS name,
        COALESCE(t.display_name, t.name) AS displayName,
        t.leader_uuid AS leaderUuid,
        t.leader_name AS leaderName,
        t.member_count AS memberCount,
        COUNT(p.balance) AS counted,
        SUM(p.balance) AS value
      FROM teams t
      JOIN team_members m ON m.team_name = t.name
      JOIN players p ON p.uuid = m.uuid AND p.balance IS NOT NULL
      GROUP BY t.name
      HAVING SUM(p.balance) IS NOT NULL
      ORDER BY value DESC, displayName COLLATE NOCASE`,
    )
    .all() as Omit<TeamMoneyRow, "rank">[];
  const ranked = rows.map((row) => ({
    ...row,
    memberCount: Number(row.memberCount),
    counted: Number(row.counted),
    value: Number(row.value),
    rank: rows.filter((other) => Number(other.value) > Number(row.value)).length + 1,
  }));
  return ranked.slice(0, limit);
}

export function pruneOldSnapshots() {
  const cutoff = Date.now() - RETENTION_MS;
  const db = getDb();
  db.prepare("DELETE FROM player_snapshots WHERE recorded_at < ?").run(cutoff);
  db.prepare("DELETE FROM price_snapshots WHERE recorded_at < ?").run(cutoff);
}
