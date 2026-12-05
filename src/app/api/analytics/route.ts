import { NextRequest, NextResponse } from "next/server";
import { getApiUserId, errorResponse } from "@/lib/api";
import { getDashboardAnalytics, type ChartRange } from "@/services/analytics.service";

const ranges: ChartRange[] = ["7d", "30d", "3m", "6m", "all"];

export async function GET(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to view trading analytics.", 401);
  const params = request.nextUrl.searchParams;
  const requestedRange = params.get("range") as ChartRange | null;
  const range = requestedRange && ranges.includes(requestedRange) ? requestedRange : "30d";
  const date = params.get("date") || undefined;
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return errorResponse("Date must use YYYY-MM-DD format.", 422);
  const data = await getDashboardAnalytics(userId, date, range);
  return NextResponse.json(data);
}