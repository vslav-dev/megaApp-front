import {
  metricAggregation,
  metricsCatalogKnownNames,
  metricsServiceDefinition,
  metricUnit,
} from '@app/shared/metrics-catalog';

describe('paper bot instance catalogs', () => {
  it('resolves an instance service by the paper: prefix and keeps the service key', () => {
    const definition = metricsServiceDefinition('paper:h02-d40-w6h-t7d');
    expect(definition?.service).toBe('paper:h02-d40-w6h-t7d');
    expect(metricUnit('paper:h02-d40-w6h-t7d', 'paper_equity_usd')).toBe('money');
    expect(metricAggregation('paper:h02-d40-w6h-t7d', 'paper_equity_usd')).toBe('last');
  });

  it('lists only the filters of the instance kind', () => {
    const h02 = metricsCatalogKnownNames('paper:h02-d30-w6h-t7d');
    const h10 = metricsCatalogKnownNames('paper:h10s-d20-w1h-t7d');
    expect(h02.has('paper_skip_window_n')).toBe(true);
    expect(h02.has('paper_skip_shock_path_n')).toBe(false);
    expect(h10.has('paper_skip_shock_path_n')).toBe(true);
    expect(metricsCatalogKnownNames('paper:h26-x0-hold').has('paper_skip_spread_n')).toBe(false);
  });

  it('keeps every unknown kind readable with all filters', () => {
    expect(metricsCatalogKnownNames('paper:h99-new').has('paper_skip_shock_calm_n')).toBe(true);
  });

  it('follows the Flatline paper_ rollup rule: _n sum, _max max, _avg avg, else last', () => {
    for (const service of ['paper:h10s-d30-w1h-t7d', 'polyprices-paper-bot']) {
      for (const name of metricsCatalogKnownNames(service)) {
        if (!name.startsWith('paper_')) continue;
        const want = name.endsWith('_n')
          ? 'sum'
          : name.endsWith('_max')
            ? 'max'
            : name.endsWith('_avg')
              ? 'avg'
              : 'last';
        expect(`${name}: ${metricAggregation(service, name)}`).toBe(`${name}: ${want}`);
      }
    }
  });

  it('shows durations as durations', () => {
    expect(metricUnit('paper:h02-d40-w6h-t7d', 'paper_entry_delay_ms_max')).toBe('durationMs');
    expect(metricUnit('polyprices-paper-bot', 'paper_data_age_ms_max')).toBe('durationMs');
  });
});
