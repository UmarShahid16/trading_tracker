import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";

export async function getApiUserId() {
  return getSessionUserId();
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}