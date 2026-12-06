import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HistoryChart } from "@/components/charts";
import { PlayerSearchForm } from "@/components/search-forms";
import { Skin } from "@/components/skin";
import { formatAgo, formatDate, formatKd, formatMoney, formatNumber, formatPlaytime } from "@/lib/format";
import { loadPlayer } from "@/lib/player";
import { getPlayerTeam, LEADERBOARD } from "@/lib/store";

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return { title: decodeURIComponent(name) };
}

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default async function PlayerPage({ params }: Props) {
  const { name } = await params;
  const username = decodeURIComponent(name);
  const data = await loadPlayer(username);
  if (!data) notFound();
  if ("busy" in data) {
    return (
      <div className={`${card} text-center`}>
        <h1 className="text-2xl font-bold">{username}</h1>
        <p className="mt-3 text-stone-300">The API is busy. Try again in a minute. Saved numbers will show when a request gets through.</p>
      </div>
    );
  }

  const rankByKey = new Map(data.ranks.map((rank) => [rank.key, rank]));
  const team = getPlayerTeam(data.player.uuid);
  const cards = [
    { label: "Money", value: formatMoney(data.player.balance ?? 0), raw: data.player.balance ?? 0, rank: rankByKey.get("balance") },
    { label: "Shards", value: formatNumber(data.player.shards ?? 0), raw: data.player.shards ?? 0, rank: rankByKey.get("shards") },
    { label: "Kills", value: formatNumber(data.player.playerKills ?? 0), raw: data.player.playerKills ?? 0, rank: rankByKey.get("player_kills") },
    { label: "Deaths", value: formatNumber(data.player.deaths ?? 0), raw: data.player.deaths ?? 0, rank: rankByKey.get("deaths") },
    { label: "K/D", value: formatKd(data.player.playerKills ?? 0, data.player.deaths ?? 0), raw: null },
    { label: "Playtime", value: formatPlaytime(data.player.playtimeTicks ?? 0), raw: data.player.playtimeTicks ?? 0, rank: rankByKey.get("playtime_ticks") },
    { label: "Blocks Placed", value: formatNumber(data.player.placeBlocks ?? 0), raw: data.player.placeBlocks ?? 0, rank: rankByKey.get("place_blocks") },
    { label: "Blocks Broken", value: formatNumber(data.player.brokeBlocks ?? 0), raw: data.player.brokeBlocks ?? 0, rank: rankByKey.get("broke_blocks") },
    { label: "Mob Kills", value: formatNumber(data.player.mobKills ?? 0), raw: data.player.mobKills ?? 0, rank: rankByKey.get("mob_kills") },
    { label: "Shop", value: formatMoney(data.player.shop ?? 0), raw: data.player.shop ?? 0, rank: rankByKey.get("shop") },
    { label: "Sell", value: formatMoney(data.player.sell ?? 0), raw: data.player.sell ?? 0, rank: rankByKey.get("sell") },
  ];

  return (
    <div className="space-y-6">
      <section className={`${card} flex flex-wrap items-center gap-5`}>
        <Skin uuid={data.player.uuid} size={88} body />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-bold">{data.player.username}</h1>
          {team ? (
            <p className="mt-1 text-sm text-stone-300">
              Team{" "}
              <Link href={`/teams/${encodeURIComponent(team.name)}`} className="text-orange-200 hover:underline">
                {team.displayName}
              </Link>
            </p>
          ) : null}
          <p className="mt-1 text-sm text-stone-400">
            Updated {formatAgo(data.player.updatedAt)} · {formatDate(data.player.updatedAt)}
          </p>
          {data.stale ? <p className="mt-1 text-sm text-amber-200">Showing the last saved stats. The latest fetch did not finish.</p> : null}
          <p className="mt-1 font-mono text-xs text-stone-500">{data.player.uuid}</p>
        </div>
        <div className="w-full sm:w-80">
          <PlayerSearchForm compact defaultValue={data.player.username} />
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((item) => (
          <article key={item.label} className={card}>
            <p className="text-xs uppercase tracking-wide text-stone-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{item.value}</p>
            {item.rank && item.raw === 0 && item.rank.rank === 1 ? (
              <p className="mt-1 text-xs text-stone-500">Not reported by the API</p>
            ) : item.rank ? (
              <p className="mt-1 text-xs text-stone-500">
                #{item.rank.rank} of {item.rank.total}
              </p>
            ) : null}
          </article>
        ))}
      </section>

      <HistoryChart points={data.history.map((point) => ({ ...point, time: formatDate(point.recordedAt) }))} />

      <p className="text-xs text-stone-500">
        Ranks use {LEADERBOARD.length} tracked stats among players saved here. K/D is kills divided by deaths.
      </p>
    </div>
  );
}
