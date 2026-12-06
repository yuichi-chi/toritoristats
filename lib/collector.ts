import { orderEscrowOf, refreshPlayer } from "./player";
import { rememberOnlinePlayers } from "./status";
import { getDb } from "./db";
import { fetchPlayerOrders, fetchTeamMembers, fetchTeams } from "./toritori";
import { listNewPlayers, listOldestKnownPlayers, listPlayersToRefresh, listRichestPlayers, listTeamsToCheck, pruneOldSnapshots, saveOrderEscrows, saveTeamMembers, saveTeams } from "./store";

const INTERVAL_MS = 30 * 60 * 1000;
const ONLINE_MS = 3 * 60 * 1000;
const ORDER_MS = 3 * 60 * 60 * 1000;
const TOP_ORDER_PLAYERS = 100;
const STALE_MS = 6 * 60 * 60 * 1000;
const PLAYERS_PER_CYCLE = 120;
const NEW_PLAYERS_PER_POLL = 12;
const KNOWN_PLAYERS_PER_POLL = 40;
const TEAMS_PER_POLL = 10;
const LOCK_MS = 45 * 60 * 1000;
const OWNER = `${process.pid}-${Math.random().toString(36).slice(2)}`;

const globalForCollector = globalThis as unknown as { toritoriCollector?: boolean };

function reportFailure(label: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[collector] ${label}: ${message}`);
}

function shouldRun(): boolean {
  if (process.env.NEXT_PHASE === "phase-production-build") return false;
  if (process.env.npm_lifecycle_event === "build") return false;
  return true;
}

function claimCollector(): boolean {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS collector_lock (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      owner TEXT NOT NULL,
      until_at INTEGER NOT NULL
    )
  `);
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT owner, until_at AS untilAt FROM collector_lock WHERE id = 1").get() as
      | { owner: string; untilAt: number }
      | undefined;
    if (row && row.untilAt > now && row.owner !== OWNER && ownerIsAlive(row.owner)) {
      db.exec("ROLLBACK");
      return false;
    }
    db.prepare(
      `INSERT INTO collector_lock (id, owner, until_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET owner = excluded.owner, until_at = excluded.until_at`,
    ).run(OWNER, now + LOCK_MS);
    db.exec("COMMIT");
    return true;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already finished */
    }
    throw error;
  }
}

function ownerIsAlive(owner: string): boolean {
  const pid = Number(owner.split("-")[0]);
  if (!Number.isInteger(pid) || pid <= 0) return true;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function ownsLock(): boolean {
  const row = getDb().prepare("SELECT owner, until_at AS untilAt FROM collector_lock WHERE id = 1").get() as
    | { owner: string; untilAt: number }
    | undefined;
  if (!row || row.owner !== OWNER || row.untilAt <= Date.now()) return false;
  getDb().prepare("UPDATE collector_lock SET until_at = ? WHERE id = 1 AND owner = ?").run(Date.now() + LOCK_MS, OWNER);
  return true;
}

async function collectOnlineSample() {
  const found = await rememberOnlinePlayers();
  const usernames = listNewPlayers(NEW_PLAYERS_PER_POLL);
  let ranked = 0;
  for (const username of usernames) {
    try {
      await refreshPlayer(username, 0, false);
      ranked += 1;
    } catch (error) {
      reportFailure(`new player failed ${username}`, error);
    }
  }
  console.log(`[collector] online sample=${found.sample} new=${found.added} ranked=${ranked}`);
}

async function refreshKnownPlayers() {
  const usernames = listOldestKnownPlayers(KNOWN_PLAYERS_PER_POLL);
  let refreshed = 0;
  for (const username of usernames) {
    try {
      await refreshPlayer(username, 0, false);
      refreshed += 1;
    } catch (error) {
      reportFailure(`known player failed ${username}`, error);
    }
  }
  console.log(`[collector] known refreshed=${refreshed}/${usernames.length}`);
}

async function refreshTeamSample() {
  const teams = await fetchTeams(0);
  if (teams.length > 0) saveTeams(teams);
  const names = listTeamsToCheck(TEAMS_PER_POLL);
  let added = 0;
  for (const name of names) {
    try {
      const members = await fetchTeamMembers(name, 0);
      if (members) added += saveTeamMembers(name, members);
    } catch (error) {
      reportFailure(`team failed ${name}`, error);
    }
  }
  console.log(`[collector] teams checked=${names.length} new players=${added}`);
}

async function refreshTopOrderEscrow() {
  const players = listRichestPlayers(TOP_ORDER_PLAYERS);
  const updates: { uuid: string; escrow: number }[] = [];
  for (const player of players) {
    try {
      const orders = await fetchPlayerOrders(player.username, 0);
      updates.push({ uuid: player.uuid, escrow: orderEscrowOf(orders) });
    } catch (error) {
      reportFailure(`orders failed ${player.username}`, error);
    }
  }
  saveOrderEscrows(updates, players.map((player) => player.uuid));
  const escrow = updates.reduce((sum, row) => sum + row.escrow, 0);
  console.log(`[collector] top orders checked=${updates.length}/${players.length} escrow=${escrow}`);
}

function orderCheckDue(): boolean {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_check (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      checked_at INTEGER NOT NULL
    )
  `);
  const row = db.prepare("SELECT checked_at AS checkedAt FROM order_check WHERE id = 1").get() as
    | { checkedAt: number }
    | undefined;
  return !row || Date.now() - row.checkedAt >= ORDER_MS;
}

function markOrderCheck() {
  getDb()
    .prepare(
      `INSERT INTO order_check (id, checked_at) VALUES (1, ?)
       ON CONFLICT(id) DO UPDATE SET checked_at = excluded.checked_at`,
    )
    .run(Date.now());
}

async function runCycle() {
  const started = Date.now();
  if (orderCheckDue()) {
    try {
      await refreshTopOrderEscrow();
      markOrderCheck();
    } catch (error) {
      reportFailure("top orders failed", error);
    }
  }
  try {
    await collectOnlineSample();
  } catch (error) {
    reportFailure("online sample failed", error);
  }

  const usernames = listPlayersToRefresh(PLAYERS_PER_CYCLE, Date.now() - STALE_MS);
  let playersOk = 0;
  for (const username of usernames) {
    try {
      await refreshPlayer(username, 0, false);
      playersOk += 1;
    } catch (error) {
      reportFailure(`player failed ${username}`, error);
    }
  }

  pruneOldSnapshots();
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`[collector] cycle done in ${seconds}s players=${playersOk}/${usernames.length}`);
}

export function startCollector() {
  if (globalForCollector.toritoriCollector || !shouldRun()) return;
  globalForCollector.toritoriCollector = true;
  console.log("[collector] started");

  let polling = false;
  const pollOnline = async () => {
    if (polling) return;
    polling = true;
    try {
      if (!ownsLock()) return;
      await collectOnlineSample();
      await refreshKnownPlayers();
      await refreshTeamSample();
    } catch (error) {
      reportFailure("online poll failed", error);
    } finally {
      polling = false;
    }
  };

  const tick = async () => {
    try {
      if (claimCollector()) await runCycle();
    } catch (error) {
      reportFailure("cycle failed", error);
    } finally {
      setTimeout(tick, INTERVAL_MS);
    }
  };

  void tick();
  setInterval(() => void pollOnline(), ONLINE_MS);
}
