import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const MEGAAPP_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'megaapp',
  groups: [
    {
      id: 'activity',
      label: { en: 'Activity', ru: 'Activity' },
      metrics: [
        metric('food_diary_entry_created', {
          label: { en: 'Food Entries Created', ru: 'Food Entries Created' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько новых записей о приёме еды было добавлено в дневник питания за эту минуту. Каждая такая запись — это одно сохранённое блюдо или продукт за конкретный день.',
            ru: 'Сколько новых записей о приёме еды было добавлено в дневник питания за эту минуту. Каждая такая запись — это одно сохранённое блюдо или продукт за конкретный день.',
          },
        }),
        metric('food_diary_entry_updated', {
          label: { en: 'Food Entries Updated', ru: 'Food Entries Updated' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько уже существующих записей о приёме еды было изменено за эту минуту — например, поменяли вес продукта или сам продукт в уже сохранённой записи.',
            ru: 'Сколько уже существующих записей о приёме еды было изменено за эту минуту — например, поменяли вес продукта или сам продукт в уже сохранённой записи.',
          },
        }),
        metric('food_diary_entry_deleted', {
          label: { en: 'Food Entries Deleted', ru: 'Food Entries Deleted' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько записей о приёме еды было удалено из дневника питания за эту минуту.',
            ru: 'Сколько записей о приёме еды было удалено из дневника питания за эту минуту.',
          },
        }),
        metric('food_diary_day_deleted', {
          label: { en: 'Food Days Deleted', ru: 'Food Days Deleted' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту был полностью удалён целый день дневника питания — все записи о еде за конкретную дату сразу.',
            ru: 'Сколько раз за эту минуту был полностью удалён целый день дневника питания — все записи о еде за конкретную дату сразу.',
          },
        }),
        metric('food_diary_day_restored', {
          label: { en: 'Food Days Restored', ru: 'Food Days Restored' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту был восстановлен ранее удалённый день дневника питания (отмена удаления всего дня).',
            ru: 'Сколько раз за эту минуту был восстановлен ранее удалённый день дневника питания (отмена удаления всего дня).',
          },
        }),
        metric('food_body_weight_updated', {
          label: { en: 'Body Weight Updates', ru: 'Body Weight Updates' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту было сохранено новое значение веса тела пользователя.',
            ru: 'Сколько раз за эту минуту было сохранено новое значение веса тела пользователя.',
          },
        }),
        metric('food_catalogue_entry_created', {
          label: { en: 'Products Created', ru: 'Products Created' },
          color: MetricColor.Cyan600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько новых продуктов было добавлено в каталог продуктов за эту минуту.',
            ru: 'Сколько новых продуктов было добавлено в каталог продуктов за эту минуту.',
          },
        }),
        metric('food_catalogue_entry_updated', {
          label: { en: 'Products Updated', ru: 'Products Updated' },
          color: MetricColor.Cyan600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько существующих продуктов в каталоге было изменено за эту минуту — например, обновили калорийность или состав КБЖУ.',
            ru: 'Сколько существующих продуктов в каталоге было изменено за эту минуту — например, обновили калорийность или состав КБЖУ.',
          },
        }),
        metric('food_catalogue_entry_deleted', {
          label: { en: 'Products Deleted', ru: 'Products Deleted' },
          color: MetricColor.Cyan600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько продуктов было удалено из каталога продуктов за эту минуту.',
            ru: 'Сколько продуктов было удалено из каталога продуктов за эту минуту.',
          },
        }),
        metric('food_personal_kcal_job_ran', {
          label: { en: 'Personal Kcal Job Runs', ru: 'Personal Kcal Job Runs' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Показывает, что в эту минуту отработала фоновая ежемесячная задача пересчёта личной калорийности продуктов и нормы для пользователей — она запускается по расписанию один раз в месяц, 1-го числа. Значение 1 означает, что задача запустилась; в остальные минуты месяца эта метрика просто не приходит, и это нормально.',
            ru: 'Показывает, что в эту минуту отработала фоновая ежемесячная задача пересчёта личной калорийности продуктов и нормы для пользователей — она запускается по расписанию один раз в месяц, 1-го числа. Значение 1 означает, что задача запустилась; в остальные минуты месяца эта метрика просто не приходит, и это нормально.',
          },
        }),
        metric('backup_job_ran', {
          label: { en: 'Backup Job Runs', ru: 'Backup Job Runs' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Показывает, что в эту минуту отработала фоновая ежедневная задача резервного копирования базы данных — она запускается по расписанию один раз в сутки. Значение 1 означает, что задача запустилась; в остальное время суток эта метрика не приходит, и это нормально.',
            ru: 'Показывает, что в эту минуту отработала фоновая ежедневная задача резервного копирования базы данных — она запускается по расписанию один раз в сутки. Значение 1 означает, что задача запустилась; в остальное время суток эта метрика не приходит, и это нормально.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'MegaApp Process', ru: 'MegaApp Process' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'MegaApp CPU Avg', ru: 'MegaApp CPU Avg' },
          color: MetricColor.Red600,
          aggregation: 'avg',
          description: {
            en: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс megaapp-back.',
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс megaapp-back.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'MegaApp CPU Peak', ru: 'MegaApp CPU Peak' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Пиковая доля CPU сервера, которую занимал процесс megaapp-back в одном из 5-секундных замеров этой минуты.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс megaapp-back в одном из 5-секундных замеров этой минуты.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'MegaApp RSS', ru: 'MegaApp RSS' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Текущий RSS процесса megaapp-back: сколько физической памяти реально держит сам сервис прямо сейчас.',
            ru: 'Текущий RSS процесса megaapp-back: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
      ],
    },
  ],
};
