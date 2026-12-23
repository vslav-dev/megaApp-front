import { metricAggregation, metricsServiceDefinition, metricUnit } from '@app/shared/metrics-catalog';

const SERVICE = 'polyprices-paper-bot-v2';

describe('paper bot v2 catalog', () => {
  const groups = metricsServiceDefinition(SERVICE)?.groups ?? [];

  it('shows one card per strategy with the same six money charts', () => {
    expect(groups.length).toBe(12);
    for (const { id, metrics } of groups) {
      const prefix = `paper_${id.replaceAll('-', '_')}_`;
      expect(metrics.map(({ name }) => name)).toEqual([
        `${prefix}equity_usd`,
        `${prefix}cash_usd`,
        `${prefix}realized_pnl_usd`,
        `${prefix}unrealized_pnl_usd`,
        `${prefix}roi_ratio`,
        `${prefix}open_positions`,
      ]);
    }
  });

  it('keeps the last value of a period, as Flatline does for these names', () => {
    for (const { name } of groups.flatMap(({ metrics }) => metrics)) {
      expect(`${name}: ${metricAggregation(SERVICE, name)}`).toBe(`${name}: last`);
    }
  });

  it('shows money as money and the return as a share', () => {
    expect(metricUnit(SERVICE, 'paper_h02_d30_equity_usd')).toBe('money');
    expect(metricUnit(SERVICE, 'paper_h02_d30_one_half_unrealized_pnl_usd')).toBe('money');
    expect(metricUnit(SERVICE, 'paper_h02_d30_roi_ratio')).toBe('ratio');
  });

  it('leaves the old paper bot catalogs in place', () => {
    expect(metricsServiceDefinition('polyprices-paper-bot')).not.toBeNull();
    expect(metricsServiceDefinition('paper:h02-d40-w6h-t7d')).not.toBeNull();
  });
});
