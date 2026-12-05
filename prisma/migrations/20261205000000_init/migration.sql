CREATE TYPE "TargetStatus" AS ENUM ('ACHIEVED', 'BELOW_TARGET', 'BREAK_EVEN', 'LOSS');

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TradingDay" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tradingDate" DATE NOT NULL,
    "openingBalance" DECIMAL(19,4) NOT NULL,
    "totalProfit" DECIMAL(19,4) NOT NULL,
    "totalLoss" DECIMAL(19,4) NOT NULL,
    "netPL" DECIMAL(19,4) NOT NULL,
    "finalBalance" DECIMAL(19,4) NOT NULL,
    "dailyTarget" DECIMAL(19,4) NOT NULL,
    "targetStatus" "TargetStatus" NOT NULL,
    "numberOfTrades" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TradingDay_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AccountSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startingBalance" DECIMAL(19,4) NOT NULL DEFAULT 0,
    "dailyTarget" DECIMAL(19,4) NOT NULL DEFAULT 50,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "dateFormat" TEXT NOT NULL DEFAULT 'MMM d, yyyy',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AccountSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BalanceAdjustment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "adjustmentDate" DATE NOT NULL,
    "amount" DECIMAL(19,4) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BalanceAdjustment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
CREATE INDEX "TradingDay_userId_tradingDate_idx" ON "TradingDay"("userId", "tradingDate" DESC);
CREATE UNIQUE INDEX "TradingDay_userId_tradingDate_key" ON "TradingDay"("userId", "tradingDate");
CREATE UNIQUE INDEX "AccountSettings_userId_key" ON "AccountSettings"("userId");
CREATE INDEX "BalanceAdjustment_userId_adjustmentDate_idx" ON "BalanceAdjustment"("userId", "adjustmentDate");

ALTER TABLE "TradingDay" ADD CONSTRAINT "TradingDay_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccountSettings" ADD CONSTRAINT "AccountSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BalanceAdjustment" ADD CONSTRAINT "BalanceAdjustment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;