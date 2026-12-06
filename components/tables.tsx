import Link from "next/link";
import { formatDate, formatMoney, formatNumber, formatOrderDate, formatStatus } from "@/lib/format";
import { displayItem } from "@/lib/items";
import type { AuctionHit, OrderHit, PlayerListing, PlayerOrder } from "@/lib/types";

export function playerHref(username: string): string {
  return `/player/${encodeURIComponent(username)}`;
}

const table = "w-full text-left text-sm";
const head = "text-xs uppercase tracking-wide text-stone-500";
const row = "border-t border-white/10";

export function ListingTable({ listings }: { listings: PlayerListing[] }) {
  if (listings.length === 0) {
    return <p className="text-sm text-stone-400">No listings.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className={table}>
        <thead className={head}>
          <tr>
            <th className="py-2 pr-3 font-medium">Price</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 pr-3 font-medium">Listed</th>
            <th className="py-2 font-medium">Buyer</th>
          </tr>
        </thead>
        <tbody>
          {listings.slice(0, 40).map((listing) => (
            <tr key={listing.id} className={row}>
              <td className="py-2.5 pr-3 tabular-nums">{formatMoney(listing.price)}</td>
              <td className="py-2.5 pr-3">{formatStatus(listing.status)}</td>
              <td className="py-2.5 pr-3 text-stone-300">{formatDate(listing.createdAt)}</td>
              <td className="py-2.5">
                {listing.buyerName ? (
                  <Link href={playerHref(listing.buyerName)} className="text-orange-200 hover:underline">
                    {listing.buyerName}
                  </Link>
                ) : (
                  <span className="text-stone-500">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-stone-500">The public API does not include the item name on a player&apos;s listings, so only price and status are shown.</p>
    </div>
  );
}

export function AuctionTable({ listings }: { listings: AuctionHit[] }) {
  if (listings.length === 0) {
    return <p className="text-sm text-stone-400">Nothing is listed right now.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className={table}>
        <thead className={head}>
          <tr>
            <th className="py-2 pr-3 font-medium">Price</th>
            <th className="py-2 pr-3 font-medium">Seller</th>
            <th className="py-2 font-medium">Expires</th>
          </tr>
        </thead>
        <tbody>
          {listings.map((listing) => (
            <tr key={listing.id} className={row}>
              <td className="py-2.5 pr-3 tabular-nums">{formatMoney(listing.price)}</td>
              <td className="py-2.5 pr-3">
                <Link href={playerHref(listing.sellerName)} className="text-orange-200 hover:underline">
                  {listing.sellerName}
                </Link>
              </td>
              <td className="py-2.5 text-stone-300">{formatDate(listing.expiresAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function OrderTable({ orders, showMaterial }: { orders: OrderHit[]; showMaterial?: boolean }) {
  if (orders.length === 0) {
    return <p className="text-sm text-stone-400">No buy orders.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className={table}>
        <thead className={head}>
          <tr>
            {showMaterial ? <th className="py-2 pr-3 font-medium">Item</th> : null}
            <th className="py-2 pr-3 font-medium">Unit price</th>
            <th className="py-2 font-medium">Buyer</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className={row}>
              {showMaterial ? <td className="py-2.5 pr-3">{displayItem(order.material)}</td> : null}
              <td className="py-2.5 pr-3 tabular-nums">{formatMoney(order.unitItemPrice)}</td>
              <td className="py-2.5">
                <Link href={playerHref(order.buyerName)} className="text-orange-200 hover:underline">
                  {order.buyerName}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PlayerOrderTable({ orders }: { orders: PlayerOrder[] }) {
  if (orders.length === 0) {
    return <p className="text-sm text-stone-400">No buy orders.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className={table}>
        <thead className={head}>
          <tr>
            <th className="py-2 pr-3 font-medium">Item</th>
            <th className="py-2 pr-3 font-medium">Unit price</th>
            <th className="py-2 pr-3 font-medium">Amount</th>
            <th className="py-2 pr-3 font-medium">Paid</th>
            <th className="py-2 font-medium">Expires</th>
          </tr>
        </thead>
        <tbody>
          {orders.slice(0, 40).map((order) => (
            <tr key={order.id} className={row}>
              <td className="py-2.5 pr-3">{displayItem(order.material)}</td>
              <td className="py-2.5 pr-3 tabular-nums">{formatMoney(order.unitItemPrice)}</td>
              <td className="py-2.5 pr-3 tabular-nums">
                {formatNumber(order.currentAmount)} / {formatNumber(order.maxAmount)}
              </td>
              <td className="py-2.5 pr-3 tabular-nums">{formatMoney(order.currentPaid)}</td>
              <td className="py-2.5 text-stone-300">{formatOrderDate(order.expireDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
