import Decimal from "decimal.js";

export type TargetStatus = "ACHIEVED" | "BELOW_TARGET" | "BREAK_EVEN" | "LOSS";

export type TradingDayInput = {
  tradingDate: string;
  openingBalance: Decimal.Value;
  totalProfit: Decimal.Value;
  totalLoss: Decimal.Value;
  dailyTarget: Decimal.Value;
};

export type TradingDayResult = {
  netPL: Decimal;
  finalBalance: Decimal;
  targetStatus: TargetStatus;
};

export type RecalculationDay = TradingDayInput & {
  id: string;
  openingAdjustment?: Decimal.Value;
};

export type BalanceAdjustmentInput = {
  adjustmentDate: string;
  amount: Decimal.Value;
};

export function getTargetStatus(netPL: Decimal.Value, dailyTarget: Decimal.Value): TargetStatus {
  const net = new Decimal(netPL);
  if (net.isNegative()) return "LOSS";
  if (net.isZero()) return "BREAK_EVEN";
  if (net.greaterThanOrEqualTo(dailyTarget)) return "ACHIEVED";
  return "BELOW_TARGET";
}

export function calculateTradingDay(input: TradingDayInput): TradingDayResult {
  const netPL = new Decimal(input.totalProfit).minus(input.totalLoss);
  return {
    netPL,
    finalBalance: new Decimal(input.openingBalance).plus(netPL),
    targetStatus: getTargetStatus(netPL, input.dailyTarget),
  };
}

export function suggestOpeningBalance(
  previousFinalBalance: Decimal.Value,
  previousTradingDate: string,
  tradingDate: string,
  adjustments: BalanceAdjustmentInput[],
): Decimal {
  const adjustmentTotal = adjustments.reduce((total, adjustment) => {
    if (adjustment.adjustmentDate >= previousTradingDate && adjustment.adjustmentDate < tradingDate) {
      return total.plus(adjustment.amount);
    }
    return total;
  }, new Decimal(0));
  return new Decimal(previousFinalBalance).plus(adjustmentTotal);
}

export function recalculateSequentialBalances(
  days: RecalculationDay[],
  adjustments: BalanceAdjustmentInput[],
): Array<RecalculationDay & TradingDayResult & { openingBalance: Decimal }> {
  const sortedDays = [...days].sort((a, b) => a.tradingDate.localeCompare(b.tradingDate));
  const recalculated: Array<RecalculationDay & TradingDayResult & { openingBalance: Decimal }> = [];

  for (const day of sortedDays) {
    const previousDay = recalculated.at(-1);
    const openingBalance = previousDay
      ? suggestOpeningBalance(
        previousDay.finalBalance,
        previousDay.tradingDate,
        day.tradingDate,
        adjustments,
      ).plus(day.openingAdjustment ?? 0)
      : new Decimal(day.openingBalance);
    const result = calculateTradingDay({ ...day, openingBalance });
    recalculated.push({ ...day, openingBalance, ...result });
  }

  return recalculated;
}