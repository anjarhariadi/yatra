import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import {
  generateWeeklyPeriods,
  generateMonthlyPeriods,
  sortRecords,
  sumLatestPerWallet,
  balanceChart,
  type BalanceRecord,
} from "@/lib/date-utils";
import { decrypt, deriveKey } from "@/lib/encryption";

const periodSchema = z.enum(["weekly", "monthly"]);

function getLastMonthEnd(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 0);
}

function compareToLastMonth(records: BalanceRecord[]) {
  if (records.length === 0) {
    return { changePercent: null, direction: "flat" as const };
  }

  const currentTotal = sumLatestPerWallet(records);
  const prevMonthTotal = sumLatestPerWallet(records, getLastMonthEnd());

  if (prevMonthTotal === 0) {
    return { changePercent: null, direction: "flat" as const };
  }

  const changePercent =
    ((currentTotal - prevMonthTotal) / prevMonthTotal) * 100;

  const direction =
    changePercent === 0
      ? ("flat" as const)
      : changePercent > 0
        ? ("up" as const)
        : ("down" as const);

  return {
    changePercent: Math.round(changePercent * 10) / 10,
    direction,
  };
}

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export const chartsRouter = createTRPCRouter({
  getWalletChartData: protectedProcedure
    .input(
      z.object({
        walletId: z.string(),
        period: periodSchema,
      }),
    )
    .query(async ({ ctx, input }) => {
      const wallet = await ctx.db.wallet.findFirst({
        where: {
          id: input.walletId,
          userId: ctx.user!.id,
        },
      });

      if (!wallet) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Wallet not found",
        });
      }

      const key = deriveKey(ctx.user!.id).key;

      const records = await ctx.db.record.findMany({
        where: {
          walletId: input.walletId,
        },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      });

      if (records.length === 0) {
        return [];
      }

      // already sorted by date, then createdAt
      const decrypted = records.map((r) => ({
        walletId: r.walletId,
        date: r.date,
        amount: Number(decrypt(r.amount, key)),
        createdAt: r.createdAt,
      }));

      const now = new Date();
      const periods =
        input.period === "weekly"
          ? generateWeeklyPeriods(decrypted[0].date, now)
          : generateMonthlyPeriods(decrypted[0].date, now);

      return balanceChart(decrypted, periods);
    }),

  getDashboardData: protectedProcedure.query(async ({ ctx }) => {
    const key = deriveKey(ctx.user!.id).key;

    const wallets = await ctx.db.wallet.findMany({
      where: {
        userId: ctx.user!.id,
      },
      include: {
        category: true,
        records: {
          orderBy: [{ date: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // flatMap gives per-wallet order; the sums and charts need global date order
    const records = sortRecords(
      wallets.flatMap((wallet) =>
        wallet.records.map((r) => ({
          walletId: wallet.id,
          date: r.date,
          amount: Number(decrypt(r.amount, key)),
          createdAt: r.createdAt,
        })),
      ),
    );

    const walletCount = wallets.length;
    const recordCount = records.length;

    const hotWalletIds = new Set(
      wallets
        .filter((w) => w.category.type === "HOT_CASH")
        .map((w) => w.id),
    );
    const hotRecords = records.filter((r) => hotWalletIds.has(r.walletId));

    const totalBalance = sumLatestPerWallet(records);
    const hotMoney = sumLatestPerWallet(hotRecords);

    const now = new Date();
    const firstDate = records[0]?.date ?? now;

    const weeklyPeriods = generateWeeklyPeriods(firstDate, now);
    const monthlyPeriods = generateMonthlyPeriods(firstDate, now);

    const weeklyChartData = balanceChart(records, weeklyPeriods);
    const monthlyChartData = balanceChart(records, monthlyPeriods);

    const distribution = wallets.map((wallet, index) => {
      const latest = wallet.records[wallet.records.length - 1];
      return {
        name: wallet.name,
        value: latest ? Number(decrypt(latest.amount, key)) : 0,
        fill: COLORS[index % COLORS.length],
      };
    });

    return {
      wallets: wallets.map((wallet) => {
        const latest = wallet.records[wallet.records.length - 1];
        return {
          id: wallet.id,
          name: wallet.name,
          category: {
            id: wallet.category.id,
            name: wallet.category.name,
            type: wallet.category.type,
            color: wallet.category.color,
          },
          currentBalance: latest ? Number(decrypt(latest.amount, key)) : 0,
          recordCount: wallet.records.length,
        };
      }),
      totalBalance,
      hotMoney,
      walletCount,
      recordCount,
      comparison: compareToLastMonth(records),
      hotMoneyComparison: compareToLastMonth(hotRecords),
      weeklyChartData,
      monthlyChartData,
      distribution,
    };
  }),
});
