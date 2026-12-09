import { test } from "node:test";
import assert from "node:assert/strict";
import {
  balanceChart,
  daysSince,
  generateMonthlyPeriods,
  sortRecords,
  sumLatestPerWallet,
  type BalanceRecord,
} from "./date-utils.ts";

const rec = (
  walletId: string,
  date: string,
  amount: number,
  createdAt = date,
): BalanceRecord => ({
  walletId,
  date: new Date(date),
  amount,
  createdAt: new Date(createdAt),
});

test("same-day tie: the newest record wins", () => {
  const records = sortRecords([
    rec("a", "2026-01-10", 1_200_000, "2026-01-10T12:00:00Z"),
    rec("a", "2026-01-10", 1_000_000, "2026-01-10T08:00:00Z"),
  ]);
  assert.equal(sumLatestPerWallet(records), 1_200_000);
});

test("sumLatestPerWallet sums wallets and respects the cutoff", () => {
  const records = sortRecords([
    rec("a", "2026-01-05", 100),
    rec("b", "2026-01-06", 50),
    rec("a", "2026-02-05", 300),
  ]);
  assert.equal(sumLatestPerWallet(records), 350);
  assert.equal(sumLatestPerWallet(records, new Date("2026-01-31")), 150);
});

test("balanceChart keeps a real zero balance", () => {
  const records = sortRecords([
    rec("a", "2026-01-05", 500),
    rec("a", "2026-02-05", 0),
  ]);
  const chart = balanceChart(records, [
    new Date("2026-01-31"),
    new Date("2026-02-28"),
  ]);
  assert.deepEqual(
    chart.map((p) => p.balance),
    [500, 0],
  );
});

test("balanceChart skips periods before the first record", () => {
  const records = [rec("a", "2026-02-05", 500)];
  const chart = balanceChart(records, [
    new Date("2026-01-31"),
    new Date("2026-02-28"),
  ]);
  assert.equal(chart.length, 1);
  assert.equal(chart[0].balance, 500);
});

test("balanceChart across wallets needs global date order", () => {
  // per-wallet order, as the dashboard query returns it: "a" starts later than "b"
  const records = sortRecords([
    rec("a", "2026-03-01", 100),
    rec("b", "2026-01-01", 10),
    rec("b", "2026-03-15", 20),
  ]);
  assert.equal(records[0].walletId, "b");
  const chart = balanceChart(records, [
    new Date("2026-01-31"),
    new Date("2026-02-28"),
    new Date("2026-03-31"),
  ]);
  assert.deepEqual(
    chart.map((p) => p.balance),
    [10, 10, 120],
  );
});

test("balanceChart with only future-dated records shows one point", () => {
  const chart = balanceChart(
    [rec("a", "2030-05-10", 70)],
    [new Date("2026-01-31")],
  );
  assert.equal(chart.length, 1);
  assert.equal(chart[0].balance, 70);
});

test("generateMonthlyPeriods crosses the year boundary", () => {
  const periods = generateMonthlyPeriods(
    new Date(2025, 10, 15),
    new Date(2026, 1, 3),
  );
  assert.deepEqual(
    periods.map((d) => [d.getFullYear(), d.getMonth(), d.getDate()]),
    [
      [2025, 10, 30],
      [2025, 11, 31],
      [2026, 0, 31],
      [2026, 1, 28],
    ],
  );
});

test("daysSince counts whole UTC calendar days", () => {
  const now = new Date("2026-12-09T23:30:00Z");
  assert.equal(daysSince("2026-12-09T00:00:00.000Z", now), 0);
  assert.equal(daysSince("2026-12-08T00:00:00.000Z", now), 1);
  assert.equal(daysSince("2026-11-09T00:00:00.000Z", now), 30);
});
