import fs from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import { CATALOG, materialOf } from "./items";

const globalForDb = globalThis as unknown as { toritoriDb?: DatabaseSync };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS players (
  uuid TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  balance REAL,
  player_kills INTEGER,
  deaths INTEGER,
  mob_kills INTEGER,
  playtime_ticks INTEGER,
  shards INTEGER,
  place_blocks INTEGER,
  broke_blocks INTEGER,
  shop REAL,
  sell REAL,
  order_escrow REAL,
  updated_at INTEGER NOT NULL DEFAULT 0,
  first_seen_at INTEGER NOT NULL,
  search_count INTEGER NOT NULL DEFAULT 0,
  last_searched_at INTEGER
);

CREATE TABLE IF NOT EXISTS player_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL,
  recorded_at INTEGER NOT NULL,
  balance REAL,
  player_kills INTEGER,
  deaths INTEGER,
  mob_kills INTEGER,
  playtime_ticks INTEGER,
  shards INTEGER,
  place_blocks INTEGER,
  broke_blocks INTEGER,
  shop REAL,
  sell REAL,
  order_escrow REAL
);

CREATE INDEX IF NOT EXISTS idx_player_snapshots_uuid_time
  ON player_snapshots(uuid, recorded_at);

CREATE TABLE IF NOT EXISTS tracked_items (
  material TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  source TEXT NOT NULL,
  last_floor_price REAL,
  last_buy_price REAL,
  last_listing_count INTEGER,
  last_buy_count INTEGER,
  updated_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS price_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material TEXT NOT NULL,
  recorded_at INTEGER NOT NULL,
  floor_price REAL,
  listing_count INTEGER NOT NULL,
  top_buy_price REAL,
  buy_order_count INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_price_snapshots_material_time
  ON price_snapshots(material, recorded_at);

CREATE TABLE IF NOT EXISTS teams (
  name TEXT PRIMARY KEY,
  display_name TEXT,
  leader_uuid TEXT NOT NULL,
  leader_name TEXT NOT NULL,
  member_count INTEGER NOT NULL,
  pvp_enabled INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  members_checked_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS team_members (
  team_name TEXT NOT NULL,
  uuid TEXT NOT NULL,
  username TEXT NOT NULL,
  leader INTEGER NOT NULL,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (team_name, uuid)
);

CREATE INDEX IF NOT EXISTS idx_team_members_uuid
  ON team_members(uuid);
`;

function ensureColumn(db: DatabaseSync, table: string, column: string, type: string) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (columns.some((item) => item.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}

function seedItems(db: DatabaseSync) {
  const insert = db.prepare(`
    INSERT INTO tracked_items (material, display_name, source, updated_at)
    VALUES (@material, @displayName, 'seed', 0)
    ON CONFLICT(material) DO UPDATE SET display_name = excluded.display_name
  `);
  for (const item of CATALOG) {
    insert.run({ material: materialOf(item.id), displayName: item.name });
  }
}

export function getDb(): DatabaseSync {
  if (globalForDb.toritoriDb) return globalForDb.toritoriDb;
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "toritori.db"));
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec(SCHEMA);
  ensureColumn(db, "players", "order_escrow", "REAL");
  ensureColumn(db, "player_snapshots", "order_escrow", "REAL");
  seedItems(db);
  globalForDb.toritoriDb = db;
  return db;
}
