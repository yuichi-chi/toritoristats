import Link from "next/link";
import { Skin } from "@/components/skin";
import { PlayerSearchForm } from "@/components/search-forms";
import { formatMoney, formatNumber, formatSignedMoney } from "@/lib/format";
import { getEconomySummary, popularSearches, topPlayers } from "@/lib/store";
import { getServerStatus } from "@/lib/status";

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5 transition hover:border-orange-400/45";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const [status, rich, searches, economy] = await Promise.all([
    getServerStatus(),
    Promise.resolve(topPlayers(8)),
    Promise.resolve(popularSearches(8)),
    Promise.resolve(getEconomySummary()),
  ]);

  return (
    <div className="space-y-12">
      <section className="mx-auto max-w-3xl py-8 text-center">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-orange-200/80">Unofficial ToritoriSMP stats</p>
        <h1 className="gradient-title mt-3 text-5xl font-bold tracking-tight sm:text-6xl">Toritori Stats</h1>
        <p className="mx-auto mt-4 max-w-xl text-stone-400">
          Look up a player, browse leaderboards, and check auction prices. Rankings cover players this site has seen, not the whole server.
        </p>
        <div className="mt-8">
          <PlayerSearchForm />
        </div>
        {params.error === "name" ? (
          <p className="mt-3 text-sm text-rose-300">Use 2–32 letters, numbers, underscores, or dots. Bedrock names start with a dot.</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-4 py-2">
            <span className={`h-2 w-2 rounded-full ${status.online ? "bg-emerald-400" : "bg-rose-400"}`} />
            {status.online ? `Online ${status.onlinePlayers ?? 0}/${status.maxPlayers ?? 0}` : "Offline"}
          </span>
          {status.version ? (
            <span className="rounded-full border border-white/10 bg-black/40 px-4 py-2 text-stone-300">{status.version}</span>
          ) : null}
          <span className="rounded-full border border-white/10 bg-black/40 px-4 py-2 text-stone-300">toritorismp.net</span>
        </div>
        <Link href="/stats" className={`${card} mx-auto mt-8 block max-w-xl text-left`}>
          <p className="text-xs uppercase tracking-wide text-stone-500">Total money</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{formatMoney(economy.totalMoney)}</p>
          <p className="mt-1 text-sm text-stone-400">
            {economy.moneyChange == null ? "24h change is not ready yet" : `${formatSignedMoney(economy.moneyChange)} in 24h`}
            {" · "}
            {formatNumber(economy.players)} recorded players
          </p>
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Top money</h2>
            <Link href="/leaderboard" className="text-sm text-orange-200 hover:underline">
              Leaderboards
            </Link>
          </div>
          <ol className="space-y-2">
            {rich.map((player, index) => (
              <li key={player.uuid}>
                <Link href={`/player/${encodeURIComponent(player.username)}`} className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-white/5">
                  <span className={`w-6 text-sm font-semibold tabular-nums ${index < 3 ? "text-orange-300" : "text-stone-500"}`}>{index + 1}</span>
                  <Skin uuid={player.uuid} size={28} />
                  <span className="min-w-0 flex-1 truncate">{player.username}</span>
                  <span className="tabular-nums text-stone-200">{formatMoney(player.balance ?? 0)}</span>
                </Link>
              </li>
            ))}
            {rich.length === 0 ? <li className="text-sm text-stone-400">No players saved yet. Search one to start the list.</li> : null}
          </ol>
        </div>
        <div className={card}>
            <h2 className="mb-4 text-lg font-semibold">Popular searches</h2>
          <ul className="space-y-2">
            {searches.map((player) => (
              <li key={player.uuid}>
                <Link href={`/player/${encodeURIComponent(player.username)}`} className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-white/5">
                  <Skin uuid={player.uuid} size={28} />
                  <span className="min-w-0 flex-1 truncate">{player.username}</span>
                  <span className="text-xs text-stone-500">{formatNumber(player.searchCount)} searches</span>
                </Link>
              </li>
            ))}
            {searches.length === 0 ? <li className="text-sm text-stone-400">Searches will show up here.</li> : null}
          </ul>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className={card}>
          <h2 className="font-semibold">Where do the numbers come from?</h2>
          <p className="mt-2 text-sm leading-6 text-stone-400">The public ToritoriSMP API. This site does not invent stats.</p>
        </article>
        <article className={card}>
          <h2 className="font-semibold">Is the leaderboard everyone?</h2>
          <p className="mt-2 text-sm leading-6 text-stone-400">No. It ranks players found through searches, auction, orders, and the online sample.</p>
        </article>
        <article className={card}>
          <h2 className="font-semibold">Why is history empty?</h2>
          <p className="mt-2 text-sm leading-6 text-stone-400">The API returns the current value only. Lines appear after this site has saved more than one snapshot.</p>
        </article>
      </section>
    </div>
  );
}
