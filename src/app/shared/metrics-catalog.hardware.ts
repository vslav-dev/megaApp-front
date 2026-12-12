import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const HARDWARE_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'hardware:',
  groups: [
    {
      id: 'cpu',
      label: { en: 'CPU and Load', ru: 'CPU и нагрузка' },
      metrics: [
        metric('cpu_busy_ratio_avg', {
          label: { en: 'CPU Busy Avg', ru: 'Загрузка CPU: средн.' },
          color: MetricColor.Red600,
          aggregation: 'avg',
          description: {
            en: 'Average share of CPU actually busy with useful work this minute. 0% means almost fully idle, 100% means all cores were loaded almost without pauses.',
            ru: 'Средняя доля CPU, реально занятая полезной работой за эту минуту. 0% означает почти полный простой, 100% — все ядра были забиты работой почти без пауз.',
          },
        }),
        metric('cpu_busy_ratio_max', {
          label: { en: 'CPU Busy Peak', ru: 'Загрузка CPU: пик' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Peak share of busy CPU among the 5-second samples within the minute. Shows short spikes that the average may have smoothed out.',
            ru: 'Пиковая доля занятого CPU среди 5-секундных замеров внутри минуты. Показывает короткие всплески, которые могли сгладиться в среднем значении.',
          },
        }),
        metric('cpu_iowait_ratio_avg', {
          label: { en: 'CPU IOwait Avg', ru: 'CPU IOwait: средн.' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Average share of time the CPU waited for disk I/O to complete. Growth usually means the bottleneck is the disk or network storage, not computation.',
            ru: 'Средняя доля времени, когда CPU ждал завершения дискового ввода-вывода. Рост обычно означает, что упираемся не в вычисления, а в диск или сеть хранения.',
          },
        }),
        metric('cpu_iowait_ratio_max', {
          label: { en: 'CPU IOwait Peak', ru: 'CPU IOwait: пик' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          description: {
            en: 'Peak share of disk waiting within the minute. Useful for short but noticeable I/O spikes.',
            ru: 'Пиковая доля ожидания диска внутри минуты. Полезно для коротких, но заметных IO-всплесков.',
          },
        }),
        metric('cpu_steal_ratio_avg', {
          label: { en: 'CPU Steal Avg', ru: 'CPU Steal: средн.' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Average share of time the hypervisor took from this VM for other neighbors on the physical host. An important metric for a VPS specifically.',
            ru: 'Средняя доля времени, которую гипервизор забрал у этой VM в пользу других соседей по физическому хосту. Важная метрика именно для VPS.',
          },
        }),
        metric('cpu_steal_ratio_max', {
          label: { en: 'CPU Steal Peak', ru: 'CPU Steal: пик' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Peak steal value within the minute. If it jumps, the problem may be the neighbors on the host, not the application itself.',
            ru: 'Пиковое значение steal внутри минуты. Если скачет, проблема может быть в соседях по хосту, а не в самом приложении.',
          },
        }),
        metric('load1', {
          label: { en: 'Load 1m', ru: 'Load 1м' },
          color: MetricColor.Cyan600,
          unit: 'count',
          aggregation: 'avg',
          description: {
            en: 'System load average over 1 minute. A value already smoothed by the kernel, not an instant peak.',
            ru: 'Системный load average за 1 минуту. Это уже сглаженное ядром значение, не моментный пик.',
          },
        }),
        metric('load5', {
          label: { en: 'Load 5m', ru: 'Load 5м' },
          color: MetricColor.Teal700,
          unit: 'count',
          aggregation: 'avg',
          description: {
            en: 'System load average over 5 minutes. Shows a sustained trend well, not a short spike.',
            ru: 'Системный load average за 5 минут. Хорошо показывает устойчивую тенденцию, а не короткий всплеск.',
          },
        }),
        metric('load15', {
          label: { en: 'Load 15m', ru: 'Load 15м' },
          color: MetricColor.Teal500,
          unit: 'count',
          aggregation: 'avg',
          description: {
            en: 'System load average over 15 minutes. The most inert line, useful as the general load background.',
            ru: 'Системный load average за 15 минут. Самая инертная линия, полезна для общего фона нагрузки.',
          },
        }),
      ],
    },
    {
      id: 'memory',
      label: { en: 'Memory', ru: 'Память' },
      metrics: [
        metric('memory_used_ratio', {
          label: { en: 'Memory Used Ratio', ru: 'Доля занятой памяти' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Share of memory actually in use, computed via MemAvailable rather than MemFree, so there is no false alarm because of the Linux page cache.',
            ru: 'Доля реально занятой памяти, посчитанная через MemAvailable, а не через MemFree. То есть без ложной паники из-за page cache Linux.',
          },
        }),
        metric('memory_available_bytes', {
          label: { en: 'Memory Available', ru: 'Свободная память' },
          color: MetricColor.Green600,
          aggregation: 'avg',
          description: {
            en: 'How much memory the system can still give to applications without serious pressure. More useful than plain free memory.',
            ru: 'Сколько памяти система ещё может отдать приложениям без серьёзного давления. Это полезнее, чем просто free memory.',
          },
        }),
        metric('memory_total_bytes', {
          label: { en: 'Memory Total', ru: 'Всего памяти' },
          color: MetricColor.Lime600,
          aggregation: 'avg',
          description: { en: 'Total RAM the system sees.', ru: 'Общий объём RAM, который видит система.' },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Flatline RSS', ru: 'RSS Flatline' },
          color: MetricColor.Lime500,
          aggregation: 'avg',
          description: {
            en: 'Current RSS of the Flatline process: how much physical memory the service itself holds right now.',
            ru: 'Текущий RSS процесса Flatline: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
      ],
    },
    {
      id: 'disk',
      label: { en: 'Disk', ru: 'Диск' },
      metrics: [
        metric('disk_free_bytes', {
          label: { en: 'Disk Free', ru: 'Свободно на диске' },
          color: MetricColor.Amber500,
          aggregation: 'avg',
          description: {
            en: "How much free space is left on the server's root disk, in bytes.",
            ru: 'Сколько свободного места осталось на корневом диске сервера, в байтах.',
          },
        }),
        metric('disk_used_bytes', {
          label: { en: 'Disk Used', ru: 'Занято на диске' },
          color: MetricColor.Amber700,
          aggregation: 'avg',
          description: {
            en: "How much space is used on the server's root disk, in bytes.",
            ru: 'Сколько места занято на корневом диске сервера, в байтах.',
          },
        }),
        metric('disk_free_ratio', {
          label: { en: 'Disk Free Ratio', ru: 'Доля свободного диска' },
          color: MetricColor.Amber400,
          aggregation: 'avg',
          description: {
            en: "Share of free space on the server's root disk.",
            ru: 'Доля свободного места на корневом диске сервера.',
          },
        }),
        metric('disk_used_ratio', {
          label: { en: 'Disk Used Ratio', ru: 'Доля занятого диска' },
          color: MetricColor.Amber600,
          aggregation: 'avg',
          description: {
            en: "Share of used space on the server's root disk. If it grows toward 100%, real write and update failures will start soon.",
            ru: 'Доля занятого места на корневом диске сервера. Если растёт к 100%, скоро начнутся реальные сбои записи и обновлений.',
          },
        }),
        metric('uptime_seconds', {
          label: { en: 'Uptime', ru: 'Аптайм' },
          color: MetricColor.Slate500,
          unit: 'humanDuration',
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many seconds since the server last rebooted. A drop almost always means a reboot, a VM redeploy or an emergency restart of the node.',
            ru: 'Сколько секунд сервер не перезагружался. Сброс вниз почти всегда означает reboot, redeploy VM или аварийный restart узла.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Flatline Process', ru: 'Процесс Flatline' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Flatline CPU Avg', ru: 'CPU Flatline: средн.' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          description: {
            en: "Average share of the server's total CPU power that the Flatline process itself used over the minute.",
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс Flatline.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Flatline CPU Peak', ru: 'CPU Flatline: пик' },
          color: MetricColor.Pink500,
          aggregation: 'max',
          description: {
            en: 'Peak share of server CPU taken by the Flatline process in one of the 5-second samples of this minute.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс Flatline в одном из 5-секундных замеров этой минуты.',
          },
        }),
      ],
    },
  ],
};
