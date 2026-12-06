export type PlayerStats = {
  uuid: string;
  username: string;
  balance: number;
  playerKills: number;
  deaths: number;
  mobKills: number;
  playtimeTicks: number;
  shards: number;
  placeBlocks: number;
  brokeBlocks: number;
  shop: number;
};

export type AuctionHit = {
  id: string;
  price: number;
  sellerUuid: string;
  sellerName: string;
  expiresAt: number;
};

export type PlayerListing = {
  id: string;
  sellerUuid: string;
  sellerName: string;
  price: number;
  status: string;
  createdAt: number;
  expiresAt: number;
  soldAt: number | null;
  buyerUuid: string | null;
  buyerName: string | null;
};

export type OrderHit = {
  id: string;
  material: string;
  unitItemPrice: number;
  buyerUuid: string;
  buyerName: string;
};

export type PlayerOrder = {
  id: string;
  buyerUuid: string;
  buyerName: string;
  material: string;
  unitItemPrice: number;
  currentAmount: number;
  maxAmount: number;
  collectedAmount: number;
  currentPaid: number;
  maxPaid: number;
  createdDate: string;
  expireDate: string;
};

export type PlayerRecord = {
  uuid: string;
  username: string;
  balance: number | null;
  playerKills: number | null;
  deaths: number | null;
  mobKills: number | null;
  playtimeTicks: number | null;
  shards: number | null;
  placeBlocks: number | null;
  brokeBlocks: number | null;
  shop: number | null;
  sell: number | null;
  orderEscrow: number | null;
  updatedAt: number;
  firstSeenAt: number;
  searchCount: number;
};

export type HistoryPoint = {
  recordedAt: number;
  balance: number | null;
  playerKills: number | null;
  deaths: number | null;
  mobKills: number | null;
  playtimeTicks: number | null;
  shards: number | null;
  placeBlocks: number | null;
  brokeBlocks: number | null;
  shop: number | null;
  sell: number | null;
  orderEscrow: number | null;
};

export type PricePoint = {
  recordedAt: number;
  floorPrice: number | null;
  listingCount: number;
  topBuyPrice: number | null;
  buyOrderCount: number;
};

export type ItemSummary = {
  material: string;
  displayName: string;
  floorPrice: number | null;
  topBuyPrice: number | null;
  listingCount: number | null;
  buyCount: number | null;
  updatedAt: number;
};

export type TeamSummary = {
  name: string;
  displayName: string | null;
  leaderUuid: string;
  leaderName: string;
  memberCount: number;
  pvpEnabled: boolean;
  createdAt: number;
};

export type TeamMember = {
  uuid: string;
  username: string;
  leader: boolean;
  joinedAt: number;
};

export type ServerStatus = {
  online: boolean;
  onlinePlayers: number | null;
  maxPlayers: number | null;
  version: string | null;
  icon: string | null;
};
