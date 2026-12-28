import { MonthRange, clipExpenseChart, clipIncomeChart, isInMonthRange } from './money-chart-range';
import { ExpenseChartData, IncomeChartData } from './types';

describe('isInMonthRange', () => {
  const range: MonthRange = ['2026-02', '2026-03'];

  it('includes both edge months whole', () => {
    expect(isInMonthRange('2026-02-01', range)).toBe(true);
    expect(isInMonthRange('2026-03-31', range)).toBe(true);
    expect(isInMonthRange('2026-03', range)).toBe(true);
  });

  it('excludes the days right before and after', () => {
    expect(isInMonthRange('2026-01-31', range)).toBe(false);
    expect(isInMonthRange('2026-04-01', range)).toBe(false);
  });
});

describe('clipExpenseChart', () => {
  const data: ExpenseChartData = {
    categories: [
      { id: 1, name: 'Uncategorized' },
      { id: 2, name: 'Еда' },
    ],
    monthRows: [
      { period: '2020-12', categoryAmounts: { 1: 100 }, total: 100, uncategorizedAmount: 0 },
      { period: '2021-01', categoryAmounts: { 2: 50 }, total: 50, uncategorizedAmount: 0 },
      { period: '2021-02', categoryAmounts: { 2: 70 }, total: 70, uncategorizedAmount: 0 },
    ],
  };

  it('drops the months out of the range and the categories without expenses in it', () => {
    const result = clipExpenseChart(data, ['2021-01', '2021-02']);
    expect(result.monthRows.map((row) => row.period)).toEqual(['2021-01', '2021-02']);
    expect(result.categories.map((category) => category.id)).toEqual([2]);
  });

  it('keeps a category with a single month in the range', () => {
    const result = clipExpenseChart(data, ['2020-12', '2021-01']);
    expect(result.categories.map((category) => category.id)).toEqual([1, 2]);
  });

  it('is empty for a period without expenses', () => {
    expect(clipExpenseChart(data, ['2022-01', '2022-05'])).toEqual({ categories: [], monthRows: [] });
  });
});

describe('clipIncomeChart', () => {
  const data: IncomeChartData = {
    months: ['2026-01-31', '2026-02-28', '2026-03-31'],
    categorySeries: [
      { categoryId: 1, categoryName: 'Зарплата', values: [100, 0, 0] },
      { categoryId: -3, categoryName: 'ЦБ открытые', values: [-5, -5, -5] },
      { categoryId: 2, categoryName: 'Проекты', values: [0, 0, 30] },
    ],
  };

  it('cuts the values with the months and drops the series that are all zero in the range', () => {
    expect(clipIncomeChart(data, ['2026-02', '2026-03'])).toEqual({
      months: ['2026-02-28', '2026-03-31'],
      categorySeries: [
        { categoryId: -3, categoryName: 'ЦБ открытые', values: [-5, -5] },
        { categoryId: 2, categoryName: 'Проекты', values: [0, 30] },
      ],
    });
  });
});
