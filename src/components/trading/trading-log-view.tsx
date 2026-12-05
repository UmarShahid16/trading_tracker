"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Decimal from "decimal.js";
import { toast } from "sonner";
import { ArrowDown, ArrowLeft, ArrowRight, Check, ChevronDown, Download, Eye, FilePlus2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { tradingDaySchema, type TradingDayInput } from "@/lib/validations";

type TradingRecord = {
  id: string;
  tradingDate: string;
  openingBalance: string;
  totalProfit: string;
  totalLoss: string;
  netPL: string;
  finalBalance: string;
  dailyTarget: string;
  targetStatus: "ACHIEVED" | "BELOW_TARGET" | "BREAK_EVEN" | "LOSS";
  numberOfTrades: number;
  notes: string;
};

type RecordPage = { items: TradingRecord[]; total: number; page: number; pageSize: number };
const statuses = ["ACHIEVED", "BELOW_TARGET", "BREAK_EVEN", "LOSS"] as const;
const statusNames: Record<string, string> = { ACHIEVED: "Target achieved", BELOW_TARGET: "Below target", BREAK_EVEN: "Break even", LOSS: "Loss" };

function dateValue(value: string) {
  return value.slice(0, 10);
}

function formatDate(value: string, format = "MMM d, yyyy") {
  const date = new Date(`${dateValue(value)}T00:00:00`);
  if (format === "yyyy-MM-dd") return dateValue(value);
  return new Intl.DateTimeFormat("en-US", format === "dd/MM/yyyy" ? { day: "2-digit", month: "2-digit", year: "numeric" } : format === "MM/dd/yyyy" ? { month: "2-digit", day: "2-digit", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function money(value: string | number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
}

function IconButton({ label, onClick, children, danger = false }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return <button type="button" title={label} aria-label={label} onClick={(event) => { event.stopPropagation(); onClick(); }} className={`focus-ring grid size-8 place-items-center rounded text-[#93a1a5] transition-colors hover:bg-[#263338] hover:text-white ${danger ? "hover:!text-[var(--red)]" : ""}`}>{children}</button>;
}

function DialogFrame({ title, children, onClose, wide = false }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-3 backdrop-blur-[2px]" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label={title} className={`surface my-auto max-h-[92vh] w-full overflow-y-auto rounded-lg shadow-2xl ${wide ? "max-w-2xl" : "max-w-lg"}`}>
      <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4"><h2 className="text-sm font-semibold text-[#e2e9e7]">{title}</h2><button onClick={onClose} aria-label="Close dialog" className="focus-ring grid size-8 place-items-center rounded text-[#92a0a4] hover:bg-[#1c292e] hover:text-white"><X size={17} /></button></header>
      <div className="p-5">{children}</div>
    </section>
  </div>;
}

function RecordForm({ record, todayDate, onClose, onSaved }: { record: TradingRecord | null; todayDate: string; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const form = useForm<TradingDayInput>({
    resolver: zodResolver(tradingDaySchema) as Resolver<TradingDayInput>,
    defaultValues: record ? {
      tradingDate: dateValue(record.tradingDate),
      openingBalance: Number(record.openingBalance),
      totalProfit: Number(record.totalProfit),
      totalLoss: Number(record.totalLoss),
      numberOfTrades: record.numberOfTrades,
      notes: record.notes,
    } : {
      tradingDate: todayDate,
      openingBalance: 0,
      totalProfit: 0,
      totalLoss: 0,
      numberOfTrades: 0,
      notes: "",
    },
  });
  const tradingDate = useWatch({ control: form.control, name: "tradingDate" });
  const profit = new Decimal(useWatch({ control: form.control, name: "totalProfit" }) || 0);
  const loss = new Decimal(useWatch({ control: form.control, name: "totalLoss" }) || 0);
  const opening = new Decimal(useWatch({ control: form.control, name: "openingBalance" }) || 0);
  const net = profit.minus(loss);
  const finalBalance = opening.plus(net);

  useEffect(() => {
    if (record || form.formState.dirtyFields.openingBalance) return;
    fetch(`/api/trading-days/suggest?date=${encodeURIComponent(tradingDate)}`)
      .then(async (response) => {
        const result = await response.json();
        if (response.ok) form.setValue("openingBalance", Number(result.openingBalance), { shouldValidate: true });
      })
      .catch(() => undefined);
  }, [form, form.formState.dirtyFields.openingBalance, record, tradingDate]);

  async function submit(values: TradingDayInput) {
    setSaving(true);
    try {
      const response = await fetch(record ? `/api/trading-days/${record.id}` : "/api/trading-days", {
        method: record ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Please check the form and try again.");
      toast.success(record ? "Trading record updated" : "Trading record saved");
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this record.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = "mt-1.5 h-10 w-full rounded-md border border-[var(--border)] bg-[#0c1316] px-3 text-sm text-[#e2eae8] outline-none transition focus:border-[#4e87bf]";
  const labelClass = "block text-[11px] font-medium text-[#aebabc]";
  const errorText = "mt-1 text-[10px] text-[#ff938c]";

  return <DialogFrame title={record ? "Edit daily record" : "New daily record"} onClose={onClose} wide>
    <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={labelClass}>Trading date<input type="date" className={`${fieldClass} [color-scheme:dark]`} {...form.register("tradingDate")} />{form.formState.errors.tradingDate && <p className={errorText}>Choose a valid trading date.</p>}</label>
        <label className={labelClass}>Opening balance<input type="number" min="0" step="0.01" inputMode="decimal" className={fieldClass} {...form.register("openingBalance", { valueAsNumber: true })} />{form.formState.errors.openingBalance && <p className={errorText}>Enter a balance of zero or more.</p>}</label>
        <label className={labelClass}>Total profit<input type="number" min="0" step="0.01" inputMode="decimal" className={fieldClass} {...form.register("totalProfit", { valueAsNumber: true })} />{form.formState.errors.totalProfit && <p className={errorText}>Enter a positive value or zero.</p>}</label>
        <label className={labelClass}>Total loss<input type="number" min="0" step="0.01" inputMode="decimal" className={fieldClass} {...form.register("totalLoss", { valueAsNumber: true })} />{form.formState.errors.totalLoss && <p className={errorText}>Enter a positive value or zero.</p>}</label>
        <label className={labelClass}>Number of trades<input type="number" min="0" step="1" className={fieldClass} {...form.register("numberOfTrades", { valueAsNumber: true })} />{form.formState.errors.numberOfTrades && <p className={errorText}>Enter a whole number of zero or more.</p>}</label>
        <label className={labelClass}>Notes <span className="font-normal text-[#738287]">(optional)</span><textarea rows={3} maxLength={5000} className="mt-1.5 min-h-10 w-full resize-y rounded-md border border-[var(--border)] bg-[#0c1316] px-3 py-2 text-sm text-[#e2eae8] outline-none focus:border-[#4e87bf]" placeholder="Plan, execution, or observations" {...form.register("notes")} /></label>
      </div>
      <div className="rounded-md border border-[var(--border)] bg-[#0d1518] p-4">
        <div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-medium uppercase tracking-[.12em] text-[#829196]">Calculated preview</span><span className="text-[10px] text-[#708087]">Target is saved from current settings</span></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Preview label="Net P/L" value={money(net.toString())} tone={net.isPositive() ? "positive" : net.isNegative() ? "negative" : "neutral"} /><Preview label="Final balance" value={money(finalBalance.toString())} /><Preview label="Date" value={tradingDate} /><Preview label="Daily target" value="From settings" /></div>
      </div>
      <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4"><button type="button" onClick={onClose} className="focus-ring h-9 rounded-md border border-[var(--border)] px-3.5 text-xs text-[#b6c1c3] hover:bg-[#1a2529]">Cancel</button><button disabled={saving} className="focus-ring inline-flex h-9 items-center gap-2 rounded-md bg-[#317dd1] px-4 text-xs font-medium text-white hover:bg-[#448ee0] disabled:opacity-60">{saving ? "Saving…" : <><Check size={14} />{record ? "Save changes" : "Save record"}</>}</button></div>
    </form>
  </DialogFrame>;
}

function Preview({ label, value, tone = "neutral" }: { label: string; value: string; tone?: string }) {
  return <div><p className="text-[10px] text-[#78878c]">{label}</p><p className={`mt-1 truncate text-xs font-medium tabular-nums ${tone === "positive" ? "positive" : tone === "negative" ? "negative" : "text-[#dce5e4]"}`}>{value}</p></div>;
}

function DetailsDialog({ record, onClose, currency, dateFormat }: { record: TradingRecord; onClose: () => void; currency: string; dateFormat: string }) {
  const net = new Decimal(record.netPL);
  const target = new Decimal(record.dailyTarget);
  const ratio = target.isZero() ? net.isPositive() ? 100 : 0 : Decimal.max(0, Decimal.min(100, net.dividedBy(target).times(100))).toNumber();
  return <DialogFrame title="Trading day details" onClose={onClose}>
    <div className="mb-5 flex items-center justify-between"><div><p className="text-lg font-semibold text-[#edf2f0]">{formatDate(record.tradingDate, dateFormat)}</p><p className="mt-1 text-[11px] text-[#829197]">{record.numberOfTrades} trades recorded</p></div><StatusBadge status={record.targetStatus} /></div>
    <div className="mb-5 grid grid-cols-2 gap-x-4 gap-y-4 rounded-md border border-[var(--border)] bg-[#0e1619] p-4"><DetailItem label="Opening balance" value={money(record.openingBalance, currency)} /><DetailItem label="Final balance" value={money(record.finalBalance, currency)} /><DetailItem label="Total profit" value={money(record.totalProfit, currency)} tone="positive" /><DetailItem label="Total loss" value={money(record.totalLoss, currency)} tone="negative" /><DetailItem label="Net P/L" value={money(record.netPL, currency)} tone={net.isNegative() ? "negative" : net.isPositive() ? "positive" : "neutral"} /><DetailItem label="Daily target" value={money(record.dailyTarget, currency)} /></div>
    <div className="mb-5"><div className="mb-2 flex justify-between text-[11px]"><span className="text-[#aab6b8]">Target progress</span><span className={net.isNegative() ? "negative" : "positive"}>{money(record.netPL, currency)} / {money(record.dailyTarget, currency)}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#253237]"><div className={`h-full rounded-full ${net.isNegative() ? "bg-[var(--red)]" : "bg-[var(--green)]"}`} style={{ width: `${ratio}%` }} /></div></div>
    <div className="rounded-md border border-[var(--border)] bg-[#0e1619] p-4"><p className="mb-2 text-[10px] font-medium uppercase tracking-[.1em] text-[#78878c]">Notes</p><p className="whitespace-pre-wrap text-xs leading-5 text-[#c5cece]">{record.notes || "No notes for this day."}</p></div>
  </DialogFrame>;
}

function DetailItem({ label, value, tone = "neutral" }: { label: string; value: string; tone?: string }) {
  return <div><p className="text-[10px] text-[#78878c]">{label}</p><p className={`mt-1.5 text-sm font-medium tabular-nums ${tone === "positive" ? "positive" : tone === "negative" ? "negative" : "text-[#e0e8e6]"}`}>{value}</p></div>;
}

function StatusBadge({ status }: { status: string }) {
  const classes = status === "ACHIEVED" ? "border-[#2a5b48] bg-[#14271f] text-[#70dbae]" : status === "LOSS" ? "border-[#673a39] bg-[#281b1a] text-[#ff9088]" : status === "BREAK_EVEN" ? "border-[#435056] bg-[#1a2428] text-[#b5c1c3]" : "border-[#584c2e] bg-[#242117] text-[#e4c879]";
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-1 text-[10px] font-medium ${classes}`}><span className="size-1 rounded-full bg-current" />{statusNames[status] ?? status}</span>;
}

export function TradingLogView({ initiallyOpen = false, todayDate }: { initiallyOpen?: boolean; todayDate: string }) {
  const [pageData, setPageData] = useState<RecordPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [recordToEdit, setRecordToEdit] = useState<TradingRecord | null>(null);
  const [editing, setEditing] = useState(initiallyOpen);
  const [details, setDetails] = useState<TradingRecord | null>(null);
  const [deleting, setDeleting] = useState<TradingRecord | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [dateFormat, setDateFormat] = useState("MMM d, yyyy");
  const pageSize = 10;

  useEffect(() => {
    let active = true;
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      Promise.all([fetch(`/api/trading-days?${params}`), fetch("/api/settings")])
        .then(async ([response, settingsResponse]) => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not load trading history.");
          const settings = settingsResponse.ok ? await settingsResponse.json() : null;
          if (active) {
            setPageData(result);
            if (settings) { setCurrency(settings.currency); setDateFormat(settings.dateFormat); }
          }
        })
        .catch((error: unknown) => { if (active) toast.error(error instanceof Error ? error.message : "Could not load trading history."); })
        .finally(() => { if (active) setLoading(false); });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load trading history.");
    }
    return () => { active = false; };
  }, [page, pageSize, reloadKey, search, sort, status]);

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    return `/api/trading-days/export?${params}`;
  }, [search, status]);

  async function confirmDelete() {
    if (!deleting) return;
    try {
      const response = await fetch(`/api/trading-days/${deleting.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this record.");
      toast.success("Trading record deleted");
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this record.");
    }
  }

  const items = pageData?.items ?? [];
  const total = pageData?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return <div className="enter">
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-[10px] font-medium uppercase tracking-[.16em] text-[#809095]">Journal / Records</p><h1 className="text-2xl font-semibold text-[#eef3f1]">Daily trading log</h1><p className="mt-2 text-[13px] text-[var(--muted)]">One clear closeout for each trading day.</p></div><button onClick={() => { setRecordToEdit(null); setEditing(true); }} className="focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#317dd1] px-3.5 text-xs font-medium text-white hover:bg-[#448ee0]"><Plus size={15} />Add trading day</button></div>
    <section className="surface overflow-hidden rounded-lg">
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] p-4 sm:flex-row sm:items-center"><div><h2 className="text-[13px] font-medium text-[#dce5e5]">Trading history</h2><p className="mt-1 text-[11px] text-[var(--muted)]">{total} {total === 1 ? "record" : "records"} in your journal</p></div><div className="flex flex-wrap items-center gap-2">
        <label className="flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[#0c1316] px-2.5"><Search size={14} className="text-[#78888d]" /><input aria-label="Search trading date" type="date" value={search} onChange={(event) => { setLoading(true); setPage(1); setSearch(event.target.value); }} className="w-[124px] bg-transparent text-[11px] text-[#c7d0d0] outline-none [color-scheme:dark]" /></label>
        <label className="relative"><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => { setLoading(true); setPage(1); setStatus(event.target.value); }} className="focus-ring h-9 appearance-none rounded-md border border-[var(--border)] bg-[#0c1316] pl-3 pr-8 text-[11px] text-[#c7d0d0]"><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{statusNames[item]}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-3 text-[#78888d]" /></label>
        <button onClick={() => { setLoading(true); setSort((current) => current === "desc" ? "asc" : "desc"); }} className="focus-ring inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border)] px-3 text-[11px] text-[#b9c3c4] hover:bg-[#192428]"><ArrowDown size={13} className={sort === "asc" ? "rotate-180" : ""} />Date</button>
        <a href={exportUrl} className="focus-ring inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border)] px-3 text-[11px] text-[#b9c3c4] hover:bg-[#192428]"><Download size={14} />Export CSV</a>
      </div></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[890px] border-collapse text-left"><thead><tr className="border-b border-[var(--border)] bg-[#0e1518] text-[10px] uppercase tracking-[.08em] text-[#77878c]"><th className="px-4 py-3 font-medium">Date</th><th className="px-3 py-3 font-medium">Opening balance</th><th className="px-3 py-3 font-medium">Profit</th><th className="px-3 py-3 font-medium">Loss</th><th className="px-3 py-3 font-medium">Net P/L</th><th className="px-3 py-3 font-medium">Final balance</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 text-right font-medium">Actions</th></tr></thead>
          <tbody>{loading ? Array.from({ length: 5 }, (_, index) => <tr key={index} className="border-b border-[#1d292d]"><td colSpan={8} className="px-4 py-4"><div className="h-4 animate-pulse rounded bg-[#1c292e]" /></td></tr>) : items.map((record) => <tr key={record.id} onClick={() => setDetails(record)} className="cursor-pointer border-b border-[#1d292d] transition-colors hover:bg-[#151f22]"><td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-[#dbe3e2]">{formatDate(record.tradingDate, dateFormat)}</td><td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-[#a9b5b6]">{money(record.openingBalance, currency)}</td><td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs positive">{money(record.totalProfit, currency)}</td><td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs negative">{money(record.totalLoss, currency)}</td><td className={`whitespace-nowrap px-3 py-3.5 font-mono text-xs font-medium ${new Decimal(record.netPL).isPositive() ? "positive" : new Decimal(record.netPL).isNegative() ? "negative" : "text-[#bac5c6]"}`}>{money(record.netPL, currency)}</td><td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-[#c5cecd]">{money(record.finalBalance, currency)}</td><td className="px-3 py-3.5"><StatusBadge status={record.targetStatus} /></td><td className="px-3 py-2.5"><div className="flex justify-end gap-0.5"><IconButton label="View details" onClick={() => setDetails(record)}><Eye size={15} /></IconButton><IconButton label="Edit record" onClick={() => { setRecordToEdit(record); setEditing(true); }}><Pencil size={14} /></IconButton><IconButton label="Delete record" danger onClick={() => setDeleting(record)}><Trash2 size={14} /></IconButton></div></td></tr>)}
            {!loading && !items.length && <tr><td colSpan={8} className="px-4 py-14 text-center"><span className="mx-auto mb-3 grid size-10 place-items-center rounded-full border border-[var(--border)] text-[#728287]"><FilePlus2 size={18} /></span><p className="text-sm font-medium text-[#cad3d2]">{search || status ? "No records match these filters" : "Your journal is ready"}</p><p className="mt-1 text-xs text-[#78878c]">{search || status ? "Try a different date or status." : "Add your first trading day to start tracking performance."}</p>{!search && !status && <button onClick={() => { setRecordToEdit(null); setEditing(true); }} className="mt-4 inline-flex h-8 items-center gap-2 rounded-md border border-[var(--border)] px-3 text-xs text-[#c2cecc] hover:bg-[#1a2529]"><Plus size={14} />Add first record</button>}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-3 sm:flex-row"><p className="text-[10px] text-[#77868b]">Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of {total}</p><div className="flex items-center gap-2"><button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((value) => Math.max(1, value - 1)); }} aria-label="Previous page" className="focus-ring grid size-8 place-items-center rounded border border-[var(--border)] text-[#b2bec0] disabled:opacity-40"><ArrowLeft size={14} /></button><span className="min-w-16 text-center text-[10px] text-[#849196]">Page {page} / {pageCount}</span><button disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setPage((value) => Math.min(pageCount, value + 1)); }} aria-label="Next page" className="focus-ring grid size-8 place-items-center rounded border border-[var(--border)] text-[#b2bec0] disabled:opacity-40"><ArrowRight size={14} /></button></div></div>
    </section>
    {editing && <RecordForm record={recordToEdit} todayDate={todayDate} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setReloadKey((key) => key + 1); }} />}
    {details && <DetailsDialog record={details} onClose={() => setDetails(null)} currency={currency} dateFormat={dateFormat} />}
    {deleting && <DialogFrame title="Delete trading record?" onClose={() => setDeleting(null)}><p className="text-sm leading-6 text-[#b2bfc1]">This permanently removes the record for <span className="font-medium text-white">{formatDate(deleting.tradingDate, dateFormat)}</span>. Later opening balances will be recalculated.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="focus-ring h-9 rounded-md border border-[var(--border)] px-3.5 text-xs text-[#bbc5c6]">Keep record</button><button onClick={() => void confirmDelete()} className="focus-ring h-9 rounded-md bg-[#a84440] px-3.5 text-xs font-medium text-white hover:bg-[#bb514a]">Delete record</button></div></DialogFrame>}
  </div>;
}