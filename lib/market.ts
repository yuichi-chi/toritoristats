import { displayItem, isMinecraftMaterial } from "./items";
import { allowPageFetch } from "./rate-limit";
import { rememberPlayer } from "./store";
import { fetchAuctionSearch, fetchOrderSearch } from "./toritori";
import type { AuctionHit, OrderHit } from "./types";

export type MarketData = {
  material: string;
  name: string;
  listings: AuctionHit[];
  orders: OrderHit[];
  floorPrice: number | null;
  topBuyPrice: number | null;
  stale: boolean;
};

const MARKET_CACHE_MS = 10 * 60 * 1000;
const globalForMarket = globalThis as unknown as { toritoriMarket?: Map<string, { at: number; data: MarketData }> };

function marketCache(): Map<string, { at: number; data: MarketData }> {
  if (!globalForMarket.toritoriMarket) globalForMarket.toritoriMarket = new Map();
  return globalForMarket.toritoriMarket;
}

export async function loadMarket(material: string, priority = 10): Promise<MarketData> {
  if (!isMinecraftMaterial(material)) {
    throw new Error("invalid material");
  }
  const cached = marketCache().get(material);
  if (cached && Date.now() - cached.at < MARKET_CACHE_MS) return cached.data;
  if (!allowPageFetch()) {
    if (cached) return { ...cached.data, stale: true };
    return {
      material,
      name: displayItem(material),
      listings: [],
      orders: [],
      floorPrice: null,
      topBuyPrice: null,
      stale: true,
    };
  }
  let listings: AuctionHit[] = [];
  let orders: OrderHit[] = [];
  let stale = false;

  const [auctionResult, orderResult] = await Promise.allSettled([
    fetchAuctionSearch(material, priority),
    fetchOrderSearch(material, priority),
  ]);

  if (auctionResult.status === "fulfilled") listings = auctionResult.value;
  else stale = true;
  if (orderResult.status === "fulfilled") orders = orderResult.value;
  else stale = true;

  const floorPrice = listings.length > 0 ? listings[0].price : null;
  const topBuyPrice = orders.length > 0 ? orders[0].unitItemPrice : null;

  if (auctionResult.status === "fulfilled" || orderResult.status === "fulfilled") {
    for (const listing of listings) rememberPlayer(listing.sellerUuid, listing.sellerName);
    for (const order of orders) rememberPlayer(order.buyerUuid, order.buyerName);
  }

  const data = {
    material,
    name: displayItem(material),
    listings,
    orders,
    floorPrice,
    topBuyPrice,
    stale,
  };
  marketCache().set(material, { at: Date.now(), data });
  return data;
}
