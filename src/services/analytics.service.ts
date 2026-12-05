import Decimal from "decimal.js";
import { getDateInTimezone } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { suggestOpeningBalance } from "@/lib/calculations";

export type ChartRange = "7d" | "30d" | "3m" | "6m" | "all";

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function startForRange(date: string, range: ChartRange) {
  if (range === "all") return new Date(0);
  const start = new Date(`${date}T00:00:00.000Z`);
  if (range === "7d") start.setUTCDate(start.getUTCDate() - 6);
  if (range === "30d") start.setUTCDate(start.getUTCDate() - 29);
  if (range === "3m") start.setUTCMonth(start.getUTCMonth() - 3);
  if (range === "6m") start.setUTCMonth(start.getUTCMonth() - 6);
  return start;
}

function getWeekKey(date: Date) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return dateKey(day);
}

export async function getDashboardAnalytics(userId: string, selectedDate?: string, range: ChartRange = "30d") {
  const [settings, allDays, adjustments] = await Promise.all([
    prisma.accountSettings.findUniqueOrThrow({ where: { userId } }),
    prisma.tradingDay.findMany({ where: { userId }, orderBy: { tradingDate: "asc" } }),
    prisma.balanceAdjustment.findMany({ where: { userId }, orderBy: { adjustmentDate: "asc" } }),
  ]);
  const date = selectedDate ?? getDateInTimezone(settings.timezone);
  const targetDay = allDays.find((day) => dateKey(day.tradingDate) === date);
  const previousDay = allDays.filter((day) => day.tradingDate < new Date(`${date}T00:00:00.000Z`)).at(-1);
  const adjustmentInputs = adjustments.map((adjustment) => ({
    adjustmentDate: dateKey(adjustment.adjustmentDate),
    amount: adjustment.amount.toString(),
  }));
  const suggestedOpeningBalance = previousDay
    ? suggestOpeningBalance(previousDay.finalBalance.toString(), dateKey(previousDay.tradingDate), date, adjustmentInputs)
    : new Decimal(settings.startingBalance.toString()).plus(
        adjustments.filter((adjustment) => dateKey(adjustment.adjustmentDate) < date)
          .reduce((sum, adjustment) => sum.plus(adjustment.amount.toString()), new Decimal(0)),
      );
  const rangeStart = startForRange(date, range);
  const chartDays = allDays.filter((day) => day.tradingDate >= rangeStart && day.tradingDate <= new Date(`${date}T23:59:59.999Z`));
  const latestDay = allDays.at(-1);
  const todayDate = getDateInTimezone(settings.timezone);
  const outstandingAdjustments = adjustments.filter((adjustment) => {
    const adjustmentDate = dateKey(adjustment.adjustmentDate);
    return adjustmentDate <= todayDate && (!latestDay || adjustmentDate >= dateKey(latestDay.tradingDate));
  }).reduce((sum, adjustment) => sum.plus(adjustment.amount.toString()), new Decimal(0));
  const todayProfit = targetDay?.totalProfit.toNumber() ?? 0;
  const todayLoss = targetDay?.totalLoss.toNumber() ?? 0;
  const todayNet = targetDay?.netPL.toNumber() ?? 0;

  const monthly = new Map<string, { profit: Decimal; loss: Decimal; net: Decimal; days: number }>();
  const weekly = new Map<string, { profit: Decimal; loss: Decimal; net: Decimal; days: number }>();
  const chartMonthly = new Map<string, Decimal>();
  for (const day of chartDays) {
    const monthKey = dateKey(day.tradingDate).slice(0, 7);
    chartMonthly.set(monthKey, (chartMonthly.get(monthKey) ?? new Decimal(0)).plus(day.netPL.toString()));
  }
  for (const day of allDays) {
    const profit = new Decimal(day.totalProfit.toString());
    const loss = new Decimal(day.totalLoss.toString());
    const net = new Decimal(day.netPL.toString());
    const monthKey = dateKey(day.tradingDate).slice(0, 7);
    const weekKey = getWeekKey(day.tradingDate);
    for (const [map, key] of [[monthly, monthKey], [weekly, weekKey]] as const) {
      const current = map.get(key) ?? { profit: new Decimal(0), loss: new Decimal(0), net: new Decimal(0), days: 0 };
      current.profit = current.profit.plus(profit);
      current.loss = current.loss.plus(loss);
      current.net = current.net.plus(net);
      current.days += 1;
      map.set(key, current);
    }
  }

  const winningDays = allDays.filter((day) => day.netPL.greaterThan(0));
  const losingDays = allDays.filter((day) => day.netPL.lessThan(0));
  const breakEvenDays = allDays.filter((day) => day.netPL.isZero());
  const grossProfit = allDays.reduce((sum, day) => sum.plus(day.totalProfit.toString()), new Decimal(0));
  const grossLoss = allDays.reduce((sum, day) => sum.plus(day.totalLoss.toString()), new Decimal(0));
  const netTotal = allDays.reduce((sum, day) => sum.plus(day.netPL.toString()), new Decimal(0));
  let currentStreak = 0;
  let maximumStreak = 0;
  for (const day of allDays) {
    if (day.netPL.greaterThan(0)) {
      currentStreak += 1;
      maximumStreak = Math.max(maximumStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  return {
    selectedDate: date,
    range,
    currency: settings.currency,
    dailyTarget: settings.dailyTarget.toNumber(),
    accountBalance: (latestDay ? new Decimal(latestDay.finalBalance.toString()) : new Decimal(settings.startingBalance.toString()))
      .plus(outstandingAdjustments).toNumber(),
    today: {
      openingBalance: targetDay?.openingBalance.toNumber() ?? suggestedOpeningBalance.toNumber(),
      profit: todayProfit,
      loss: todayLoss,
      net: todayNet,
      finalBalance: targetDay?.finalBalance.toNumber() ?? suggestedOpeningBalance.toNumber(),
      targetStatus: targetDay?.targetStatus ?? "NO_RECORD",
    },
    charts: {
      daily: chartDays.map((day) => ({ date: dateKey(day.tradingDate), net: day.netPL.toNumber() })),
      comparison: chartDays.map((day) => ({ date: dateKey(day.tradingDate), profit: day.totalProfit.toNumber(), loss: day.totalLoss.toNumber() })),
      balance: chartDays.map((day, index) => {
        const dayDate = dateKey(day.tradingDate);
        const nextDay = chartDays[index + 1];
        const nextDate = nextDay ? dateKey(nextDay.tradingDate) : date;
        const cashAdjustments = adjustments
          .filter((adjustment) => {
            const adjustmentDate = dateKey(adjustment.adjustmentDate);
            return adjustmentDate >= dayDate && (nextDay ? adjustmentDate < nextDate : adjustmentDate <= nextDate);
          })
          .reduce((sum, adjustment) => sum.plus(adjustment.amount.toString()), new Decimal(0));
        return {
          date: dayDate,
          balance: new Decimal(day.finalBalance.toString()).plus(cashAdjustments).toNumber(),
        };
      }),
      monthly: [...chartMonthly.entries()].map(([month, net]) => ({ month, net: net.toNumber() })),
    },
    analytics: {
      totalDays: allDays.length,
      profitableDays: winningDays.length,
      losingDays: losingDays.length,
      breakEvenDays: breakEvenDays.length,
      grossProfit: grossProfit.toNumber(),
      grossLoss: grossLoss.toNumber(),
      net: netTotal.toNumber(),
      averageDailyProfit: allDays.length ? netTotal.dividedBy(allDays.length).toNumber() : 0,
      bestDay: allDays.reduce<typeof allDays[number] | null>((best, day) => !best || day.netPL.greaterThan(best.netPL) ? day : best, null),
      worstDay: allDays.reduce<typeof allDays[number] | null>((worst, day) => !worst || day.netPL.lessThan(worst.netPL) ? day : worst, null),
      targetAchievementRate: allDays.length ? allDays.filter((day) => day.targetStatus === "ACHIEVED").length / allDays.length * 100 : 0,
      currentWinningStreak: currentStreak,
      maximumWinningStreak: maximumStreak,
      monthly: [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([period, values]) => ({
        period,
        profit: values.profit.toNumber(),
        loss: values.loss.toNumber(),
        net: values.net.toNumber(),
        days: values.days,
      })),
      weekly: [...weekly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([period, values]) => ({
        period,
        profit: values.profit.toNumber(),
        loss: values.loss.toNumber(),
        net: values.net.toNumber(),
        days: values.days,
      })),
    },
  };
}