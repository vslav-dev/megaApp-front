import { INCOME_SERIES_ORDER, seriesOrderIndex } from './chart-config';
import { INCOME_VIRTUAL_SERIES } from './money-series';

describe('seriesOrderIndex', () => {
  it('finds a category by its name', () => {
    expect(seriesOrderIndex(INCOME_SERIES_ORDER, 7, 'Проекты')).toBe(1);
  });

  it('finds a virtual series by its id, whatever its label in the current language', () => {
    expect(seriesOrderIndex(INCOME_SERIES_ORDER, INCOME_VIRTUAL_SERIES.DIVIDENDS, 'Dividends')).toBe(3);
    expect(seriesOrderIndex(INCOME_SERIES_ORDER, INCOME_VIRTUAL_SERIES.DIVIDENDS, 'Дивиденды')).toBe(3);
  });

  it('puts an unlisted series last', () => {
    expect(seriesOrderIndex(INCOME_SERIES_ORDER, 42, 'Unknown')).toBe(Number.MAX_SAFE_INTEGER);
  });
});
