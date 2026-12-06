import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Skin } from "@/components/skin";
import { formatDate, formatNumber } from "@/lib/format";
import { loadTeam } from "@/lib/teams";

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return { title: decodeURIComponent(name) };
}

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default async function TeamPage({ params }: Props) {
  const { name } = await params;
  const data = await loadTeam(decodeURIComponent(name));
  if (!data) notFound();
  const { team, members } = data;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-stone-500">
          <Link href="/teams" className="text-orange-200 hover:underline">
            Teams
          </Link>
        </p>
        <h1 className="gradient-title text-4xl font-bold tracking-tight">{team.displayName}</h1>
        <p className="mt-2 text-sm text-stone-400">
          Leader {team.leaderName} · {formatNumber(team.memberCount)} members · {team.pvpEnabled ? "PvP on" : "PvP off"} · Created{" "}
          {formatDate(team.createdAt)}
        </p>
      </div>
      <section className={card}>
        <ol>
          {members.map((member) => (
            <li key={member.uuid} className="border-t border-white/10 first:border-t-0">
              <Link href={`/player/${encodeURIComponent(member.username)}`} className="flex items-center gap-3 py-3 hover:bg-white/[0.03]">
                <Skin uuid={member.uuid} size={32} />
                <span className="min-w-0 flex-1 truncate font-medium">{member.username}</span>
                {member.leader ? <span className="text-xs uppercase tracking-wide text-orange-200">Leader</span> : null}
                <span className="text-xs text-stone-500">{formatDate(member.joinedAt)}</span>
              </Link>
            </li>
          ))}
        </ol>
        {members.length === 0 ? <p className="text-sm text-stone-400">No members saved yet.</p> : null}
      </section>
    </div>
  );
}
