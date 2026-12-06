import Link from "next/link";
import { formatDate, formatNumber } from "@/lib/format";
import { loadTeamList } from "@/lib/teams";

export const metadata = { title: "Teams" };

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default async function TeamsPage() {
  const teams = await loadTeamList();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="gradient-title text-4xl font-bold tracking-tight">Teams</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-400">
          {formatNumber(teams.length)} teams, largest first. Names come from the public API, including players who are offline.
        </p>
      </div>
      <section className={card}>
        <ol>
          {teams.map((team) => (
            <li key={team.name} className="border-t border-white/10 first:border-t-0">
              <Link href={`/teams/${encodeURIComponent(team.name)}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-white/[0.03]">
                <span className="min-w-0 flex-1 truncate font-medium">{team.displayName}</span>
                <span className="truncate text-sm text-stone-400">{team.leaderName}</span>
                <span className="text-sm tabular-nums text-stone-300">{formatNumber(team.memberCount)} members</span>
                <span className="text-xs text-stone-500">{team.pvpEnabled ? "PvP on" : "PvP off"}</span>
                <span className="text-xs text-stone-500">{formatDate(team.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ol>
        {teams.length === 0 ? <p className="text-sm text-stone-400">No teams saved yet.</p> : null}
      </section>
    </div>
  );
}
