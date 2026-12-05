import { NextRequest, NextResponse } from "next/server";
import { getApiUserId, errorResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { balanceAdjustmentSchema } from "@/lib/validations";
import { createBalanceAdjustment } from "@/services/trading.service";

export async function GET() {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to view balance adjustments.", 401);
  const adjustments = await prisma.balanceAdjustment.findMany({
    where: { userId },
    orderBy: [{ adjustmentDate: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(adjustments);
}

export async function POST(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to add balance adjustments.", 401);
  const parsed = balanceAdjustmentSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  const adjustment = await createBalanceAdjustment(userId, parsed.data);
  return NextResponse.json(adjustment, { status: 201 });
}