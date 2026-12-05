import { SettingsView } from "@/components/settings/settings-view";
import { getSessionUserId } from "@/lib/auth";
import { getDateInTimezone } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const userId = await getSessionUserId();
  const settings = userId ? await prisma.accountSettings.findUnique({ where: { userId }, select: { timezone: true } }) : null;
  return <SettingsView todayDate={getDateInTimezone(settings?.timezone ?? "UTC")} />;
}