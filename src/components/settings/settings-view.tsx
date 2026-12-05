"use client";

import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Clock3, Plus, Save, Settings2 } from "lucide-react";
import { balanceAdjustmentSchema, settingsSchema } from "@/lib/validations";
import type { z } from "zod";

type SettingsValues = z.infer<typeof settingsSchema>;
type Adjustment = { id: string; adjustmentDate: string; amount: string; description: string };
const timezones = ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];
const currencies = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF", "NZD", "SGD"];

function money(value: string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
}

export function SettingsView({ todayDate }: { todayDate: string }) {
  const [loading, setLoading] = useState(true);
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [savingAdjustment, setSavingAdjustment] = useState(false);
  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema) as Resolver<SettingsValues>,
    defaultValues: { startingBalance: 0, dailyTarget: 50, currency: "USD", timezone: "UTC", dateFormat: "MMM d, yyyy" },
  });
  const adjustmentForm = useForm<z.infer<typeof balanceAdjustmentSchema>>({
    resolver: zodResolver(balanceAdjustmentSchema) as Resolver<z.infer<typeof balanceAdjustmentSchema>>,
    defaultValues: { adjustmentDate: todayDate, amount: 0, description: "" },
  });

  async function loadAdjustments() {
    const response = await fetch("/api/balance-adjustments");
    if (response.ok) setAdjustments(await response.json());
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/settings").then((response) => response.json()),
      fetch("/api/balance-adjustments").then((response) => response.json()),
    ])
      .then(([settings, adjustmentRows]) => {
        if (settings?.id) { form.reset({ ...settings, startingBalance: Number(settings.startingBalance), dailyTarget: Number(settings.dailyTarget) }); setCurrency(settings.currency); }
        setAdjustments(adjustmentRows);
      })
      .catch(() => toast.error("Could not load account settings."))
      .finally(() => setLoading(false));
  }, [form]);

  async function saveSettings(values: SettingsValues) {
    const response = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
    const result = await response.json();
    if (!response.ok) {
      toast.error(typeof result.error === "string" ? result.error : "Could not save your settings.");
      return;
    }
    setCurrency(result.currency);
    form.reset({ ...result, startingBalance: Number(result.startingBalance), dailyTarget: Number(result.dailyTarget) });
    toast.success("Account settings saved");
  }

  async function addAdjustment(values: z.infer<typeof balanceAdjustmentSchema>) {
    setSavingAdjustment(true);
    try {
      const response = await fetch("/api/balance-adjustments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Could not add this adjustment.");
      toast.success("Balance adjustment recorded");
      adjustmentForm.reset({ adjustmentDate: todayDate, amount: 0, description: "" });
      await loadAdjustments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add this adjustment.");
    } finally {
      setSavingAdjustment(false);
    }
  }

  const inputClass = "mt-1.5 h-10 w-full rounded-md border border-[var(--border)] bg-[#0c1316] px-3 text-sm text-[#e2eae8] outline-none focus:border-[#4e87bf] [color-scheme:dark]";
  const labelClass = "block text-[11px] font-medium text-[#aebabc]";
  if (loading) return <div className="space-y-4"><div className="h-16 animate-pulse rounded-lg bg-[#172126]" /><div className="surface h-64 animate-pulse rounded-lg" /><div className="surface h-64 animate-pulse rounded-lg" /></div>;

  return <div className="enter">
    <div className="mb-7"><p className="mb-2 text-[10px] font-medium uppercase tracking-[.16em] text-[#809095]">Workspace / Preferences</p><h1 className="text-2xl font-semibold text-[#eef3f1]">Account settings</h1><p className="mt-2 text-[13px] text-[var(--muted)]">Set your trading target, display preferences, and balance adjustments.</p></div>
    <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,.9fr)]">
      <section className="surface rounded-lg"><div className="flex items-center gap-3 border-b border-[var(--border)] p-5"><span className="grid size-9 place-items-center rounded-md bg-[#18272b] text-[#78b8d5]"><Settings2 size={17} /></span><div><h2 className="text-[13px] font-medium text-[#e0e8e7]">Trading preferences</h2><p className="mt-1 text-[11px] text-[#829196]">Applied to new records and date displays.</p></div></div>
        <form onSubmit={form.handleSubmit(saveSettings)} className="space-y-5 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelClass}>Daily profit target<input type="number" min="0" step="0.01" inputMode="decimal" className={inputClass} {...form.register("dailyTarget", { valueAsNumber: true })} /><span className="mt-1 block text-[10px] font-normal text-[#758489]">Historical records retain their saved target.</span>{form.formState.errors.dailyTarget && <span className="mt-1 block text-[10px] text-[#ff938c]">Enter a non-negative target.</span>}</label>
            <label className={labelClass}>Account currency<select className={inputClass} {...form.register("currency")} aria-label="Account currency">{currencies.map((code) => <option key={code} value={code}>{code}</option>)}</select></label>
            <label className={labelClass}>Starting balance<input type="number" min="0" step="0.01" inputMode="decimal" className={inputClass} {...form.register("startingBalance", { valueAsNumber: true })} /><span className="mt-1 block text-[10px] font-normal text-[#758489]">Used before the first trading record.</span>{form.formState.errors.startingBalance && <span className="mt-1 block text-[10px] text-[#ff938c]">Enter a non-negative balance.</span>}</label>
            <label className={labelClass}>Timezone<select className={inputClass} {...form.register("timezone")} aria-label="Timezone">{timezones.map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}</select><span className="mt-1 block text-[10px] font-normal text-[#758489]">Used to determine today&apos;s trading date.</span></label>
            <label className={`${labelClass} sm:col-span-2`}>Preferred date format<select className={inputClass} {...form.register("dateFormat")} aria-label="Date format"><option value="MMM d, yyyy">Dec 5, 2026</option><option value="yyyy-MM-dd">2026-12-05</option><option value="dd/MM/yyyy">05/12/2026</option><option value="MM/dd/yyyy">12/05/2026</option></select></label>
          </div>
          <div className="flex justify-end border-t border-[var(--border)] pt-4"><button disabled={form.formState.isSubmitting} className="focus-ring inline-flex h-9 items-center gap-2 rounded-md bg-[#317dd1] px-4 text-xs font-medium text-white hover:bg-[#448ee0] disabled:opacity-60"><Save size={14} />{form.formState.isSubmitting ? "Saving…" : "Save preferences"}</button></div>
        </form>
      </section>
      <div className="space-y-4">
        <section className="surface rounded-lg"><div className="flex items-center gap-3 border-b border-[var(--border)] p-5"><span className="grid size-9 place-items-center rounded-md bg-[#182721] text-[var(--green)]"><CircleDollarSign size={17} /></span><div><h2 className="text-[13px] font-medium text-[#e0e8e7]">Balance adjustments</h2><p className="mt-1 text-[11px] text-[#829196]">Deposits and withdrawals, separate from trading P/L.</p></div></div>
          <form onSubmit={adjustmentForm.handleSubmit(addAdjustment)} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
            <label className={labelClass}>Date<input type="date" className={inputClass} {...adjustmentForm.register("adjustmentDate")} /></label>
            <label className={labelClass}>Amount<input type="number" step="0.01" inputMode="decimal" placeholder="100 or -100" className={inputClass} {...adjustmentForm.register("amount", { valueAsNumber: true })} /><span className="mt-1 block text-[10px] font-normal text-[#758489]">Positive for deposit; negative for withdrawal.</span>{adjustmentForm.formState.errors.amount && <span className="mt-1 block text-[10px] text-[#ff938c]">Enter a non-zero amount.</span>}</label>
            <label className={`${labelClass} sm:col-span-2`}>Description <span className="font-normal text-[#758489]">(optional)</span><input type="text" maxLength={200} placeholder="Cash transfer" className={inputClass} {...adjustmentForm.register("description")} /></label>
            <button disabled={savingAdjustment} className="focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#345149] bg-[#13241f] text-xs font-medium text-[#81d9b2] hover:bg-[#1a322a] disabled:opacity-60 sm:col-span-2"><Plus size={14} />{savingAdjustment ? "Recording…" : "Record adjustment"}</button>
          </form>
          <div className="border-t border-[var(--border)]">
            {!adjustments.length ? <p className="px-5 py-5 text-xs text-[#829196]">No balance adjustments yet.</p> : adjustments.slice(0, 6).map((adjustment) => {
              const isDeposit = Number(adjustment.amount) > 0;
              return <div key={adjustment.id} className="flex items-center gap-3 border-b border-[#1d292d] px-5 py-3 last:border-0"><span className={`grid size-8 place-items-center rounded-full ${isDeposit ? "bg-[#152820] text-[var(--green)]" : "bg-[#2a1c1b] text-[var(--red)]"}`}>{isDeposit ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs text-[#d0d9d8]">{adjustment.description || (isDeposit ? "Deposit" : "Withdrawal")}</span><span className="mt-1 block text-[10px] text-[#7d8c91]">{adjustment.adjustmentDate.slice(0, 10)}</span></span><span className={`font-mono text-xs ${isDeposit ? "positive" : "negative"}`}>{isDeposit ? "+" : ""}{money(adjustment.amount, currency)}</span></div>;
            })}
          </div>
        </section>
        <div className="flex gap-3 rounded-lg border border-[#29363a] bg-[#11191d] p-4"><Clock3 size={15} className="mt-0.5 shrink-0 text-[#86a7bc]" /><p className="text-[11px] leading-5 text-[#95a3a6]">When balance adjustments are added, subsequent opening balances are recalculated. Trading profit and loss are not modified.</p></div>
      </div>
    </div>
  </div>;
}