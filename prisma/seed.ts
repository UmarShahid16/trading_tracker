import bcrypt from "bcryptjs";
import { Prisma, PrismaClient } from "@prisma/client";
import { calculateTradingDay } from "../src/lib/calculations";

const prisma = new PrismaClient();
const sampleDays = [
  { date: "2026-12-01", profit: "80.00", loss: "30.00", trades: 6, notes: "Waited for confirmation; stayed within plan." },
  { date: "2026-12-02", profit: "40.00", loss: "10.00", trades: 4, notes: "Small, disciplined session." },
  { date: "2026-12-03", profit: "25.00", loss: "35.00", trades: 5, notes: "Stopped after the setup quality dropped." },
  { date: "2026-12-04", profit: "70.00", loss: "15.00", trades: 7, notes: "Strong execution on the second entry." },
  { date: "2026-12-05", profit: "0.00", loss: "0.00", trades: 0, notes: "No trade; protected focus and capital." },
];

async function main() {
  const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD || "LocalDemo-2026!", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@tradingjournal.local" },
    create: { name: "Demo Trader", email: "demo@tradingjournal.local", passwordHash },
    update: { name: "Demo Trader", passwordHash },
  });
  const settings = await prisma.accountSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, startingBalance: new Prisma.Decimal("500.00"), dailyTarget: new Prisma.Decimal("50.00"), currency: "USD", timezone: "America/New_York" },
    update: { startingBalance: new Prisma.Decimal("500.00"), dailyTarget: new Prisma.Decimal("50.00"), currency: "USD", timezone: "America/New_York" },
  });

  let openingBalance = new Prisma.Decimal(settings.startingBalance.toString());
  for (const sample of sampleDays) {
    const result = calculateTradingDay({
      tradingDate: sample.date,
      openingBalance: openingBalance.toString(),
      totalProfit: sample.profit,
      totalLoss: sample.loss,
      dailyTarget: settings.dailyTarget.toString(),
    });
    await prisma.tradingDay.upsert({
      where: { userId_tradingDate: { userId: user.id, tradingDate: new Date(`${sample.date}T00:00:00.000Z`) } },
      create: {
        userId: user.id,
        tradingDate: new Date(`${sample.date}T00:00:00.000Z`),
        openingBalance,
        totalProfit: new Prisma.Decimal(sample.profit),
        totalLoss: new Prisma.Decimal(sample.loss),
        netPL: new Prisma.Decimal(result.netPL.toString()),
        finalBalance: new Prisma.Decimal(result.finalBalance.toString()),
        dailyTarget: settings.dailyTarget,
        targetStatus: result.targetStatus,
        numberOfTrades: sample.trades,
        notes: sample.notes,
      },
      update: {
        openingBalance,
        totalProfit: new Prisma.Decimal(sample.profit),
        totalLoss: new Prisma.Decimal(sample.loss),
        netPL: new Prisma.Decimal(result.netPL.toString()),
        finalBalance: new Prisma.Decimal(result.finalBalance.toString()),
        dailyTarget: settings.dailyTarget,
        targetStatus: result.targetStatus,
        numberOfTrades: sample.trades,
        notes: sample.notes,
      },
    });
    openingBalance = result.finalBalance;
  }
  console.info(`Seeded ${user.email} with ${sampleDays.length} trading days.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());