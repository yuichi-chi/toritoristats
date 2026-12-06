import Link from "next/link";
import { Skin } from "@/components/skin";
import { formatMoney, formatNumber, formatPlaytimeTotal, formatSignedMoney } from "@/lib/format";
import { getServerStatus } from "@/lib/status";
import { getEconomySummary, topPlayers } from "@/lib/store";

export const metadata = { title: "Stats" };

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default async function StatsPage() {
  const [economy, status, holders] = await Promise.all([
    Promise.resolve(getEconomySummary()),
    getServerStatus(),
    Promise.resolve(topPlayers(10)),
  ]);
  const cards = [
    {
      label: "Total Money",
      value: formatMoney(economy.balance),
      note:
        economy.moneyChange == null
          ? "Not enough history for a 24h change"
          : `${formatSignedMoney(economy.moneyChange)} in 24h across ${formatNumber(economy.moneyChangePlayers)} players`,
    },
    { label: "Total Playtime", value: formatPlaytimeTotal(economy.playtimeTicks), note: "Combined playtime of recorded players" },
    { label: "Player Kills", value: formatNumber(economy.playerKills), note: "Total PvP kills" },
    { label: "Player Deaths", value: formatNumber(economy.deaths), note: "Total deaths" },
    {
      label: "Blocks Placed",
      value: economy.placeBlocks > 0 ? formatNumber(economy.placeBlocks) : "Not reported",
      note: economy.placeBlocks > 0 ? "Total blocks placed" : "The public API reports 0 for every player",
    },
    {
      label: "Blocks Broken",
      value: economy.brokeBlocks > 0 ? formatNumber(economy.brokeBlocks) : "Not reported",
      note: economy.brokeBlocks > 0 ? "Total blocks broken" : "The public API reports 0 for every player",
    },
    { label: "Mobs Killed", value: formatNumber(economy.mobKills), note: "Total mob kills" },
    { label: "Shop Purchases", value: formatMoney(economy.shop), note: "Total money spent in shops" },
    {
      label: "Items Sold",
      value: formatMoney(economy.sell),
      note: "Total money earned from selling items",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="gradient-title text-4xl font-bold tracking-tight">Economy</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-400">
          Totals for {formatNumber(economy.players)} recorded players. This is not the whole server.
        </p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-4 py-2 text-sm">
          <span className={`h-2 w-2 rounded-full ${status.online ? "bg-emerald-400" : "bg-rose-400"}`} />
          {status.online ? `Online ${status.onlinePlayers ?? 0}/${status.maxPlayers ?? 0}` : "Offline"}
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item) => (
          <article key={item.label} className={card}>
            <p className="text-xs uppercase tracking-wide text-stone-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{item.value}</p>
            <p className="mt-1 text-xs text-stone-500">{item.note}</p>
          </article>
        ))}
      </section>
      <section className={card}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Top Money Holders</h2>
          <Link href="/leaderboard?stat=balance" className="text-sm text-orange-200 hover:underline">
            Leaderboards
          </Link>
        </div>
        <ol className="space-y-2">
          {holders.map((player, index) => (
            <li key={player.uuid}>
              <Link href={`/player/${encodeURIComponent(player.username)}`} className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-white/5">
                <span className={`w-6 text-sm font-semibold tabular-nums ${index < 3 ? "text-orange-300" : "text-stone-500"}`}>{index + 1}</span>
                <Skin uuid={player.uuid} size={28} />
                <span className="min-w-0 flex-1 truncate">{player.username}</span>
                <span className="tabular-nums">{formatMoney(player.balance ?? 0)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
