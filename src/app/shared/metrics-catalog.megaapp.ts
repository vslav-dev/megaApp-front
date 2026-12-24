import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const MEGAAPP_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'megaapp',
  groups: [
    {
      id: 'activity',
      label: { en: 'Activity', ru: 'Активность' },
      metrics: [
        metric('food_diary_entry_created', {
          label: { en: 'Food Entries Created', ru: 'Создано записей еды' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many new food entries were added to the food diary this minute. Each entry is one saved dish or product for a specific day.',
            ru: 'Сколько новых записей о приёме еды было добавлено в дневник питания за эту минуту. Каждая такая запись — это одно сохранённое блюдо или продукт за конкретный день.',
          },
        }),
        metric('food_diary_entry_updated', {
          label: { en: 'Food Entries Updated', ru: 'Изменено записей еды' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many existing food entries were changed this minute, for example the product weight or the product itself in a saved entry.',
            ru: 'Сколько уже существующих записей о приёме еды было изменено за эту минуту — например, поменяли вес продукта или сам продукт в уже сохранённой записи.',
          },
        }),
        metric('food_diary_entry_deleted', {
          label: { en: 'Food Entries Deleted', ru: 'Удалено записей еды' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many food entries were deleted from the food diary this minute.',
            ru: 'Сколько записей о приёме еды было удалено из дневника питания за эту минуту.',
          },
        }),
        metric('food_diary_day_deleted', {
          label: { en: 'Food Days Deleted', ru: 'Удалено дней еды' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a whole food diary day was deleted: all food entries for a specific date at once.',
            ru: 'Сколько раз за эту минуту был полностью удалён целый день дневника питания — все записи о еде за конкретную дату сразу.',
          },
        }),
        metric('food_diary_day_restored', {
          label: { en: 'Food Days Restored', ru: 'Восстановлено дней еды' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a previously deleted food diary day was restored (undoing the deletion of the whole day).',
            ru: 'Сколько раз за эту минуту был восстановлен ранее удалённый день дневника питания (отмена удаления всего дня).',
          },
        }),
        metric('food_body_weight_updated', {
          label: { en: 'Body Weight Updates', ru: 'Обновления веса' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a new body weight value was saved for the user.',
            ru: 'Сколько раз за эту минуту было сохранено новое значение веса тела пользователя.',
          },
        }),
        metric('food_catalogue_entry_created', {
          label: { en: 'Products Created', ru: 'Создано продуктов' },
          color: MetricColor.Cyan600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many new products were added to the product catalog this minute.',
            ru: 'Сколько новых продуктов было добавлено в каталог продуктов за эту минуту.',
          },
        }),
        metric('food_catalogue_entry_updated', {
          label: { en: 'Products Updated', ru: 'Изменено продуктов' },
          color: MetricColor.Cyan600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many existing catalog products were changed this minute, for example their calories or macros were updated.',
            ru: 'Сколько существующих продуктов в каталоге было изменено за эту минуту — например, обновили калорийность или состав КБЖУ.',
          },
        }),
        metric('food_catalogue_entry_deleted', {
          label: { en: 'Products Deleted', ru: 'Удалено продуктов' },
          color: MetricColor.Cyan600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many products were deleted from the product catalog this minute.',
            ru: 'Сколько продуктов было удалено из каталога продуктов за эту минуту.',
          },
        }),
        metric('food_personal_kcal_job_ran', {
          label: { en: 'Personal Kcal Job Runs', ru: 'Запуски задачи персональных ккал' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "Shows that the monthly background job recalculating users' personal product calories and targets ran this minute. It runs on a schedule once a month, on the 1st. A value of 1 means the job started; in other minutes of the month this metric simply does not arrive, which is normal.",
            ru: 'Показывает, что в эту минуту отработала фоновая ежемесячная задача пересчёта личной калорийности продуктов и нормы для пользователей — она запускается по расписанию один раз в месяц, 1-го числа. Значение 1 означает, что задача запустилась; в остальные минуты месяца эта метрика просто не приходит, и это нормально.',
          },
        }),
        metric('backup_job_ran', {
          label: { en: 'Backup Job Runs', ru: 'Запуски задачи бэкапа' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Shows that the daily background database backup job ran this minute. It runs on a schedule once a day. A value of 1 means the job started; at other times of day this metric does not arrive, which is normal.',
            ru: 'Показывает, что в эту минуту отработала фоновая ежедневная задача резервного копирования базы данных — она запускается по расписанию один раз в сутки. Значение 1 означает, что задача запустилась; в остальное время суток эта метрика не приходит, и это нормально.',
          },
        }),
      ],
    },
    {
      id: 'frontend',
      label: { en: 'Web App', ru: 'Веб-приложение' },
      metrics: [
        metric('frontend_errors', {
          label: { en: 'Web App Errors', ru: 'Ошибки веб-приложения' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          chartMode: 'bar',
          description: {
            en: 'How many errors the MegaApp web app reported from browsers this minute: crashes in the interface, failed page loads and unhandled background failures. The same error repeating within 10 seconds is counted once. The minute is when the report reached the server, so errors from an offline device arrive later. No data means no errors. The texts are in the telemetry files on the server, stream "error".',
            ru: 'Сколько ошибок веб-приложение MegaApp прислало из браузеров за эту минуту: сбои интерфейса, неудачные загрузки страниц и необработанные фоновые ошибки. Одинаковая ошибка, повторившаяся в течение 10 секунд, считается один раз. Минута — это время прихода на сервер, поэтому ошибки с устройства без сети появятся позже. Нет данных — ошибок не было. Тексты лежат в файлах телеметрии на сервере, поток «error».',
          },
        }),
      ],
    },
    {
      id: 'offload',
      label: { en: 'Archive Offload', ru: 'Перенос архивов' },
      metrics: [
        metric('offload_files_shipped', {
          label: { en: 'Archives Moved to Disk', ru: 'Архивов перенесено на Диск' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many finished telemetry archives (rotated zips of the ingest sources: telemetry, hh-auto-otclicker, kaleidra) were moved to Yandex.Disk this minute: uploaded, checked by size and hashes, then deleted from the server. Database backups go to the Disk separately and are not counted here.',
            ru: 'Сколько готовых архивов телеметрии (сжатые после ротации zip источников приёма: telemetry, hh-auto-otclicker, kaleidra) за эту минуту перенесено на Яндекс.Диск: загружено, сверено по размеру и хешам и после этого удалено с сервера. Бэкапы базы уходят на Диск отдельно и здесь не считаются.',
          },
        }),
        metric('offload_files_failed', {
          label: { en: 'Archive Move Errors', ru: 'Ошибки переноса архивов' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to move a telemetry archive to Yandex.Disk failed this minute. The file stays on the server and is tried again on the next check (every 10 minutes), so a single error loses nothing. Errors that keep repeating mean Yandex.Disk is unreachable or the access token stopped working. Stopping the service during an upload is not counted.',
            ru: 'Сколько попыток перенести архив телеметрии на Яндекс.Диск за эту минуту закончилось ошибкой. Файл остаётся на сервере, и следующая проверка (раз в 10 минут) попробует снова, так что одиночная ошибка ничего не теряет. Если ошибки повторяются раз за разом — Яндекс.Диск недоступен или перестал работать токен доступа. Остановка сервиса посреди загрузки сюда не считается.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'MegaApp Process', ru: 'Процесс MegaApp' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'MegaApp CPU Avg', ru: 'CPU MegaApp: средн.' },
          color: MetricColor.Red600,
          aggregation: 'avg',
          description: {
            en: "Average share of the server's total CPU power that the megaapp-back process itself used over the minute.",
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс megaapp-back.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'MegaApp CPU Peak', ru: 'CPU MegaApp: пик' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Peak share of server CPU taken by the megaapp-back process in one of the 5-second samples of this minute.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс megaapp-back в одном из 5-секундных замеров этой минуты.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'MegaApp RSS', ru: 'RSS MegaApp' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Current RSS of the megaapp-back process: how much physical memory the service itself holds right now.',
            ru: 'Текущий RSS процесса megaapp-back: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
      ],
    },
  ],
};
