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
      label: { en: 'Sweeps', ru: 'Свипы' },
      metrics: [
        metric('kalshi_scan_sweeps', {
          label: { en: 'Sweeps', ru: 'Свипы' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many catalog sweeps per minute completed and were published to the bot.',
            ru: 'Сколько обходов каталога за минуту завершились и опубликованы боту.',
          },
        }),
        metric('kalshi_scan_sweep_errors', {
          label: { en: 'Sweep Errors', ru: 'Ошибки свипов' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sweeps per minute failed (catalog read error). The bot keeps the previous sweep, which grows stale; the log shows sweep_failed.',
            ru: 'Сколько обходов за минуту сорвались (ошибка чтения каталога). Бот получает прежний обход, он стареет; в логе sweep_failed.',
          },
        }),
        metric('kalshi_scan_sweeps_paused', {
          label: { en: 'Sweeps Paused', ru: 'Свипы на паузе' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many 15-second waits per minute: the Polymarket fetcher's discovery is running on the server, and the scanner yields CPU and network to it. Up to 4 per minute is normal during discovery.",
            ru: 'Сколько 15-секундных ожиданий за минуту: на сервере идёт discovery Polymarket-фетчера, сканер уступает ему CPU и сеть. До 4 в минуту — норма во время discovery.',
          },
        }),
        metric('kalshi_scan_sweeps_rejected', {
          label: { en: 'Sweeps Rejected', ru: 'Отклонённые свипы' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many sweeps per minute were held back: fewer than 80% of the previous sweep's markets (a suspected incomplete response). Held back at most 3 times in a row, then the sweep is accepted. The log shows catalog_shrink_suspect.",
            ru: 'Сколько обходов за минуту придержано: рынков меньше 80% от прошлого обхода (подозрение на неполный ответ). Придерживается не больше 3 раз подряд, потом обход принимается. В логе catalog_shrink_suspect.',
          },
        }),
        metric('kalshi_scan_sweep_duration_ms', {
          label: { en: 'Sweep Duration (ms)', ru: 'Длительность свипа (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Duration of the last successful catalog sweep: reading all open markets.',
            ru: 'Длительность последнего успешного обхода каталога: чтение всех открытых рынков.',
          },
        }),
        metric('kalshi_scan_sweep_markets', {
          label: { en: 'Sweep Markets', ru: 'Рынки в свипе' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets are in the last published sweep.',
            ru: 'Сколько рынков в последнем опубликованном обходе.',
          },
        }),
        metric('kalshi_scan_sweep_requests', {
          label: { en: 'Sweep Requests', ru: 'Запросы свипа' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many REST requests (catalog pages) the last sweep took.',
            ru: 'Сколько REST-запросов (страниц каталога) занял последний обход.',
          },
        }),
        metric('kalshi_scan_sweep_skipped', {
          label: { en: 'Sweep Skipped Markets', ru: 'Пропущенные рынки свипа' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many markets of the last sweep were skipped because of unparsable fields. Normally zero; otherwise the API format has changed. Hour and day views show the peak.',
            ru: 'Сколько рынков последнего обхода пропущено из-за неразборчивых полей. Норма — ноль; иначе изменился формат API. В часе и дне — пик.',
          },
        }),
      ],
    },
    {
      id: 'archive',
      label: { en: 'Archive', ru: 'Архив' },
      metrics: [
        metric('kalshi_scan_archive_rows', {
          label: { en: 'Archive Rows', ru: 'Строки архива' },
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many rows (markets) were written to the sweep archive per minute.',
            ru: 'Сколько строк (рынков) записано в архив обходов за минуту.',
          },
        }),
        metric('kalshi_scan_archive_errors', {
          label: { en: 'Archive Errors', ru: 'Ошибки архива' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sweep writes to the archive failed per minute. The sweep is still handed to the bot.',
            ru: 'Сколько записей обхода в архив за минуту не удались. Обход боту всё равно отдаётся.',
          },
        }),
        metric('kalshi_scan_disk_free_gb', {
          label: { en: 'Disk Free (GB)', ru: 'Свободно на диске (ГБ)' },
          color: MetricColor.Green600,
          aggregation: 'last',
          description: {
            en: 'Free space in GiB on the archive disk after the last sweep. Below 1 GiB the log shows disk_low.',
            ru: 'Свободное место в ГиБ на диске с архивом после последнего обхода. Меньше 1 ГиБ — в логе disk_low.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [...KALSHI_PULSE_METRICS],
    },
    KALSHI_API_METRICS_GROUP,
    KALSHI_PROCESS_METRICS_GROUP,
  ],
};
