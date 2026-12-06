import { ItemSearchForm } from "@/components/search-forms";
import { OrderTable } from "@/components/tables";
import { formatMoney } from "@/lib/format";
import { displayItem, isMinecraftMaterial, itemIdOf, materialOf } from "@/lib/items";
import { loadMarket } from "@/lib/market";

export const metadata = { title: "Orders" };

const card = "rounded-3xl border border-white/10 bg-white/[0.035] p-5";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string; error?: string }>;
}) {
  const params = await searchParams;
  const candidate = params.item ? materialOf(itemIdOf(params.item)) : null;
  const material = candidate && isMinecraftMaterial(candidate) ? candidate : null;
  const market = material ? await loadMarket(material) : null;

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="gradient-title text-4xl font-bold tracking-tight">Orders</h1>
        <p className="mt-2 text-sm text-stone-400">Buy orders, highest unit price first. Up to 30 results.</p>
        <div className="mt-6">
          <ItemSearchForm kind="orders" defaultValue={material ? displayItem(material) : ""} />
        </div>
        {params.error ? <p className="mt-3 text-sm text-rose-300">Try an English name, a Japanese alias, or an id like minecraft:diamond.</p> : null}
      </div>
      {market ? (
        <section className={card}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{displayItem(market.material)}</h2>
              <p className="text-sm text-stone-400">{market.orders.length} orders</p>
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {market.orders[0] ? formatMoney(market.orders[0].unitItemPrice) : "—"}
            </p>
          </div>
          <OrderTable orders={market.orders} />
        </section>
      ) : (
        <p className="text-center text-sm text-stone-400">Search an item to see who is buying it.</p>
      )}
    </div>
  );
}
