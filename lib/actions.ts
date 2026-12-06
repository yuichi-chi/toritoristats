"use server";

import { redirect } from "next/navigation";
import { isValidUsername } from "./format";
import { resolveItemQuery } from "./items";

export async function searchPlayer(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!isValidUsername(name)) {
    redirect(`/?error=name&q=${encodeURIComponent(name)}`);
  }
  redirect(`/player/${encodeURIComponent(name)}`);
}

export async function searchAuctionItem(formData: FormData) {
  const query = String(formData.get("q") ?? "").trim();
  const material = resolveItemQuery(query);
  if (!material) {
    redirect(`/auction?error=1&q=${encodeURIComponent(query)}`);
  }
  redirect(`/auction/${encodeURIComponent(material.slice("minecraft:".length))}`);
}

export async function searchOrderItem(formData: FormData) {
  const query = String(formData.get("q") ?? "").trim();
  const material = resolveItemQuery(query);
  if (!material) {
    redirect(`/orders?error=1&q=${encodeURIComponent(query)}`);
  }
  redirect(`/orders?item=${encodeURIComponent(material.slice("minecraft:".length))}`);
}
