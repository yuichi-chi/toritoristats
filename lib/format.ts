const clock: Intl.DateTimeFormatOptions = { timeZone: "Asia/Tokyo" };

export function isValidUsername(name: string): boolean {
  return /^[A-Za-z0-9_.]{2,32}$/.test(name) && name !== "." && !name.includes("..");
}

export function formatMoney(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) return `${sign}${(abs / 1_000_000_000_000).toFixed(2)}T`;
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
  if (abs >= 100) return `${sign}${Math.round(abs).toLocaleString("en-US")}`;
  return `${sign}${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function formatMoneyPrecise(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) return `${sign}${(abs / 1_000_000_000_000).toFixed(3)}T`;
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(3)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(2)}K`;
  return formatMoney(value);
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

export function formatSignedMoney(value: number): string {
  const text = formatMoney(value);
  return value > 0 ? `+${text}` : text;
}

export function formatPlaytimeTotal(ticks: number): string {
  const days = ticks / 20 / 60 / 60 / 24;
  if (days >= 365) return `${(days / 365.25).toFixed(1)} years`;
  if (days >= 1) return `${days.toFixed(1)} days`;
  return formatPlaytime(ticks);
}

export function formatPlaytime(ticks: number): string {
  const totalMinutes = Math.floor(ticks / 20 / 60);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatPlaytimeHours(ticks: number): number {
  return Math.round((ticks / 20 / 3600) * 10) / 10;
}

export function formatKd(kills: number, deaths: number): string {
  if (deaths <= 0) return kills > 0 ? "∞" : "0.00";
  return (kills / deaths).toFixed(2);
}

export function formatDate(ms: number): string {
  return new Intl.DateTimeFormat("en-US", {
    ...clock,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(ms));
}

export function formatAgo(ms: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function formatOrderDate(raw: string): string {
  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  const [, day, month, year, hour, minute] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${hour.padStart(2, "0")}:${minute}`;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  SOLD: "Sold",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export function formatStatus(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
