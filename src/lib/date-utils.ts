export function getSaturdayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 6 ? 0 : 6 - day;
  const saturday = new Date(d);
  saturday.setDate(d.getDate() + diff);
  saturday.setHours(23, 59, 59, 999);
  return saturday;
}

export function getMonthEndDate(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function generateWeeklyPeriods(startDate: Date, endDate: Date): Date[] {
  const periods: Date[] = [];
  const start = getSaturdayOfWeek(startDate);
  const end = getSaturdayOfWeek(endDate);
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;

  const startMs = start.getTime();
  const endMs = end.getTime();

  for (let ms = startMs; ms <= endMs; ms += oneWeekMs) {
    periods.push(new Date(ms));
  }

  return periods;
}

export function generateMonthlyPeriods(startDate: Date, endDate: Date): Date[] {
  const periods: Date[] = [];
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), 1);

  let currentYear = start.getFullYear();
  let currentMonth = start.getMonth();

  while (
    currentYear < end.getFullYear() ||
    (currentYear === end.getFullYear() && currentMonth <= end.getMonth())
  ) {
    periods.push(getMonthEndDate(new Date(currentYear, currentMonth, 1)));
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
  }

  return periods;
}

export interface BalanceRecord {
  walletId: string;
  date: Date;
  amount: number;
  createdAt: Date;
}

export function sortRecords(records: BalanceRecord[]): BalanceRecord[] {
  return records.sort(
    (a, b) =>
      a.date.getTime() - b.date.getTime() ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

// Sum of each wallet's latest balance on or before `cutoff`.
// `records` must be sorted with sortRecords, so the last one per wallet wins.
export function sumLatestPerWallet(
  records: BalanceRecord[],
  cutoff?: Date,
): number {
  const latest = new Map<string, number>();
  for (const r of records) {
    if (cutoff && r.date > cutoff) continue;
    latest.set(r.walletId, r.amount);
  }
  let sum = 0;
  for (const amount of latest.values()) sum += amount;
  return sum;
}

// Total balance at the end of each period, in one pass over `records`
// (sorted with sortRecords). Periods before the first record are skipped.
export function balanceChart(
  records: BalanceRecord[],
  periods: Date[],
): { date: string; balance: number }[] {
  const latest = new Map<string, number>();
  const chart: { date: string; balance: number }[] = [];
  let i = 0;

  for (const period of periods) {
    while (i < records.length && records[i].date <= period) {
      latest.set(records[i].walletId, records[i].amount);
      i++;
    }
    if (latest.size === 0) continue;
    let balance = 0;
    for (const amount of latest.values()) balance += amount;
    chart.push({ date: period.toISOString(), balance });
  }

  // all records lie after the last period (future-dated): show them as one point
  if (chart.length === 0 && records.length > 0) {
    chart.push({
      date: getMonthEndDate(records[records.length - 1].date).toISOString(),
      balance: sumLatestPerWallet(records),
    });
  }
  return chart;
}

// Record dates are date-only (stored at UTC midnight), so compare UTC calendar days
export function daysSince(isoDate: string, now = new Date()): number {
  const today = Date.parse(now.toISOString().slice(0, 10));
  return Math.round((today - Date.parse(isoDate.slice(0, 10))) / 86_400_000);
}
