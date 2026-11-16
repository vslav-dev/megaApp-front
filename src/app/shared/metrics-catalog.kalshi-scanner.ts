import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';
import {
  KALSHI_API_METRICS_GROUP,
  KALSHI_PROCESS_METRICS_GROUP,
  KALSHI_PULSE_METRICS,
} from '@app/shared/metrics-catalog-kalshi-api';

// Сканер каталога Kalshi: обходит все открытые рынки, отдаёт кандидатов боту spread-capture-bot-v4k
// и пишет архив обходов. Собственные метрики — с префиксом kalshi_scan_.
export const KALSHI_SCANNER_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'kalshi-scanner',
  groups: [
    {
      id: 'sweeps',
      label: 'Sweeps',
      metrics: [
        metric('kalshi_scan_sweeps', {
          label: 'Sweeps',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько обходов каталога за минуту завершились и опубликованы боту.',
        }),
        metric('kalshi_scan_sweep_errors', {
          label: 'Sweep Errors',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько обходов за минуту сорвались (ошибка чтения каталога). Бот получает прежний обход, он стареет; в логе sweep_failed.',
        }),
        metric('kalshi_scan_sweeps_paused', {
          label: 'Sweeps Paused',
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько 15-секундных ожиданий за минуту: на сервере идёт discovery Polymarket-фетчера, сканер уступает ему CPU и сеть. До 4 в минуту — норма во время discovery.',
        }),
        metric('kalshi_scan_sweeps_rejected', {
          label: 'Sweeps Rejected',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько обходов за минуту придержано: рынков меньше 80% от прошлого обхода (подозрение на неполный ответ). Придерживается не больше 3 раз подряд, потом обход принимается. В логе catalog_shrink_suspect.',
        }),
        metric('kalshi_scan_sweep_duration_ms', {
          label: 'Sweep Duration (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: 'Длительность последнего успешного обхода каталога: чтение всех открытых рынков.',
        }),
        metric('kalshi_scan_sweep_markets', {
          label: 'Sweep Markets',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько рынков в последнем опубликованном обходе.',
        }),
        metric('kalshi_scan_sweep_requests', {
          label: 'Sweep Requests',
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько REST-запросов (страниц каталога) занял последний обход.',
        }),
        metric('kalshi_scan_sweep_skipped', {
          label: 'Sweep Skipped Markets',
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description:
            'Сколько рынков последнего обхода пропущено из-за неразборчивых полей. Норма — ноль; иначе изменился формат API. В часе и дне — пик.',
        }),
      ],
    },
    {
      id: 'archive',
      label: 'Archive',
      metrics: [
        metric('kalshi_scan_archive_rows', {
          label: 'Archive Rows',
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько строк (рынков) записано в архив обходов за минуту.',
        }),
        metric('kalshi_scan_archive_errors', {
          label: 'Archive Errors',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько записей обхода в архив за минуту не удались. Обход боту всё равно отдаётся.',
        }),
        metric('kalshi_scan_disk_free_gb', {
          label: 'Disk Free (GB)',
          color: MetricColor.Green600,
          aggregation: 'last',
          description:
            'Свободное место в ГиБ на диске с архивом после последнего обхода. Меньше 1 ГиБ — в логе disk_low.',
        }),
      ],
    },
    {
      id: 'pulse',
      label: 'Pulse',
      metrics: [...KALSHI_PULSE_METRICS],
    },
    KALSHI_API_METRICS_GROUP,
    KALSHI_PROCESS_METRICS_GROUP,
  ],
};
