import { NextRequest, NextResponse } from "next/server";
import { getApiUserId, errorResponse, isUniqueConstraintError } from "@/lib/api";
import { tradingDaySchema } from "@/lib/validations";
import { createTradingDay, listTradingDays } from "@/services/trading.service";

export async function GET(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to view trading records.", 401);
  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Number(params.get("page") || 1));
  const pageSize = Math.min(100, Math.max(1, Number(params.get("pageSize") || 10)));
  const result = await listTradingDays(userId, {
    search: params.get("search") || undefined,
    status: params.get("status") || undefined,
    sort: params.get("sort") === "asc" ? "asc" : "desc",
    page,
    pageSize,
  });
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to add a trading record.", 401);
  const parsed = tradingDaySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  try {
    const record = await createTradingDay(userId, parsed.data);
    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) return errorResponse("A record already exists for that trading date.", 409);
    console.error("Failed to create trading day", error);
    return errorResponse("Could not save this trading record.", 500);
  }
}