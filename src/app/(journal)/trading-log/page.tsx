import { TradingLogView } from "@/components/trading/trading-log-view";
import { getSessionUserId } from "@/lib/auth";
import { getDateInTimezone } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function TradingLogPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const params = await searchParams;
  const userId = await getSessionUserId();
  const settings = userId ? await prisma.accountSettings.findUnique({ where: { userId }, select: { timezone: true } }) : null;
  const todayDate = getDateInTimezone(settings?.timezone ?? "UTC");
  return <TradingLogView initiallyOpen={params.new === "1"} todayDate={todayDate} />;
}