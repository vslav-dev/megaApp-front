import { en } from '@app/shared/i18n/en';
import { ru } from '@app/shared/i18n/ru';
import { formatMetricUnitValue, MetricUnit, unitFromName } from './metric-units';
import { THIN_SPACE } from './number-format';

// Russian units by default; English where a test checks them.
function format(unit: MetricUnit, value: number, units = ru.metrics.units): string {
  return formatMetricUnitValue(unit, value, units);
}

describe('unitFromName', () => {
  it.each<[string, MetricUnit]>([
    ['process_rss_bytes', 'bytes'],
    ['process_rss_bytes_max', 'bytes'],
    ['journal_bytes_n', 'bytes'],
    ['tick_ms', 'durationMs'],
    ['tick_ms_avg', 'durationMs'],
    ['books_age_s_max', 'durationSeconds'],
    ['staleness_seconds', 'durationSeconds'],
    ['equity_usd', 'money'],
    ['cpu_ratio_max', 'ratio'],
    ['orders', 'plain'],
    ['stream_errors', 'plain'],
  ])('%s -> %s', (name, unit) => {
    expect(unitFromName(name)).toBe(unit);
  });
});

describe('formatMetricUnitValue', () => {
  it.each([
    [0, '0'],
    [0.42, '0.42'],
    [0.004217, '0.00422'],
    [-12.345, '-12.3'],
    [100, '100'],
    [1234.56, `1${THIN_SPACE}234.6`],
  ])('writes a number nobody has described with its significant digits: %d', (value, text) => {
    expect(format('plain', value)).toBe(text);
  });

  it('writes any other measure as a number with its suffix', () => {
    expect(format({ suffix: 'шт', decimals: 0 }, 1234.4)).toBe(`1${THIN_SPACE}234 шт`);
    expect(format({ suffix: '°C', decimals: 1 }, 21)).toBe('21.0 °C');
  });

  it('returns "0" for non-finite values regardless of unit', () => {
    expect(format('count', NaN)).toBe('0');
    expect(format('count', Infinity)).toBe('0');
  });

  describe('ratio', () => {
    it('formats a fraction as a percentage with 1 decimal', () => {
      expect(format('ratio', 0.5)).toBe('50.0%');
    });
  });

  describe('bytes', () => {
    it('keeps small values in bytes with no decimals', () => {
      expect(format('bytes', 512)).toBe('512 B');
    });

    it('scales up to KiB, with 1 decimal below 10 units', () => {
      expect(format('bytes', 2048)).toBe('2.0 KiB');
    });

    it('shows 1 decimal below 10 units, none at or above 10', () => {
      expect(format('bytes', 1024 * 5)).toBe('5.0 KiB');
      expect(format('bytes', 1024 * 12)).toBe('12 KiB');
    });

    it('caps at the largest unit (TiB) instead of overflowing further', () => {
      expect(format('bytes', 1024 ** 5)).toBe('1024 TiB');
    });
  });

  describe('durationMs', () => {
    it('formats durations below 500ms in ms', () => {
      expect(format('durationMs', 320)).toBe('320 мс');
    });

    it('switches to seconds with 1 decimal at and above 500ms', () => {
      expect(format('durationMs', 500)).toBe('0.5 с');
      expect(format('durationMs', 3600)).toBe('3.6 с');
    });

    it('omits the decimal when the seconds value is whole', () => {
      expect(format('durationMs', 2000)).toBe('2 с');
    });

    it('switches to minutes and seconds at and above 60s', () => {
      expect(format('durationMs', 61000)).toBe('1 м 1 с');
    });

    it('omits the seconds part when it is exactly 0', () => {
      expect(format('durationMs', 60000)).toBe('1 м');
    });

    it('preserves the sign for negative durations', () => {
      expect(format('durationMs', -1500)).toBe('-1.5 с');
    });
  });

  describe('durationSeconds', () => {
    it('formats seconds by the durationMs rules', () => {
      expect(format('durationSeconds', 0.2)).toBe('200 мс');
      expect(format('durationSeconds', 12)).toBe('12 с');
      expect(format('durationSeconds', 90)).toBe('1 м 30 с');
    });
  });

  describe('humanDuration', () => {
    it('formats minutes only under an hour', () => {
      expect(format('humanDuration', 90, en.metrics.units)).toBe('1m');
    });

    it('formats hours and minutes under a day', () => {
      expect(format('humanDuration', 3660, en.metrics.units)).toBe('1h 1m');
    });

    it('formats days and hours at and above a day', () => {
      expect(format('humanDuration', 90000, en.metrics.units)).toBe('1d 1h');
    });

    it('clamps negative values to 0', () => {
      expect(format('humanDuration', -100, en.metrics.units)).toBe('0m');
    });
  });

  describe('money', () => {
    it('formats with a $ prefix and 2 decimals', () => {
      expect(format('money', 12.345)).toBe('$12.35');
    });

    it('formats a whole number with trailing zeros', () => {
      expect(format('money', 10)).toBe('$10.00');
    });

    it('groups thousands starting at 4 digits', () => {
      expect(format('money', 1800)).toBe(`$1${THIN_SPACE}800.00`);
    });

    it('groups thousands for negative amounts', () => {
      expect(format('money', -1234567.5)).toBe(`$-1${THIN_SPACE}234${THIN_SPACE}567.50`);
    });
  });

  describe('count', () => {
    it('formats an integer with no decimals', () => {
      expect(format('count', 42)).toBe('42');
    });

    it('formats a non-integer with 1 decimal', () => {
      expect(format('count', 42.37)).toBe('42.4');
    });

    it('leaves numbers under 1000 ungrouped', () => {
      expect(format('count', 226)).toBe('226');
    });

    it('groups thousands starting at 4 digits', () => {
      expect(format('count', 9106)).toBe(`9${THIN_SPACE}106`);
      expect(format('count', 118636)).toBe(`118${THIN_SPACE}636`);
    });

    it('groups the integer part of a non-integer value', () => {
      expect(format('count', 6401.5)).toBe(`6${THIN_SPACE}401.5`);
    });

    it('groups multiple thousands separators for large values', () => {
      expect(format('count', 12345678)).toBe(`12${THIN_SPACE}345${THIN_SPACE}678`);
    });

    it('groups a negative count', () => {
      expect(format('count', -1234567)).toBe(`-1${THIN_SPACE}234${THIN_SPACE}567`);
    });
  });
});
