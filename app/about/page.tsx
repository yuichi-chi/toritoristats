import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="gradient-title text-4xl font-bold tracking-tight">About</h1>
        <p className="mt-3 text-stone-300">
          Toritori Stats is an unofficial fan site. It is not run by ToritoriSMP staff and is not affiliated with Mojang Studios.
        </p>
      </div>
      <section className={card}>
        <h2 className="text-lg font-semibold">What is saved</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-stone-300">
          <li>Player stats, auction listings, and buy orders returned by the public API.</li>
          <li>The homepage total adds unfilled buy-order cash from the 100 richest recorded players. That pass runs every 3 hours. Player money, charts, and leaderboards stay the wallet balance.</li>
          <li>Snapshots of player stats, kept for about 90 days so charts can show change. Item prices are not saved.</li>
          <li>Usernames found in searches, the auction house, buy orders, team rosters, and the public online sample. Team members are saved even when they are offline.</li>
        </ul>
      </section>
      <section className={card}>
        <h2 className="text-lg font-semibold">What this site does not do</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-stone-300">
          <li>It does not list every player. There is no public player directory.</li>
          <li>It does not show a player&apos;s auction item names. The API omits them.</li>
          <li>It does not include bounty or crate stats. Those are not in the public API.</li>
        </ul>
      </section>
      <section className={card}>
        <h2 className="text-lg font-semibold">How often it updates</h2>
        <p className="mt-3 text-sm leading-6 text-stone-300">
          Opening a page fetches fresh data when the API allows it. Every 3 minutes the site saves the names from the public online sample and refreshes the known players who were updated longest ago. The public API allows only 60 requests a minute, so one pass covers part of the list and the whole list takes about an hour. Your search goes first.
        </p>
      </section>
      <p className="text-sm text-stone-400">
        Server address: Java <span className="text-stone-200">toritorismp.net</span>, Bedrock{" "}
        <span className="text-stone-200">pe.toritorismp.net:19132</span>. Bedrock usernames need a leading dot.
      </p>
    </div>
  );
}
