"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowDownRight, ArrowUpRight, CalendarDays, CircleDollarSign, Plus, RefreshCw, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type DashboardData = {
  selectedDate: string;
  currency: string;
  dailyTarget: number;
  accountBalance: number;
  today: { openingBalance: number; profit: number; loss: number; net: number; finalBalance: number; targetStatus: string };
  charts: {
    daily: Array<{ date: string; net: number }>;
    comparison: Array<{ date: string; profit: number; loss: number }>;
    balance: Array<{ date: string; balance: number }>;
    monthly: Array<{ month: string; net: number }>;
  };
};

type Range = "7d" | "30d" | "3m" | "6m" | "all";
const ranges: Array<{ key: Range; label: string }> = [
  { key: "7d", label: "7D" }, { key: "30d", label: "30D" }, { key: "3m", label: "3M" }, { key: "6m", label: "6M" }, { key: "all", label: "ALL" },
];

function money(value: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}

function shortDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function ChartEmpty() {
  return <div className="grid h-full min-h-[220px] place-items-center text-center"><div><span className="mx-auto mb-3 grid size-10 place-items-center rounded-full border border-[var(--border)] text-[#74858a]"><Activity size={18} /></span><p className="text-sm text-[#b8c5c6]">No trades in this period</p><p className="mt-1 text-xs text-[var(--muted)]">Add a daily record to see your performance here.</p></div></div>;
}

function Panel({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return <section className="surface rounded-lg p-4 sm:p-5"><div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="text-[13px] font-medium text-[#dce5e5]">{title}</h2><p className="mt-1 text-[11px] text-[var(--muted)]">{note}</p></div><span className="mt-1 size-1.5 rounded-full bg-[#58716d]" /></div>{children}</section>;
}

function ChartTooltip({ active, payload, label, currency }: { active?: boolean; payload?: Array<{ name?: string; value?: number; color?: string }>; label?: string; currency: string }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-md border border-[var(--border)] bg-[#11191d] px-3 py-2 shadow-xl"><p className="mb-1.5 text-[10px] text-[#849398]">{label}</p>{payload.map((item) => <p key={item.name} className="flex items-center justify-between gap-5 text-xs"><span style={{ color: item.color }} className="capitalize">{item.name}</span><span className="font-mono text-[#e4ecea]">{money(Number(item.value ?? 0), currency)}</span></p>)}</div>;
}

export function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [date, setDate] = useState("");
  const [range, setRange] = useState<Range>("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ range });
    if (date) query.set("date", date);
    fetch(`/api/analytics?${query}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load dashboard.");
        return result as DashboardData;
      })
      .then((result) => { if (active) { setData(result); setDate((current) => current || result.selectedDate); } })
      .catch((cause: Error) => { if (active) setError(cause.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [date, range, reloadKey]);

  function changeDate(value: string) {
    setLoading(true);
    setError("");
    setDate(value);
  }

  function changeRange(value: Range) {
    setLoading(true);
    setError("");
    setRange(value);
  }

  const currency = data?.currency ?? "USD";
  const targetMet = data?.today.targetStatus === "ACHIEVED";
  const cards = data ? [
    { label: "Account balance", value: money(data.accountBalance, currency), detail: "Latest recorded balance", tone: "neutral", icon: CircleDollarSign },
    { label: "Today's profit", value: money(data.today.profit, currency), detail: "Gross winning trades", tone: "positive", icon: TrendingUp },
    { label: "Today's loss", value: money(data.today.loss, currency), detail: "Gross losing trades", tone: "negative", icon: TrendingDown },
    { label: "Today's net P/L", value: money(data.today.net, currency), detail: data.today.targetStatus.replaceAll("_", " ").toLowerCase(), tone: data.today.net > 0 ? "positive" : data.today.net < 0 ? "negative" : "neutral", icon: data.today.net < 0 ? ArrowDownRight : ArrowUpRight },
    { label: "Daily profit target", value: money(data.dailyTarget, currency), detail: "Saved per trading day", tone: "neutral", icon: Target },
    { label: "Target status", value: data.today.targetStatus === "NO_RECORD" ? "Not logged" : targetMet ? "Achieved" : data.today.targetStatus === "BELOW_TARGET" ? "In progress" : data.today.targetStatus === "BREAK_EVEN" ? "Break even" : "Below zero", detail: targetMet ? "Target reached for this day" : "Compared against daily target", tone: targetMet ? "positive" : "neutral", icon: Target },
  ] : [];

  return <div className="enter">
    <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><p className="mb-2 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.16em] text-[#809095]"><span className="size-1.5 rounded-full bg-[var(--green)]" />Performance workspace</p><h1 className="text-2xl font-semibold tracking-[-.02em] text-[#eef3f1] sm:text-[28px]">Good trading starts with a clear view.</h1><p className="mt-2 text-[13px] text-[var(--muted)]">Your capital, performance, and discipline at a glance.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[#11191d] px-3 text-xs text-[#b7c4c6]"><CalendarDays size={14} className="text-[#839297]" /><input aria-label="Dashboard date" type="date" value={date} onChange={(event) => changeDate(event.target.value)} className="w-[118px] bg-transparent text-xs outline-none [color-scheme:dark]" /></label>
        <Link href="/trading-log?new=1" className="focus-ring inline-flex h-9 items-center gap-2 rounded-md bg-[#317dd1] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#448ee0]"><Plus size={15} />Add daily record</Link>
      </div>
    </div>
    {error && <div role="alert" className="mb-5 flex items-center justify-between rounded-md border border-[#744441] bg-[#251816] px-4 py-3 text-sm text-[#ffaaa2]">{error}<button onClick={() => { setLoading(true); setReloadKey((key) => key + 1); }} aria-label="Refresh dashboard"><RefreshCw size={15} /></button></div>}
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {loading && !data ? Array.from({ length: 6 }, (_, index) => <div key={index} className="surface h-[119px] animate-pulse rounded-lg p-4"><div className="mb-6 h-3 w-24 rounded bg-[#253238]" /><div className="mb-2 h-6 w-36 rounded bg-[#253238]" /><div className="h-2 w-28 rounded bg-[#1c292e]" /></div>) : cards.map((card, index) => {
        const Icon = card.icon;
        return <article key={card.label} className="surface enter min-h-[119px] rounded-lg p-4" style={{ animationDelay: `${index * 35}ms` }}><div className="mb-4 flex items-center justify-between"><span className="text-[11px] font-medium text-[#94a3a6]">{card.label}</span><Icon size={15} className={card.tone === "positive" ? "text-[var(--green)]" : card.tone === "negative" ? "text-[var(--red)]" : "text-[#83949a]"} /></div><div className={`text-[21px] font-semibold tabular-nums tracking-[-.02em] ${card.tone === "positive" ? "positive" : card.tone === "negative" ? "negative" : "text-[#edf2f0]"}`}>{card.value}</div><p className="mt-1.5 text-[10px] capitalize text-[#76858a]">{card.detail}</p></article>;
      })}
    </div>
    <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="text-sm font-medium text-[#dce5e5]">Performance</h2><p className="mt-1 text-[11px] text-[var(--muted)]">Trading activity through {date ? shortDate(date) : "today"}</p></div><div className="flex items-center rounded-md border border-[var(--border)] bg-[#11191d] p-0.5">{ranges.map((item) => <button key={item.key} onClick={() => changeRange(item.key)} className={`focus-ring h-7 min-w-9 rounded px-2 text-[10px] font-medium ${range === item.key ? "bg-[#27373a] text-[#d7e5df]" : "text-[#7e8d92] hover:text-white"}`}>{item.label}</button>)}</div></div>
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      <Panel title="Daily net P/L" note="Realized result by trading day"><div className="h-[230px]">{data?.charts.daily.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={data.charts.daily} margin={{ top: 4, right: 6, bottom: 0, left: -18 }}><defs><linearGradient id="netFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#63d7a2" stopOpacity={0.24} /><stop offset="100%" stopColor="#63d7a2" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#243136" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} /><Tooltip content={<ChartTooltip currency={currency} />} /><Area type="monotone" dataKey="net" stroke="#63d7a2" strokeWidth={2} fill="url(#netFill)" activeDot={{ r: 4, fill: "#63d7a2", stroke: "#0b1013", strokeWidth: 2 }} /></AreaChart></ResponsiveContainer> : <ChartEmpty />}</div></Panel>
      <Panel title="Profit vs loss" note="Gross winning and losing activity"><div className="h-[230px]">{data?.charts.comparison.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.charts.comparison} margin={{ top: 4, right: 5, bottom: 0, left: -18 }}><CartesianGrid stroke="#243136" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} /><Tooltip content={<ChartTooltip currency={currency} />} /><Bar dataKey="profit" name="Profit" fill="#63d7a2" radius={[3, 3, 0, 0]} maxBarSize={18} /><Bar dataKey="loss" name="Loss" fill="#ff7774" radius={[3, 3, 0, 0]} maxBarSize={18} /></BarChart></ResponsiveContainer> : <ChartEmpty />}</div></Panel>
      <Panel title="Account balance growth" note="Closing balance after each trading day"><div className="h-[230px]">{data?.charts.balance.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={data.charts.balance} margin={{ top: 4, right: 6, bottom: 0, left: -18 }}><CartesianGrid stroke="#243136" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} /><Tooltip content={<ChartTooltip currency={currency} />} /><Line type="monotone" dataKey="balance" name="Balance" stroke="#62a9ff" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: "#62a9ff", stroke: "#0b1013", strokeWidth: 2 }} /></LineChart></ResponsiveContainer> : <ChartEmpty />}</div></Panel>
      <Panel title="Monthly trading performance" note="Net outcome per calendar month"><div className="h-[230px]">{data?.charts.monthly.length ? <ResponsiveContainer width="100%" height="100%"><ComposedChart data={data.charts.monthly} margin={{ top: 4, right: 6, bottom: 0, left: -18 }}><CartesianGrid stroke="#243136" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="month" tickFormatter={(value) => new Date(`${value}-01T00:00:00`).toLocaleDateString("en-US", { month: "short" })} tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "#829197", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} /><Tooltip content={<ChartTooltip currency={currency} />} /><Bar dataKey="net" name="Net P/L" radius={[3, 3, 0, 0]} maxBarSize={30}>{data.charts.monthly.map((entry) => <Cell key={entry.month} fill={entry.net >= 0 ? "#63d7a2" : "#ff7774"} />)}</Bar></ComposedChart></ResponsiveContainer> : <ChartEmpty />}</div></Panel>
    </div>
  </div>;
}