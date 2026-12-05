"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, Award, CalendarRange, ChartNoAxesCombined, Flame, RefreshCw, ShieldCheck, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Period = { period: string; profit: number; loss: number; net: number; days: number };
type BestWorst = { tradingDate: string; netPL: string } | null;
type AnalyticsData = {
  currency: string;
  analytics: {
    totalDays: number;
    profitableDays: number;
    losingDays: number;
    breakEvenDays: number;
    grossProfit: number;
    grossLoss: number;
    net: number;
    averageDailyProfit: number;
    bestDay: BestWorst;
    worstDay: BestWorst;
    targetAchievementRate: number;
    currentWinningStreak: number;
    maximumWinningStreak: number;
    monthly: Period[];
    weekly: Period[];
  };
};

function money(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
}

function dateLabel(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Metric({ label, value, note, icon: Icon, tone = "neutral" }: { label: string; value: string; note: string; icon: typeof Activity; tone?: string }) {
  return <article className="surface min-h-[108px] rounded-lg p-4"><div className="mb-4 flex items-center justify-between"><span className="text-[11px] text-[#91a0a4]">{label}</span><Icon size={15} className={tone === "positive" ? "text-[var(--green)]" : tone === "negative" ? "text-[var(--red)]" : "text-[#84949a]"} /></div><p className={`truncate text-[20px] font-semibold tabular-nums ${tone === "positive" ? "positive" : tone === "negative" ? "negative" : "text-[#e7edeb]"}`}>{value}</p><p className="mt-1 text-[10px] text-[#748388]">{note}</p></article>;
}

function EmptyState() {
  return <div className="grid h-[250px] place-items-center text-center"><div><ChartNoAxesCombined size={25} className="mx-auto mb-3 text-[#708186]" /><p className="text-sm text-[#bdc8c8]">Analytics will appear after your first record</p><p className="mt-1 text-xs text-[#78878c]">Your performance data is calculated directly from the journal.</p></div></div>;
}

function SummaryTable({ title, note, rows, currency, weekly = false }: { title: string; note: string; rows: Period[]; currency: string; weekly?: boolean }) {
  return <section className="surface overflow-hidden rounded-lg"><div className="border-b border-[var(--border)] p-4"><h2 className="text-[13px] font-medium text-[#dce5e5]">{title}</h2><p className="mt-1 text-[11px] text-[var(--muted)]">{note}</p></div>
    {!rows.length ? <div className="grid h-32 place-items-center text-xs text-[#829196]">No performance periods yet</div> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead><tr className="border-b border-[#1d292d] text-[10px] uppercase tracking-[.08em] text-[#77878c]"><th className="px-4 py-3 font-medium">{weekly ? "Week of" : "Month"}</th><th className="px-3 py-3 font-medium">Trading days</th><th className="px-3 py-3 font-medium">Gross profit</th><th className="px-3 py-3 font-medium">Gross loss</th><th className="px-4 py-3 font-medium">Net P/L</th></tr></thead><tbody>{rows.map((row) => <tr key={row.period} className="border-b border-[#1d292d] last:border-0"><td className="whitespace-nowrap px-4 py-3 text-xs text-[#d2dcda]">{weekly ? dateLabel(row.period) : new Date(`${row.period}-01T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</td><td className="px-3 py-3 text-xs text-[#9ba9aa]">{row.days}</td><td className="px-3 py-3 font-mono text-xs positive">{money(row.profit, currency)}</td><td className="px-3 py-3 font-mono text-xs negative">{money(row.loss, currency)}</td><td className={`px-4 py-3 font-mono text-xs font-medium ${row.net >= 0 ? "positive" : "negative"}`}>{money(row.net, currency)}</td></tr>)}</tbody></table></div>}
  </section>;
}

function ChartTooltip({ active, payload, label, currency }: { active?: boolean; payload?: Array<{ name?: string; value?: number; color?: string }>; label?: string; currency: string }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-md border border-[var(--border)] bg-[#11191d] px-3 py-2"><p className="mb-1.5 text-[10px] text-[#849398]">{label}</p>{payload.map((item) => <p key={item.name} className="flex justify-between gap-5 text-xs"><span style={{ color: item.color }}>{item.name}</span><span className="font-mono text-white">{money(item.value ?? 0, currency)}</span></p>)}</div>;
}

export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/analytics?range=all")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load analytics.");
        return result as AnalyticsData;
      })
      .then(setData)
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="space-y-4"><div className="h-16 animate-pulse rounded-lg bg-[#172126]" /><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{Array.from({ length: 12 }, (_, index) => <div key={index} className="surface h-[108px] animate-pulse rounded-lg" />)}</div></div>;
  if (error) return <div role="alert" className="rounded-lg border border-[#744441] bg-[#251816] p-5 text-sm text-[#ffaaa2]">{error}<button onClick={() => location.reload()} className="ml-4 inline-flex items-center gap-1.5 underline"><RefreshCw size={13} />Retry</button></div>;

  const stats = data?.analytics;
  const currency = data?.currency ?? "USD";
  const hasTrades = Boolean(stats?.totalDays);
  const metrics = stats ? [
    { label: "Trading days", value: String(stats.totalDays), note: "Days with a saved record", icon: CalendarRange },
    { label: "Profitable days", value: String(stats.profitableDays), note: `${stats.totalDays ? (stats.profitableDays / stats.totalDays * 100).toFixed(1) : "0.0"}% of all recorded days`, icon: TrendingUp, tone: "positive" },
    { label: "Losing days", value: String(stats.losingDays), note: "Net P/L below zero", icon: TrendingDown, tone: "negative" },
    { label: "Break-even days", value: String(stats.breakEvenDays), note: "Net P/L exactly zero", icon: Activity },
    { label: "Gross profit", value: money(stats.grossProfit, currency), note: "Sum of total profit", icon: ArrowUpRight, tone: "positive" },
    { label: "Gross loss", value: money(stats.grossLoss, currency), note: "Sum of total loss", icon: ArrowDownRight, tone: "negative" },
    { label: "Overall net P/L", value: money(stats.net, currency), note: "Gross profit minus gross loss", icon: ChartNoAxesCombined, tone: stats.net >= 0 ? "positive" : "negative" },
    { label: "Average daily P/L", value: money(stats.averageDailyProfit, currency), note: "Net result per trading day", icon: Activity, tone: stats.averageDailyProfit >= 0 ? "positive" : "negative" },
    { label: "Best trading day", value: stats.bestDay ? money(stats.bestDay.netPL, currency) : "—", note: stats.bestDay ? dateLabel(stats.bestDay.tradingDate) : "No records yet", icon: Award, tone: "positive" },
    { label: "Worst trading day", value: stats.worstDay ? money(stats.worstDay.netPL, currency) : "—", note: stats.worstDay ? dateLabel(stats.worstDay.tradingDate) : "No records yet", icon: TrendingDown, tone: "negative" },
    { label: "Target achievement", value: `${stats.targetAchievementRate.toFixed(1)}%`, note: "Days meeting their saved target", icon: Target, tone: "positive" },
    { label: "Winning streak", value: `${stats.currentWinningStreak} / ${stats.maximumWinningStreak}`, note: "Current / maximum consecutive green days", icon: Flame, tone: "positive" },
  ] : [];

  return <div className="enter">
    <div className="mb-7"><p className="mb-2 text-[10px] font-medium uppercase tracking-[.16em] text-[#809095]">Journal / Performance</p><h1 className="text-2xl font-semibold text-[#eef3f1]">Trading analytics</h1><p className="mt-2 text-[13px] text-[var(--muted)]">Your complete performance history, calculated from saved trading days.</p></div>
    {!hasTrades ? <section className="surface rounded-lg"><EmptyState /></section> : <>
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <Metric key={metric.label} {...metric} />)}</div>
      <section className="surface mb-4 rounded-lg p-4 sm:p-5"><div className="mb-5"><h2 className="text-[13px] font-medium text-[#dce5e5]">Monthly net performance</h2><p className="mt-1 text-[11px] text-[var(--muted)]">Monthly trading outcome across your history</p></div><div className="h-[270px]">{stats?.monthly.length ? <ResponsiveContainer width="100%" height="100%"><ComposedChart data={stats.monthly} margin={{ top: 5, right: 8, bottom: 0, left: -18 }}><CartesianGrid stroke="#243136" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="period" tickFormatter={(value) => new Date(`${value}-01T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "2-digit" })} tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} /><Tooltip content={<ChartTooltip currency={currency} />} /><Bar dataKey="net" name="Net P/L" radius={[3, 3, 0, 0]} maxBarSize={34}>{stats.monthly.map((entry) => <Cell key={entry.period} fill={entry.net >= 0 ? "#63d7a2" : "#ff7774"} />)}</Bar><Line type="monotone" dataKey="profit" name="Gross profit" stroke="#62a9ff" strokeWidth={1.5} dot={false} /></ComposedChart></ResponsiveContainer> : <EmptyState />}</div></section>
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2"><SummaryTable title="Monthly summary" note="Gross profit, loss, and net by calendar month" rows={stats?.monthly ?? []} currency={currency} /><SummaryTable title="Weekly summary" note="Monday-start weeks, grouped from actual trading dates" rows={stats?.weekly ?? []} currency={currency} weekly /></div>
      <p className="mt-4 flex items-center gap-2 text-[10px] text-[#7d8b8f]"><ShieldCheck size={13} className="text-[#71cda6]" />Targets are evaluated using the target saved on each individual trading day.</p>
    </>}
  </div>;
}