import { Prisma, PrismaClient,TargetStatus as PrismaTargetStatus } from "@prisma/client";
import Decimal from "decimal.js";
import { calculateTradingDay, recalculateSequentialBalances, suggestOpeningBalance } from "@/lib/calculations";
import { prisma } from "@/lib/prisma";
import type { TradingDayInput } from "@/lib/validations";

export function toDateOnly(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

async function recalculateUserBalances(tx: Prisma.TransactionClient, userId: string) {
  const [days, adjustments] = await Promise.all([
    tx.tradingDay.findMany({ where: { userId }, orderBy: { tradingDate: "asc" } }),
    tx.balanceAdjustment.findMany({ where: { userId }, orderBy: { adjustmentDate: "asc" } }),
  ]);
  const updates = recalculateSequentialBalances(
    days.map((day) => ({
      id: day.id,
      tradingDate: dateKey(day.tradingDate),
      openingBalance: day.openingBalance.toString(),
      openingAdjustment: day.openingAdjustment.toString(),
      totalProfit: day.totalProfit.toString(),
      totalLoss: day.totalLoss.toString(),
      dailyTarget: day.dailyTarget.toString(),
    })),
    adjustments.map((adjustment: Prisma.BalanceAdjustmentGetPayload<{}>) => ({
      adjustmentDate: dateKey(adjustment.adjustmentDate),
      amount: adjustment.amount.toString(),
    })),
  );

  for (const day of updates) {
    await tx.tradingDay.update({
      where: { id: day.id },
      data: {
        openingBalance: new Prisma.Decimal(day.openingBalance.toString()),
        netPL: new Prisma.Decimal(day.netPL.toString()),
        finalBalance: new Prisma.Decimal(day.finalBalance.toString()),
        targetStatus: day.targetStatus as PrismaTargetStatus,
      },
    });
  }
}

export async function listTradingDays(userId: string, input: {
  search?: string;
  status?: string;
  sort?: "asc" | "desc";
  page: number;
  pageSize: number;
}) {
  const where: Prisma.TradingDayWhereInput = { userId };
  if (input.search && /^\d{4}-\d{2}-\d{2}$/.test(input.search)) {
    where.tradingDate = toDateOnly(input.search);
  }
  if (input.status && ["ACHIEVED", "BELOW_TARGET", "BREAK_EVEN", "LOSS"].includes(input.status)) {
    where.targetStatus = input.status as PrismaTargetStatus;
  }
  const [items, total] = await Promise.all([
    prisma.tradingDay.findMany({
      where,
      orderBy: { tradingDate: input.sort === "asc" ? "asc" : "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.tradingDay.count({ where }),
  ]);
  return { items, total, page: input.page, pageSize: input.pageSize };
}

export async function getTradingDay(userId: string, id: string) {
  return prisma.tradingDay.findFirst({ where: { id, userId } });
}

export async function createTradingDay(userId: string, input: TradingDayInput) {
  const date = toDateOnly(input.tradingDate);
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const [settings, prior, adjustments] = await Promise.all([
      tx.accountSettings.findUniqueOrThrow({ where: { userId } }),
      tx.tradingDay.findFirst({ where: { userId, tradingDate: { lt: date } }, orderBy: { tradingDate: "desc" } }),
      tx.balanceAdjustment.findMany({ where: { userId, adjustmentDate: { lt: date } } }),
    ]);
    const firstRecordAdjustments = adjustments.map((adjustment) => ({
      adjustmentDate: dateKey(adjustment.adjustmentDate),
      amount: adjustment.amount.toString(),
    }));
    const suggestedOpening = prior
      ? suggestOpeningBalance(
          prior.finalBalance.toString(),
          dateKey(prior.tradingDate),
          input.tradingDate,
          firstRecordAdjustments,
        )
      : new Decimal(settings.startingBalance.toString()).plus(
          adjustments.reduce((sum, adjustment) => sum.plus(adjustment.amount.toString()), new Decimal(0)),
        );
    const openingBalance = new Decimal(input.openingBalance ?? suggestedOpening.toString());
    const openingAdjustment = openingBalance.minus(suggestedOpening);
    const dailyTarget = settings.dailyTarget;
    const result = calculateTradingDay({ ...input, openingBalance: openingBalance.toString(), dailyTarget: dailyTarget.toString() });
    const created = await tx.tradingDay.create({
      data: {
        userId,
        tradingDate: date,
        openingBalance: new Prisma.Decimal(openingBalance.toString()),
        openingAdjustment: new Prisma.Decimal(openingAdjustment.toString()),
        totalProfit: new Prisma.Decimal(input.totalProfit),
        totalLoss: new Prisma.Decimal(input.totalLoss),
        netPL: new Prisma.Decimal(result.netPL.toString()),
        finalBalance: new Prisma.Decimal(result.finalBalance.toString()),
        dailyTarget,
        targetStatus: result.targetStatus as PrismaTargetStatus,
        numberOfTrades: input.numberOfTrades,
        notes: input.notes,
      },
    });
    await recalculateUserBalances(tx, userId);
    return tx.tradingDay.findUniqueOrThrow({ where: { id: created.id } });
  });
}

export async function updateTradingDay(userId: string, id: string, input: TradingDayInput) {
  const date = toDateOnly(input.tradingDate);
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.tradingDay.findFirstOrThrow({ where: { id, userId } });
    const [settings, prior, adjustments] = await Promise.all([
      tx.accountSettings.findUniqueOrThrow({ where: { userId } }),
      tx.tradingDay.findFirst({
        where: { userId, tradingDate: { lt: date }, id: { not: id } },
        orderBy: { tradingDate: "desc" },
      }),
      tx.balanceAdjustment.findMany({ where: { userId, adjustmentDate: { lt: date } } }),
    ]);
    const suggestedOpening = prior
      ? suggestOpeningBalance(
          prior.finalBalance.toString(),
          dateKey(prior.tradingDate),
          input.tradingDate,
          adjustments.map((adjustment) => ({
            adjustmentDate: dateKey(adjustment.adjustmentDate),
            amount: adjustment.amount.toString(),
          })),
        )
      : new Decimal(settings.startingBalance.toString()).plus(
          adjustments.reduce(
  (sum: Decimal, adjustment: Prisma.BalanceAdjustmentGetPayload<{}>) =>
    sum.plus(adjustment.amount.toString()),
  new Decimal(0)
),
        );
    const openingBalance = new Decimal(input.openingBalance);
    const openingAdjustment = openingBalance.minus(suggestedOpening);
    const result = calculateTradingDay({
      ...input,
      openingBalance: openingBalance.toString(),
      dailyTarget: existing.dailyTarget.toString(),
    });
    await tx.tradingDay.update({
      where: { id },
      data: {
        tradingDate: date,
        openingBalance: new Prisma.Decimal(openingBalance.toString()),
        openingAdjustment: new Prisma.Decimal(openingAdjustment.toString()),
        totalProfit: new Prisma.Decimal(input.totalProfit),
        totalLoss: new Prisma.Decimal(input.totalLoss),
        netPL: new Prisma.Decimal(result.netPL.toString()),
        finalBalance: new Prisma.Decimal(result.finalBalance.toString()),
        targetStatus: result.targetStatus as PrismaTargetStatus,
        numberOfTrades: input.numberOfTrades,
        notes: input.notes,
      },
    });
    await recalculateUserBalances(tx, userId);
    return tx.tradingDay.findFirstOrThrow({ where: { id, userId } });
  });
}

export async function deleteTradingDay(userId: string, id: string) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const deleted = await tx.tradingDay.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) return false;
    await recalculateUserBalances(tx, userId);
    return true;
  });
}

export async function createBalanceAdjustment(userId: string, input: {
  adjustmentDate: string;
  amount: number;
  description: string;
}) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const adjustmentDate = toDateOnly(input.adjustmentDate);
    const adjustment = await tx.balanceAdjustment.create({
      data: {
        userId,
        adjustmentDate,
        amount: new Prisma.Decimal(input.amount),
        description: input.description,
      },
    });
    const firstTradingDay = await tx.tradingDay.findFirst({
      where: { userId },
      orderBy: { tradingDate: "asc" },
    });
    if (firstTradingDay && adjustmentDate < firstTradingDay.tradingDate) {
      await tx.tradingDay.update({
        where: { id: firstTradingDay.id },
        data: {
          openingBalance: { increment: adjustment.amount },
          finalBalance: { increment: adjustment.amount },
        },
      });
    }
    await recalculateUserBalances(tx, userId);
    return adjustment;
  });
}