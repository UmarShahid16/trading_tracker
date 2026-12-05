import { NextRequest } from "next/server";
import { TargetStatus } from "@prisma/client";
import { getApiUserId, errorResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";

function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to export trading records.", 401);
  const params = request.nextUrl.searchParams;
  const where: { userId: string; tradingDate?: Date; targetStatus?: TargetStatus } = { userId };
  const search = params.get("search");
  const status = params.get("status");
  if (search && /^\d{4}-\d{2}-\d{2}$/.test(search)) where.tradingDate = new Date(`${search}T00:00:00.000Z`);
  if (status && Object.values(TargetStatus).includes(status as TargetStatus)) where.targetStatus = status as TargetStatus;
  const rows = await prisma.tradingDay.findMany({ where, orderBy: { tradingDate: "desc" } });
  const headers = ["Date", "Opening Balance", "Total Profit", "Total Loss", "Net P/L", "Final Balance", "Daily Target", "Target Status", "Number of Trades", "Notes"];
  const body = rows.map((row) => [
    row.tradingDate.toISOString().slice(0, 10),
    row.openingBalance.toString(),
    row.totalProfit.toString(),
    row.totalLoss.toString(),
    row.netPL.toString(),
    row.finalBalance.toString(),
    row.dailyTarget.toString(),
    row.targetStatus,
    String(row.numberOfTrades),
    row.notes,
  ].map(csvCell).join(","));
  const csv = [headers.map(csvCell).join(","), ...body].join("\r\n");
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=trading-history.csv",
      "Cache-Control": "no-store",
    },
  });
}