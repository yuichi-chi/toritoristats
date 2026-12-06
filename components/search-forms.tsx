import { searchAuctionItem, searchOrderItem, searchPlayer } from "@/lib/actions";
import { CATALOG } from "@/lib/items";

const field =
  "w-full rounded-full border border-white/10 bg-black/50 px-5 py-3 text-sm outline-none ring-orange-400/80 placeholder:text-stone-500 focus:ring-2";
const button =
  "shrink-0 rounded-full bg-gradient-to-r from-orange-400 to-rose-500 px-5 py-3 text-sm font-semibold text-stone-950 hover:brightness-110";

export function PlayerSearchForm({ compact = false, defaultValue = "" }: { compact?: boolean; defaultValue?: string }) {
  return (
    <form action={searchPlayer} className={compact ? "flex gap-2" : "mx-auto flex w-full max-w-xl gap-2"}>
      <input
        name="name"
        defaultValue={defaultValue}
        required
        placeholder="Username (Bedrock names start with .)"
        aria-label="Username"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        className={field}
      />
      <button type="submit" className={button}>
        Search
      </button>
    </form>
  );
}

export function ItemSearchForm({
  kind,
  defaultValue = "",
}: {
  kind: "auction" | "orders";
  defaultValue?: string;
}) {
  return (
    <form action={kind === "auction" ? searchAuctionItem : searchOrderItem} className="mx-auto flex w-full max-w-xl gap-2">
      <input
        name="q"
        defaultValue={defaultValue}
        list="item-names"
        required
        placeholder="Elytra, Diamond, minecraft:elytra"
        aria-label="Item"
        className={field}
      />
      <datalist id="item-names">
        {CATALOG.map((item) => (
          <option key={item.id} value={item.name} />
        ))}
      </datalist>
      <button type="submit" className={button}>
        Search
      </button>
    </form>
  );
}
