import { z } from "zod";
import Decimal from "decimal.js";

const maxMoney = new Decimal("999999999999999.9999");
const numericValue = (value: unknown) => value === null || value === "" ? Number.NaN : Number(value);
const numberInput = z.preprocess(numericValue, z.number().finite());
const moneyInput = z.preprocess(numericValue, z.number().finite().min(0).max(999999999999999).refine(
  (value) => new Decimal(value).decimalPlaces() <= 4,
  "Use no more than four decimal places",
));
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value;
}, "Enter a valid calendar date");

export const tradingDaySchema = z.object({
  tradingDate: isoDateSchema,
  openingBalance: moneyInput,
  totalProfit: moneyInput,
  totalLoss: moneyInput,
  numberOfTrades: numberInput.pipe(z.number().int().min(0).max(100000)),
  notes: z.string().max(5000).default(""),
}).superRefine((record, context) => {
  const finalBalance = new Decimal(record.openingBalance).plus(record.totalProfit).minus(record.totalLoss);
  if (finalBalance.abs().greaterThan(maxMoney)) {
    context.addIssue({ code: "custom", path: ["totalProfit"], message: "Calculated final balance exceeds the supported range" });
  }
});

export type TradingDayInput = z.infer<typeof tradingDaySchema>;

export const settingsSchema = z.object({
  startingBalance: moneyInput,
  dailyTarget: moneyInput,
  currency: z.string().regex(/^[A-Z]{3}$/),
  timezone: z.string().min(1).max(80).refine((value) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid IANA timezone"),
  dateFormat: z.enum(["MMM d, yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"]),
});

export const balanceAdjustmentSchema = z.object({
  adjustmentDate: isoDateSchema,
  amount: z.preprocess(numericValue, z.number().finite().min(-999999999999999).max(999999999999999).refine((value) => value !== 0, "Adjustment cannot be zero").refine(
    (value) => new Decimal(value).decimalPlaces() <= 4,
    "Use no more than four decimal places",
  )),
  description: z.string().max(200).default(""),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});