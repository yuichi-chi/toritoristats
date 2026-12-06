import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemSearchForm } from "@/components/search-forms";
import { AuctionTable, OrderTable } from "@/components/tables";
import { formatMoney } from "@/lib/format";
import { displayItem, isMinecraftMaterial, itemIdOf, materialOf } from "@/lib/items";
import { loadMarket } from "@/lib/market";

type Props = { params: Promise<{ item: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { item } = await params;
  return { title: displayItem(decodeURIComponent(item)) };
}

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default async function AuctionItemPage({ params }: Props) {
  const { item } = await params;
  const material = materialOf(itemIdOf(decodeURIComponent(item)));
  if (!isMinecraftMaterial(material)) notFound();
  const market = await loadMarket(material);
  const topBuy = market.orders[0]?.unitItemPrice ?? null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-stone-500">Auction</p>
        <h1 className="gradient-title text-4xl font-bold tracking-tight">{displayItem(material)}</h1>
        <p className="mt-1 font-mono text-xs text-stone-500">{material}</p>
        {market.stale ? <p className="mt-1 text-sm text-amber-200">Showing the last result. A new lookup was skipped so the API limit stays available.</p> : null}
      </div>
      <ItemSearchForm kind="auction" defaultValue={displayItem(material)} />
      <section className="grid gap-3 sm:grid-cols-3">
        <article className={card}>
          <p className="text-xs uppercase tracking-wide text-stone-500">Lowest ask</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{market.listings[0] ? formatMoney(market.listings[0].price) : "—"}</p>
        </article>
        <article className={card}>
          <p className="text-xs uppercase tracking-wide text-stone-500">Listings</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{market.listings.length}</p>
        </article>
        <article className={card}>
          <p className="text-xs uppercase tracking-wide text-stone-500">Highest bid</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{topBuy == null ? "—" : formatMoney(topBuy)}</p>
        </article>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <div className={card}>
          <h2 className="mb-3 text-lg font-semibold">Active listings</h2>
          <AuctionTable listings={market.listings} />
        </div>
        <div className={card}>
          <h2 className="mb-3 text-lg font-semibold">Buy orders</h2>
          <OrderTable orders={market.orders} />
        </div>
      </section>
    </div>
  );
}
