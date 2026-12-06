export type CatalogItem = {
  id: string;
  name: string;
  aliases: string[];
};

export const CATALOG: CatalogItem[] = [
  { id: "elytra", name: "Elytra", aliases: ["エリトラ"] },
  { id: "diamond", name: "Diamond", aliases: ["ダイヤモンド", "ダイヤ"] },
  { id: "diamond_block", name: "Diamond Block", aliases: ["ダイヤモンドブロック", "ダイヤブロック"] },
  { id: "netherite_ingot", name: "Netherite Ingot", aliases: ["ネザライトインゴット", "ネザライト"] },
  { id: "netherite_block", name: "Netherite Block", aliases: ["ネザライトブロック"] },
  { id: "ancient_debris", name: "Ancient Debris", aliases: ["古代の残骸"] },
  { id: "totem_of_undying", name: "Totem of Undying", aliases: ["不死のトーテム", "トーテム"] },
  { id: "shulker_box", name: "Shulker Box", aliases: ["シュルカーボックス"] },
  { id: "shulker_shell", name: "Shulker Shell", aliases: ["シュルカーの殻", "シュルカーシェル"] },
  { id: "ender_chest", name: "Ender Chest", aliases: ["エンダーチェスト"] },
  { id: "enchanted_golden_apple", name: "Enchanted Golden Apple", aliases: ["エンチャントされた金のリンゴ", "金リンゴ", "ギャップル"] },
  { id: "golden_apple", name: "Golden Apple", aliases: ["金のリンゴ"] },
  { id: "nether_star", name: "Nether Star", aliases: ["ネザースター"] },
  { id: "beacon", name: "Beacon", aliases: ["ビーコン"] },
  { id: "dragon_egg", name: "Dragon Egg", aliases: ["ドラゴンの卵", "ドラゴネッグ"] },
  { id: "dragon_head", name: "Dragon Head", aliases: ["ドラゴンの頭"] },
  { id: "spawner", name: "Spawner", aliases: ["スポナー"] },
  { id: "experience_bottle", name: "Bottle o' Enchanting", aliases: ["エンチャントの瓶", "経験値ボトル"] },
  { id: "emerald", name: "Emerald", aliases: ["エメラルド"] },
  { id: "emerald_block", name: "Emerald Block", aliases: ["エメラルドブロック"] },
  { id: "iron_ingot", name: "Iron Ingot", aliases: ["鉄インゴット", "鉄"] },
  { id: "iron_block", name: "Iron Block", aliases: ["鉄ブロック"] },
  { id: "gold_ingot", name: "Gold Ingot", aliases: ["金インゴット", "金"] },
  { id: "gold_block", name: "Gold Block", aliases: ["金ブロック"] },
  { id: "netherite_pickaxe", name: "Netherite Pickaxe", aliases: ["ネザライトのツルハシ"] },
  { id: "netherite_sword", name: "Netherite Sword", aliases: ["ネザライトの剣"] },
  { id: "diamond_pickaxe", name: "Diamond Pickaxe", aliases: ["ダイヤモンドのツルハシ", "ダイヤのツルハシ"] },
  { id: "trident", name: "Trident", aliases: ["トライデント"] },
  { id: "mace", name: "Mace", aliases: ["メイス"] },
  { id: "wither_skeleton_skull", name: "Wither Skeleton Skull", aliases: ["ウィザースケルトンの頭蓋骨", "ウィザースカル"] },
  { id: "ender_pearl", name: "Ender Pearl", aliases: ["エンダーパール"] },
  { id: "ender_eye", name: "Eye of Ender", aliases: ["エンダーアイ"] },
  { id: "blaze_rod", name: "Blaze Rod", aliases: ["ブレイズロッド"] },
  { id: "ghast_tear", name: "Ghast Tear", aliases: ["ガストの涙"] },
  { id: "heart_of_the_sea", name: "Heart of the Sea", aliases: ["海洋の心"] },
  { id: "conduit", name: "Conduit", aliases: ["コンジット"] },
  { id: "obsidian", name: "Obsidian", aliases: ["黒曜石"] },
  { id: "respawn_anchor", name: "Respawn Anchor", aliases: ["リスポーンアンカー"] },
  { id: "netherite_upgrade_smithing_template", name: "Netherite Upgrade", aliases: ["ネザライト強化の鍛冶型", "鍛冶型"] },
  { id: "phantom_membrane", name: "Phantom Membrane", aliases: ["ファントムの皮膜"] },
  { id: "gunpowder", name: "Gunpowder", aliases: ["火薬"] },
  { id: "amethyst_shard", name: "Amethyst Shard", aliases: ["アメジストの欠片"] },
  { id: "echo_shard", name: "Echo Shard", aliases: ["残響の欠片"] },
  { id: "heavy_core", name: "Heavy Core", aliases: ["ヘビーコア"] },
  { id: "breeze_rod", name: "Breeze Rod", aliases: ["ブリーズロッド"] },
  { id: "slime_ball", name: "Slimeball", aliases: ["スライムボール"] },
  { id: "end_crystal", name: "End Crystal", aliases: ["エンドクリスタル"] },
  { id: "anvil", name: "Anvil", aliases: ["金床"] },
  { id: "enchanting_table", name: "Enchanting Table", aliases: ["エンチャントテーブル"] },
];

const byId = new Map(CATALOG.map((item) => [item.id, item]));

export function materialOf(id: string): string {
  return `minecraft:${id}`;
}

export function itemIdOf(material: string): string {
  return material.replace(/^minecraft:/i, "").toLowerCase();
}

export function resolveItemQuery(input: string): string | null {
  const query = input.trim();
  if (!query) return null;
  const lower = query.toLowerCase();
  const bare = lower.replace(/^minecraft:/, "");
  if (byId.has(bare)) return materialOf(bare);
  const alias = CATALOG.find(
    (item) =>
      item.name.toLowerCase() === lower ||
      item.aliases.some((name) => name === query || name.toLowerCase() === lower),
  );
  if (alias) return materialOf(alias.id);
  if (/^[a-z0-9_]+$/.test(bare)) return materialOf(bare);
  return null;
}

export function displayItem(materialOrId: string): string {
  const id = itemIdOf(materialOrId).toLowerCase();
  return byId.get(id)?.name ?? id.replaceAll("_", " ");
}

export function isMinecraftMaterial(material: string): boolean {
  return /^minecraft:[a-z0-9_]+$/.test(material);
}
