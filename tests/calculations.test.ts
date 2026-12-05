import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateTradingDay,
  getTargetStatus,
  recalculateSequentialBalances,
  suggestOpeningBalance,
} from "../src/lib/calculations";
import { tradingDaySchema } from "../src/lib/validations";
import { getDateInTimezone } from "../src/lib/dates";

test("calculates net and final balance with exact decimal arithmetic", () => {
  const result = calculateTradingDay({
    tradingDate: "2026-12-01",
    openingBalance: "500.00",
    totalProfit: "80.00",
    totalLoss: "30.00",
    dailyTarget: "50.00",
  });
  assert.equal(result.netPL.toFixed(2), "50.00");
  assert.equal(result.finalBalance.toFixed(2), "550.00");
  assert.equal(result.targetStatus, "ACHIEVED");
});

test("classifies zero and negative days without awarding the target", () => {
  assert.equal(getTargetStatus("0", "50"), "BREAK_EVEN");
  assert.equal(getTargetStatus("-0.01", "50"), "LOSS");
  assert.equal(getTargetStatus("49.99", "50"), "BELOW_TARGET");
});

test("includes dated cash adjustments in the next suggested opening balance", () => {
  const balance = suggestOpeningBalance("550", "2026-12-01", "2026-12-03", [
    { adjustmentDate: "2026-12-01", amount: "100" },
    { adjustmentDate: "2026-12-02", amount: "25" },
    { adjustmentDate: "2026-12-04", amount: "50" },
  ]);
  assert.equal(balance.toFixed(2), "675.00");
});

test("recalculates later records after an older day changes", () => {
  const days = recalculateSequentialBalances([
    { id: "first", tradingDate: "2026-12-01", openingBalance: "500", totalProfit: "100", totalLoss: "20", dailyTarget: "50" },
    { id: "second", tradingDate: "2026-12-03", openingBalance: "580", totalProfit: "40", totalLoss: "10", dailyTarget: "50" },
  ], []);
  assert.equal(days[0].finalBalance.toFixed(2), "580.00");
  assert.equal(days[1].openingBalance.toFixed(2), "580.00");
  assert.equal(days[1].finalBalance.toFixed(2), "610.00");
});

test("preserves a manually adjusted opening balance during later recalculation", () => {
  const days = recalculateSequentialBalances([
    { id: "first", tradingDate: "2026-12-01", openingBalance: "500", totalProfit: "100", totalLoss: "20", dailyTarget: "50" },
    { id: "second", tradingDate: "2026-12-03", openingBalance: "700", openingAdjustment: "120", totalProfit: "40", totalLoss: "10", dailyTarget: "50" },
  ], []);
  assert.equal(days[1].openingBalance.toFixed(2), "700.00");
  assert.equal(days[1].finalBalance.toFixed(2), "730.00");
});

test("rejects negative entry values and impossible calendar dates", () => {
  const valid = { tradingDate: "2026-12-01", openingBalance: 500, totalProfit: 10, totalLoss: 5, numberOfTrades: 1, notes: "" };
  assert.equal(tradingDaySchema.safeParse({ ...valid, tradingDate: "2026-02-30" }).success, false);
  assert.equal(tradingDaySchema.safeParse({ ...valid, totalLoss: -1 }).success, false);
  assert.equal(tradingDaySchema.safeParse({ ...valid, totalProfit: null }).success, false);
});

test("uses the account timezone to determine the trading date", () => {
  const instant = new Date("2026-12-05T02:00:00.000Z");
  assert.equal(getDateInTimezone("UTC", instant), "2026-12-05");
  assert.equal(getDateInTimezone("America/Los_Angeles", instant), "2026-12-04");
});