import Link from "next/link";
import { Skin } from "@/components/skin";
import { formatMoneyPrecise, formatNumber, formatPlaytime } from "@/lib/format";
import { getLeaderboard, getTeamMoneyLeaderboard, LEADERBOARD, leaderboardStat } from "@/lib/store";

export const metadata = { title: "Leaderboards" };

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

function renderValue(kind: string, value: number): string {
  if (kind === "money") return formatMoneyPrecise(value);
  if (kind === "playtime") return formatPlaytime(value);
  return formatNumber(value);
}

const chip = "rounded-full px-3 py-1.5 text-sm";
const chipOn = "bg-white text-stone-950";
const chipOff = "border border-white/10 text-stone-300 hover:bg-white/5";

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ stat?: string }> }) {
  const params = await searchParams;
  const teamMoney = params.stat === "team_money";
  const stat = leaderboardStat(teamMoney ? undefined : params.stat);
  const board = teamMoney ? null : getLeaderboard(stat.key, 100);
  const teams = teamMoney ? getTeamMoneyLeaderboard(100) : [];
  const rows = board?.rows ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="gradient-title text-4xl font-bold tracking-tight">Leaderboards</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-400">
          {teamMoney
            ? "baltop team is the sum of member balances saved here. Members without stats are left out. A tie shares the same place."
            : "Ranked among players this site has recorded. A tie shares the same place. This is not the full server."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {LEADERBOARD.map((item) => (
          <Link key={item.key} href={`/leaderboard?stat=${item.key}`} className={`${chip} ${!teamMoney && item.key === stat.key ? chipOn : chipOff}`}>
            {item.key === "balance" ? "baltop" : item.label}
          </Link>
        ))}
        <Link href="/leaderboard?stat=team_money" className={`${chip} ${teamMoney ? chipOn : chipOff}`}>
          baltop team
        </Link>
      </div>
      <section className={card}>
        {teamMoney ? (
          <ol>
            {teams.map((team) => (
              <li key={team.name} className="border-t border-white/10 first:border-t-0">
                <Link href={`/teams/${encodeURIComponent(team.name)}`} className="flex items-center gap-3 py-3 hover:bg-white/[0.03]">
                  <span className={`w-10 text-lg font-semibold tabular-nums ${team.rank <= 3 ? "text-orange-300" : "text-stone-500"}`}>{team.rank}</span>
                  <Skin uuid={team.leaderUuid} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{team.displayName}</span>
                    <span className="block truncate text-xs text-stone-500">
                      {team.leaderName} · {formatNumber(team.counted)} of {formatNumber(team.memberCount)} members
                    </span>
                  </span>
                  <span className="tabular-nums">{formatMoneyPrecise(team.value)}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <ol>
            {rows.map((row) => (
              <li key={row.uuid} className="border-t border-white/10 first:border-t-0">
                <Link href={`/player/${encodeURIComponent(row.username)}`} className="flex items-center gap-3 py-3 hover:bg-white/[0.03]">
                  <span className={`w-10 text-lg font-semibold tabular-nums ${row.rank <= 3 ? "text-orange-300" : "text-stone-500"}`}>{row.rank}</span>
                  <Skin uuid={row.uuid} size={32} />
                  <span className="min-w-0 flex-1 truncate font-medium">{row.username}</span>
                  <span className="tabular-nums">{renderValue(stat.kind, row.value)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        {teamMoney && teams.length === 0 ? (
          <p className="text-sm text-stone-400">No team totals yet. Member stats are still being collected.</p>
        ) : null}
        {!teamMoney && rows.length === 0 ? (
          <p className="text-sm text-stone-400">
            {board?.unavailable
              ? "The public API reports 0 for every saved player, so this board has no real ranking."
              : "No records yet."}
          </p>
        ) : null}
      </section>
    </div>
  );
}
