import { NextRequest, NextResponse } from "next/server";
import { getApiUserId, errorResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { settingsSchema } from "@/lib/validations";

export async function GET() {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to view account settings.", 401);
  const settings = await prisma.accountSettings.findUnique({ where: { userId } });
  if (!settings) return errorResponse("Account settings are not initialized.", 404);
  return NextResponse.json(settings);
}

export async function PUT(request: NextRequest) {
  const userId = await getApiUserId();
  if (!userId) return errorResponse("Sign in to update account settings.", 401);
  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  const settings = await prisma.accountSettings.upsert({
    where: { userId },
    create: { userId, ...parsed.data },
    update: parsed.data,
  });
  return NextResponse.json(settings);
}