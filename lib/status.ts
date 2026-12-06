import { rememberPlayer } from "./store";
import type { ServerStatus } from "./types";

type Cache = { at: number; data: ServerStatus };
const globalForStatus = globalThis as unknown as { toritoriStatus?: Cache };

const EMPTY: ServerStatus = {
  online: false,
  onlinePlayers: null,
  maxPlayers: null,
  version: null,
  icon: null,
};

type StatusResponse = {
  online?: boolean;
  version?: { name_clean?: string };
  players?: {
    online?: number;
    max?: number;
    list?: { uuid?: string; name_clean?: string }[];
  };
  icon?: string;
};

async function fetchServerStatus(): Promise<{ data: ServerStatus; names: { uuid: string; name: string }[] }> {
  const response = await fetch("https://api.mcstatus.io/v2/status/java/toritorismp.net", {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(String(response.status));
  const json = (await response.json()) as StatusResponse;
  const names = (json.players?.list ?? []).flatMap((player) =>
    player.uuid && player.name_clean ? [{ uuid: player.uuid, name: player.name_clean }] : [],
  );
  return {
    data: {
      online: Boolean(json.online),
      onlinePlayers: typeof json.players?.online === "number" ? json.players.online : null,
      maxPlayers: typeof json.players?.max === "number" ? json.players.max : null,
      version: json.version?.name_clean ?? null,
      icon: typeof json.icon === "string" ? json.icon : null,
    },
    names,
  };
}

export async function rememberOnlinePlayers(): Promise<{ sample: number; added: number }> {
  const { data, names } = await fetchServerStatus();
  let added = 0;
  for (const player of names) {
    if (rememberPlayer(player.uuid, player.name)) added += 1;
  }
  globalForStatus.toritoriStatus = { at: Date.now(), data };
  return { sample: names.length, added };
}

export async function getServerStatus(): Promise<ServerStatus> {
  const cached = globalForStatus.toritoriStatus;
  if (cached && Date.now() - cached.at < 5 * 60 * 1000) return cached.data;

  try {
    const { data, names } = await fetchServerStatus();
    for (const player of names) rememberPlayer(player.uuid, player.name);
    globalForStatus.toritoriStatus = { at: Date.now(), data };
    return data;
  } catch {
    return cached?.data ?? EMPTY;
  }
}
