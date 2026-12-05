import { NextRequest, NextResponse } from "next/server";
import { getApiUserId, errorResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { suggestOpeningBalance } from "@/lib/calculations";
import { toDateOnly } from "@/services/trading.service";

export async function GET(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to get a suggested balance.", 401);
  const date = request.nextUrl.searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return errorResponse("Date must use YYYY-MM-DD format.", 422);
  const targetDate = toDateOnly(date);
  const [settings, previous, adjustments] = await Promise.all([
    prisma.accountSettings.findUniqueOrThrow({ where: { userId } }),
    prisma.tradingDay.findFirst({ where: { userId, tradingDate: { lt: targetDate } }, orderBy: { tradingDate: "desc" } }),
    prisma.balanceAdjustment.findMany({ where: { userId, adjustmentDate: { lt: targetDate } } }),
  ]);
  const balance = previous
    ? suggestOpeningBalance(
        previous.finalBalance.toString(),
        previous.tradingDate.toISOString().slice(0, 10),
        date,
        adjustments.map((adjustment) => ({
          adjustmentDate: adjustment.adjustmentDate.toISOString().slice(0, 10),
          amount: adjustment.amount.toString(),
        })),
      )
    : adjustments.reduce((sum, adjustment) => sum.plus(adjustment.amount.toString()), new (await import("decimal.js")).default(settings.startingBalance.toString()));
  return NextResponse.json({ openingBalance: balance.toString(), source: previous ? "previous-day" : "starting-balance" });
}