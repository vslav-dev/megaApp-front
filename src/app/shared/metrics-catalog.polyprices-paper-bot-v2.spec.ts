import { metricAggregation, metricsServiceDefinition, metricUnit } from '@app/shared/metrics-catalog';
import { PAPER_EQUITY_SUM_DEFINITION } from '@app/shared/metrics-catalog.polyprices-paper-bot-v2';

const SERVICE = 'polyprices-paper-bot-v2';

describe('paper bot v2 catalog', () => {
  const groups = metricsServiceDefinition(SERVICE)?.groups ?? [];

  it('shows one card per strategy with the same five money charts', () => {
    expect(groups.length).toBe(12);
    for (const { id, metrics } of groups) {
      const prefix = `paper_${id.replaceAll('-', '_')}_`;
      expect(metrics.map(({ name }) => name)).toEqual([
        `${prefix}equity_usd`,
        `${prefix}cash_usd`,
        `${prefix}realized_pnl_usd`,
        `${prefix}unrealized_pnl_usd`,
        `${prefix}roi_ratio`,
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

  it('sums the account value of every strategy', () => {
    expect(PAPER_EQUITY_SUM_DEFINITION.sources).toEqual(
      [
        'paper_h02_d30_equity_usd',
        'paper_h02_d40_equity_usd',
        'paper_h02f_d30_equity_usd',
        'paper_h10_d20_equity_usd',
        'paper_h10_d30_equity_usd',
        'paper_h02_d30_one_equity_usd',
        'paper_h02_d30_one_half_equity_usd',
        'paper_h02f_d30_one_equity_usd',
        'paper_h10_d20_one_equity_usd',
        'paper_h26_dates_equity_usd',
        'paper_h80_p20_equity_usd',
        'paper_h80_p15_equity_usd',
      ].map((metricName) => ({ service: SERVICE, metricName })),
    );
  });

  it('leaves the old paper bot catalogs in place', () => {
    expect(metricsServiceDefinition('polyprices-paper-bot')).not.toBeNull();
    expect(metricsServiceDefinition('paper:h02-d40-w6h-t7d')).not.toBeNull();
  });
});
