import { ItemSearchForm } from "@/components/search-forms";

export const metadata = { title: "Auction" };

export default async function AuctionPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-3xl text-center">
      <h1 className="gradient-title text-4xl font-bold tracking-tight">Auction</h1>
      <p className="mt-2 text-sm text-stone-400">Active listings, cheapest first. Up to 30 results. Prices are not tracked over time.</p>
      <div className="mt-6">
        <ItemSearchForm kind="auction" />
      </div>
      {params.error ? <p className="mt-3 text-sm text-rose-300">Try an English name, a Japanese alias, or an id like minecraft:elytra.</p> : null}
    </div>
  );
}
