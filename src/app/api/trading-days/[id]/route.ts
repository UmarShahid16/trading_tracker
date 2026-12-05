import { NextRequest, NextResponse } from "next/server";
import { getApiUserId, errorResponse, isUniqueConstraintError } from "@/lib/api";
import { tradingDaySchema } from "@/lib/validations";
import { deleteTradingDay, getTradingDay, updateTradingDay } from "@/services/trading.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to view this trading record.", 401);
  const { id } = await params;
  const record = await getTradingDay(userId, id);
  if (!record) return errorResponse("Trading record not found.", 404);
  return NextResponse.json(record);
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to edit this trading record.", 401);
  const { id } = await params;
  const parsed = tradingDaySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  try {
    const record = await updateTradingDay(userId, id, parsed.data);
    return NextResponse.json(record);
  } catch (error) {
    if (isUniqueConstraintError(error)) return errorResponse("A record already exists for that trading date.", 409);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      return errorResponse("Trading record not found.", 404);
    }
    console.error("Failed to update trading day", error);
    return errorResponse("Could not update this trading record.", 500);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to delete this trading record.", 401);
  const { id } = await params;
  try {
    const deleted = await deleteTradingDay(userId, id);
    if (!deleted) return errorResponse("Trading record not found.", 404);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      return errorResponse("Trading record not found.", 404);
    }
    console.error("Failed to delete trading day", error);
    return errorResponse("Could not delete this trading record.", 500);
  }
}