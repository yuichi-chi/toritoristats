"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney, formatNumber } from "@/lib/format";
import type { HistoryPoint, PricePoint } from "@/lib/types";

const series = [
  { key: "balance", label: "Money", kind: "money" },
  { key: "shards", label: "Shards", kind: "number" },
  { key: "playerKills", label: "Kills", kind: "number" },
  { key: "deaths", label: "Deaths", kind: "number" },
  { key: "playtimeTicks", label: "Playtime (hours)", kind: "hours" },
  { key: "placeBlocks", label: "Blocks Placed", kind: "number" },
  { key: "brokeBlocks", label: "Blocks Broken", kind: "number" },
  { key: "mobKills", label: "Mob Kills", kind: "number" },
  { key: "shop", label: "Shop", kind: "money" },
  { key: "sell", label: "Sell", kind: "money" },
] as const;

type SeriesKey = (typeof series)[number]["key"];

export type TimedHistoryPoint = HistoryPoint & { time: string };
export type TimedPricePoint = PricePoint & { time: string };

function formatKind(kind: string, value: number) {
  if (kind === "money") return formatMoney(value);
  if (kind === "hours") return `${value}h`;
  return formatNumber(value);
}

const tooltipStyle = { background: "#120f16", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16 };

export function HistoryChart({ points }: { points: TimedHistoryPoint[] }) {
  const [key, setKey] = useState<SeriesKey>("balance");
  const selected = series.find((item) => item.key === key) ?? series[0];
  const data = points.map((point) => {
    const raw = point[key];
    const value = raw == null ? null : key === "playtimeTicks" ? Math.round((raw / 20 / 3600) * 10) / 10 : raw;
    return { time: point.time, value };
  });
  const usable = data.filter((point) => point.value != null);

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">History</h2>
        <select
          value={key}
          onChange={(event) => setKey(event.target.value as SeriesKey)}
          className="rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-sm"
          aria-label="Chart stat"
        >
          {series.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      {usable.length < 2 ? (
        <p className="py-10 text-center text-sm text-stone-400">
          History builds over time. Open this player again later to see a line.
        </p>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <XAxis dataKey="time" stroke="#a8a29e" fontSize={12} minTickGap={24} />
              <YAxis
                stroke="#a8a29e"
                fontSize={12}
                width={72}
                tickFormatter={(value: number) => formatKind(selected.kind, value)}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [formatKind(selected.kind, Number(value)), selected.label]}
              />
              <Line type="monotone" dataKey="value" name={selected.label} stroke="#fb7185" strokeWidth={2} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function PriceChart({ points }: { points: TimedPricePoint[] }) {
  const data = points.map((point) => ({
    time: point.time,
    floor: point.floorPrice,
    buy: point.topBuyPrice,
  }));
  const usable = data.filter((point) => point.floor != null || point.buy != null);

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
      <h2 className="mb-4 text-lg font-semibold">Price history</h2>
      {usable.length < 2 ? (
        <p className="py-10 text-center text-sm text-stone-400">
          Price history builds as this item is checked. Two readings are enough for a line.
        </p>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <XAxis dataKey="time" stroke="#a8a29e" fontSize={12} minTickGap={24} />
              <YAxis stroke="#a8a29e" fontSize={12} width={72} tickFormatter={(value: number) => formatMoney(value)} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value, name) => [value == null ? "none" : formatMoney(Number(value)), String(name)]}
              />
              <Legend />
              <Line type="monotone" dataKey="floor" name="Lowest ask" stroke="#fb7185" strokeWidth={2} dot={false} connectNulls />
              <Line type="monotone" dataKey="buy" name="Highest bid" stroke="#fdba74" strokeWidth={2} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
