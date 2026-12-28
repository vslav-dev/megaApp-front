import { ExpenseChartData, IncomeChartData } from '@app/shared/types';

// The first and the last month of a period, both included: ['2021-01', '2026-12'].
export type MonthRange = readonly [string, string];

export function isInMonthRange(dateISO: string, [start, end]: MonthRange): boolean {
  const month = dateISO.substring(0, 7);
  return month >= start && month <= end;
}

// Both charts below keep only the series that have something to show within the range, so the legend
// built from the result never lists a series that is absent from the chart. The check is on the
// chart values, not on transactions: a security's result is spread over the months it was held, so
// its series can have bars in months without a single trade.

export function clipExpenseChart(data: ExpenseChartData, range: MonthRange): ExpenseChartData {
  const monthRows = data.monthRows.filter((row) => isInMonthRange(row.period, range));
  return {
    categories: data.categories.filter(({ id }) => monthRows.some((row) => (row.categoryAmounts[id] ?? 0) !== 0)),
    monthRows,
  };
}

export function clipIncomeChart(data: IncomeChartData, range: MonthRange): IncomeChartData {
  const isShown = data.months.map((month) => isInMonthRange(month, range));
  return {
    months: data.months.filter((_, i) => isShown[i]),
    categorySeries: data.categorySeries
      .map((series) => ({ ...series, values: series.values.filter((_, i) => isShown[i]) }))
      .filter((series) => series.values.some((value) => value !== 0)),
  };
}
