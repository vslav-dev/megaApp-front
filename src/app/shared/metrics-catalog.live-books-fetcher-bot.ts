import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const LIVE_BOOKS_FETCHER_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'live-books-fetcher-bot',
  groups: [
    {
      id: 'discovery',
      label: { en: 'Discovery', ru: 'Discovery' },
      metrics: [
        metric('catalog_markets_total', {
          label: { en: 'Catalog Markets Total', ru: 'Всего рынков в каталоге' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets made it into the catalog after the last successful Discovery cycle, already after dropping markets that look sports-like or dated (catalog_dropped_date_like). This is the list that Sweep then continuously polls for quotes. A sharp drop signals that Gamma returned fewer markets than usual, or the selection itself narrowed.',
            ru: 'Сколько рынков попало в каталог после последнего успешного Discovery-цикла — уже после отсева «похожих на спортивные/датированные» рынков (catalog_dropped_date_like). Именно по этому списку дальше непрерывно крутится Sweep, опрашивающий котировки. Резкая просадка — сигнал, что Gamma отдала меньше рынков, чем обычно, или сама выборка сузилась.',
          },
        }),
        metric('catalog_dropped_date_like', {
          label: { en: 'Catalog Dropped: Date-Like', ru: 'Отброшено каталогом: похожие на дату' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets in this Discovery cycle were filtered out by the "looks like a daily sports or dated market" heuristic (by the event or market slug and the question text); such markets do not get into the final catalog (catalog_markets_total). The same by-design heuristic as discovery_dropped_date_like in spread-capture-bot-v4.',
            ru: 'Сколько рынков в этом Discovery-цикле отфильтровано эвристикой «похоже на ежедневный спортивный/датированный рынок» (по слагу события/рынка и тексту вопроса) — такие рынки в итоговый каталог (catalog_markets_total) не попадают. Та же by-design эвристика, что и в discovery_dropped_date_like у spread-capture-bot-v4.',
          },
        }),
        metric('discovery_duration_ms', {
          label: { en: 'Discovery Duration (ms)', ru: 'Длительность discovery (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds the whole Discovery cycle took, from the first paged request to Gamma to the updated market catalog. Runs once per DISCOVERY_INTERVAL (hourly by default), not on every Sweep. If it grows, check discovery_gamma_ms and discovery_collect_ms separately to see which step slowed down.',
            ru: 'Сколько миллисекунд занял весь Discovery-цикл целиком — от первого постраничного запроса к Gamma до готового обновлённого каталога рынков. Выполняется раз в DISCOVERY_INTERVAL (по умолчанию раз в час), не на каждом Sweep. Если растёт, смотри discovery_gamma_ms и discovery_collect_ms по отдельности, чтобы понять, какой шаг замедлился.',
          },
        }),
        metric('discovery_gamma_ms', {
          label: { en: 'Discovery Gamma Duration (ms)', ru: 'Длительность discovery Gamma (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds all paged requests to the Gamma API (keyset pagination over all active events) took in total in this Discovery cycle. Usually the heaviest step, most often dominating discovery_duration_ms.',
            ru: 'Сколько миллисекунд суммарно заняли все постраничные запросы к Gamma API (keyset-пагинация по всем активным событиям) в этом Discovery-цикле — обычно самый тяжёлый шаг, чаще всего доминирует в discovery_duration_ms.',
          },
        }),
        metric('discovery_collect_ms', {
          label: { en: 'Discovery Collect Duration (ms)', ru: 'Длительность сбора discovery (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds parsing the events received from Gamma and building the final market list (including dropping date-like markets) took in this Discovery cycle.',
            ru: 'Сколько миллисекунд заняли разбор полученных от Gamma событий и построение итогового списка рынков (включая отсев date-like рынков) в этом Discovery-цикле.',
          },
        }),
        metric('catalog_revision', {
          label: { en: 'Catalog Revision', ru: 'Ревизия каталога' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'A growing market catalog revision number: increases by 1 each time a Discovery cycle successfully replaces the catalog. The number itself does not matter, the trend does: if it stops growing between expected Discovery cycles, the catalog is not updating even though the process is formally alive.',
            ru: 'Растущий номер ревизии каталога рынков — увеличивается на 1 при каждой успешной замене каталога очередным Discovery-циклом. Само число не важно, важна динамика: если оно перестало расти между ожидаемыми Discovery-циклами, каталог не обновляется, хотя процесс формально жив.',
          },
        }),
        metric('discovery_errors', {
          label: { en: 'Discovery Errors', ru: 'Ошибки discovery' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a Discovery cycle ended with an error: events could not be fetched from Gamma, or the new catalog could not be applied. Zero means Discovery works fine. On an error the bot keeps sweeping the old catalog, but new markets stop appearing and closed ones stop disappearing on time.',
            ru: 'Сколько раз за эту минуту Discovery-цикл закончился ошибкой — не удалось получить события с Gamma или применить новый каталог. Ноль — Discovery работает исправно. При ошибке бот продолжает Sweep по старому каталогу, но новые рынки перестают появляться, а закрывшиеся — вовремя пропадать.',
          },
        }),
        metric('catalog_recovered_from_previous', {
          label: { en: 'Catalog Recovered From Previous', ru: 'Каталог восстановлен из предыдущего' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'A one-off event: the process started from the saved previous catalog (markets.previous.ndjson) instead of building a new one through Discovery. Should almost never appear: it signals that at the last start the current catalog on disk was corrupted or missing, and the bot fell back to the old copy.',
            ru: 'Разовое событие: старт процесса из сохранённого предыдущего каталога (markets.previous.ndjson) вместо построения нового через Discovery. В норме почти никогда не появляется — сигнализирует, что при последнем старте актуальный каталог на диске оказался повреждён или отсутствовал, и бот подстраховался старой копией.',
          },
        }),
      ],
    },
    {
      id: 'sweep',
      label: { en: 'Sweep', ru: 'Свип' },
      metrics: [
        metric('sweep_duration_ms', {
          label: { en: 'Sweep Duration (ms)', ru: 'Длительность свипа (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds one full Sweep pass took: polling current bid/ask prices for all catalog markets in parallel via CLOB /prices, in batches of a few hundred tokens. Sweep runs without pauses, one pass right after another, so growth of this metric directly means fresh quotes in /v1/spread-candidates update less often.',
            ru: 'Сколько миллисекунд занял один полный проход Sweep — параллельный опрос текущих bid/ask цен по всем рынкам каталога через CLOB /prices, батчами по нескольку сотен токенов. Sweep крутится без пауз: один проход сразу сменяется следующим, поэтому рост этой метрики напрямую означает, что свежие котировки в /v1/spread-candidates обновляются реже.',
          },
        }),
        metric('sweep_markets_total', {
          label: { en: 'Sweep Markets Total', ru: 'Всего рынков в свипе' },
          color: MetricColor.Violet600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets were in the catalog at the moment of this particular Sweep: the same list as catalog_markets_total, but captured when quotes were polled, not at the last Discovery cycle.',
            ru: 'Сколько рынков было в каталоге на момент именно этого Sweep — тот же список, что и catalog_markets_total, но зафиксированный в момент опроса котировок, а не в момент последнего Discovery-цикла.',
          },
        }),
        metric('sweep_valid_quotes', {
          label: { en: 'Sweep Valid Quotes', ru: 'Валидные котировки свипа' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many quotes from this Sweep were valid: at least one side (bid or ask) with a correct price. If noticeably below sweep_markets_total, the exchange returned no price for a significant part of the markets in this pass.',
            ru: 'Сколько котировок из этого Sweep оказались валидными — хотя бы одна сторона (bid или ask) с корректной ценой. Если заметно меньше sweep_markets_total, значит по значительной части рынков биржа не вернула цену в этом конкретном проходе.',
          },
        }),
        metric('quote_generation', {
          label: { en: 'Quote Generation', ru: 'Генерация котировок' },
          color: MetricColor.Violet600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'A monotonically growing quote snapshot number: increases by 1 when the result of each successful Sweep is published. If it stops growing, the Sweep loop has stalled, while API consumers (/v1/spread-candidates, for example spread-capture-bot-v4) keep getting the same, ever staler snapshot.',
            ru: 'Монотонно растущий номер снепшота котировок — увеличивается на 1 при публикации результата каждого успешного Sweep. Если перестал расти, Sweep-цикл встал, а потребители API (/v1/spread-candidates — например, spread-capture-bot-v4) продолжают получать один и тот же, всё более устаревший снепшот.',
          },
        }),
        metric('sweeps_completed', {
          label: { en: 'Sweeps Completed', ru: 'Завершённые свипы' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many Sweep passes completed successfully this minute: all request batches to CLOB finished and the quote snapshot was published. Sweep runs without pauses, so there are usually several per minute.',
            ru: 'Сколько Sweep-проходов за эту минуту завершились успешно — все батчи запросов к CLOB отработали, снепшот котировок опубликован. Sweep крутится без пауз, поэтому за одну минуту их обычно несколько.',
          },
        }),
        metric('sweeps_failed', {
          label: { en: 'Sweeps Failed', ru: 'Неудачные свипы' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many Sweep passes failed to complete this minute: a CLOB request error or an incomplete result (not all batches or not all catalog markets returned a quote). Zero means all passes of this minute went normally.',
            ru: 'Сколько Sweep-проходов за эту минуту не удалось завершить — ошибка запроса к CLOB или неполный результат (не все батчи или не все рынки каталога вернули котировку). Ноль — все проходы этой минуты прошли штатно.',
          },
        }),
        metric('sweep_requests', {
          label: { en: 'Sweep Requests', ru: 'Запросы свипа' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many HTTP requests to CLOB /prices the bot made this minute as part of Sweep (in token batches). Grows with the catalog size and with the Sweep frequency.',
            ru: 'Сколько HTTP-запросов к CLOB /prices бот выполнил за эту минуту в рамках Sweep (по батчам токенов). Растёт вместе с размером каталога и с частотой самих Sweep-проходов.',
          },
        }),
        metric('sweep_retries', {
          label: { en: 'Sweep Retries', ru: 'Повторы свипа' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many of the sweep_requests had to be retried because of a network error or an exchange 5xx/429 response. Zero means all requests succeeded on the first try.',
            ru: 'Сколько из запросов sweep_requests пришлось повторить из-за сетевой ошибки или ответа биржи 5xx/429. Ноль — все запросы прошли с первой попытки.',
          },
        }),
        metric('sweep_rate_limited', {
          label: { en: 'Sweep Rate Limited', ru: 'Свип: лимит запросов' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many requests to CLOB got a 429 response (exchange rate limit exceeded) this minute. Differs from sweep_retries in that the retry reason here is specifically the rate limit, not any network problem.',
            ru: 'Сколько запросов к CLOB получили ответ 429 (превышен лимит запросов биржи) за эту минуту. Отличается от sweep_retries тем, что здесь причина повтора — конкретно рейт-лимит, а не любая сетевая проблема.',
          },
        }),
      ],
    },
    {
      id: 'process-health',
      label: { en: 'Process Health', ru: 'Здоровье процесса' },
      metrics: [
        metric('heap_alloc_bytes', {
          label: { en: 'Heap Allocated', ru: 'Выделено в куче' },
          color: MetricColor.Cyan600,
          unit: 'bytes',
          aggregation: 'max',
          description: {
            en: 'How many bytes of memory are in use in the process heap (Go runtime.MemStats.Alloc) when the metric is taken. A canary for memory leaks: steady growth without a plateau is a bad sign, normal ups and downs from the garbage collector are fine.',
            ru: 'Сколько байт памяти занято в heap процесса (Go runtime.MemStats.Alloc) на момент снятия метрики. Канарейка на утечки памяти: устойчивый рост без выхода на плато — плохой знак, обычные колебания вверх-вниз от работы сборщика мусора — норма.',
          },
        }),
        metric('goroutines', {
          label: { en: 'Goroutines', ru: 'Горутины' },
          color: MetricColor.Cyan600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many goroutines are active in the process right now. A canary for goroutine leaks, for example stuck Sweep workers that never finished and keep piling up. Steady growth without stabilizing signals a problem, not normal operation.',
            ru: 'Сколько горутин сейчас активно в процессе. Канарейка на утечки горутин — например, зависшие воркеры Sweep, которые не завершились и продолжают копиться. Устойчивый рост без стабилизации — сигнал проблемы, не нормальная работа.',
          },
        }),
      ],
    },
    {
      id: 'archive',
      label: { en: 'Archive', ru: 'Архив' },
      metrics: [
        metric('archive_publish_duration_ms', {
          label: { en: 'Archive Publish Duration (ms)', ru: 'Длительность публикации архива (мс)' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds publishing the next hourly archive took: writing the per-minute and hourly parquet files with the manifest to disk. Fires once an hour, when the current hourly buffer of collected quotes is closed.',
            ru: 'Сколько миллисекунд заняла публикация очередного часового архива — запись поминутного и почасового parquet-файлов вместе с манифестом на диск. Срабатывает раз в час, при закрытии текущего часового буфера накопленных котировок.',
          },
        }),
        metric('archive_minute_rows', {
          label: { en: 'Archive Minute Rows', ru: 'Строки минутного архива' },
          color: MetricColor.Pink600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many per-minute quote rows went into the hourly parquet archive just published.',
            ru: 'Сколько строк поминутных котировок попало в только что опубликованный часовой parquet-архив.',
          },
        }),
        metric('archive_hour_rows', {
          label: { en: 'Archive Hour Rows', ru: 'Строки часового архива' },
          color: MetricColor.Pink600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many hourly OHLC bar rows (open/high/low/close for bid and ask over the hour) went into the hourly archive just published.',
            ru: 'Сколько строк часовых OHLC-баров (open/high/low/close по bid и ask за час) попало в только что опубликованный часовой архив.',
          },
        }),
        metric('archive_publish_errors', {
          label: { en: 'Archive Publish Errors', ru: 'Ошибки публикации архива' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times publishing the hourly archive ended with an error. Such an error is currently fatal for the whole process (the entire Run() exits), so the counter hints at the cause of a crash before you have to dig into the server logs.',
            ru: 'Сколько раз публикация часового архива закончилась ошибкой. Такая ошибка сейчас фатальна для всего процесса — весь Run() завершается — так что счётчик подсказывает причину падения ещё до того, как придётся лезть в логи сервера.',
          },
        }),
        metric('offload_files_shipped', {
          label: { en: 'Archive Files Moved to Disk', ru: 'Файлов архива перенесено на Диск' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many daily archive files went to Yandex.Disk this minute and were checked by size and hashes there: the day manifest (copied, it stays on the server) and the per-minute and hourly parquet files (deleted from the server after the check). Normally three right after the day is assembled, around 00:00–00:35 UTC.',
            ru: 'Сколько файлов дневного архива за эту минуту ушло на Яндекс.Диск и прошло там сверку по размеру и хешам: манифест дня (копируется, остаётся на сервере) и поминутный и часовой parquet (после сверки удаляются с сервера). Обычно три сразу после сборки дня, около 00:00–00:35 UTC.',
          },
        }),
        metric('offload_files_failed', {
          label: { en: 'Archive Move Errors', ru: 'Ошибки переноса архива' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to move a daily archive file to Yandex.Disk failed this minute. The parquet files of a day wait until its manifest is on the Disk. The file stays on the server and is tried again on the next check (every 10 minutes), so a single error loses nothing. Errors that keep repeating mean Yandex.Disk is unreachable or the access token stopped working. Stopping the service during an upload is not counted.',
            ru: 'Сколько попыток перенести файл дневного архива на Яндекс.Диск за эту минуту закончилось ошибкой. Parquet дня ждут, пока на Диске не окажется его манифест. Файл остаётся на сервере, и следующая проверка (раз в 10 минут) попробует снова, так что одиночная ошибка ничего не теряет. Если ошибки повторяются раз за разом — Яндекс.Диск недоступен или перестал работать токен доступа. Остановка сервиса посреди загрузки сюда не считается.',
          },
        }),
      ],
    },
    {
      id: 'candidate-server',
      label: { en: 'Candidate Server', ru: 'Сервер кандидатов' },
      metrics: [
        metric('candidate_requests_total', {
          label: { en: 'Candidate Requests', ru: 'Запросы кандидатов' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many requests to /v1/spread-candidates the bot's HTTP server received this minute in total, from other bots (for example spread-capture-bot-v4) that need current quotes for the market catalog.",
            ru: 'Сколько всего запросов на /v1/spread-candidates получил HTTP-сервер бота за эту минуту — от других ботов (например, spread-capture-bot-v4), которым нужны текущие котировки по каталогу рынков.',
          },
        }),
        metric('candidate_requests_stale_snapshot', {
          label: { en: 'Candidate Requests: Stale Snapshot', ru: 'Запросы кандидатов: устаревший снапшот' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many requests got a 503 response because the last quote snapshot is stale (older than CANDIDATE_MAX_AGE) or does not exist yet. The most critical signal in this group: if it grows, consumers (V4 and other bots) get no fresh candidates from this service at all.',
            ru: 'Сколько запросов получили ответ 503, потому что последний снепшот котировок устарел (старше CANDIDATE_MAX_AGE) или его ещё вообще нет. Самый критичный сигнал в этой группе: если растёт, потребители (V4 и другие боты) вообще не получают свежих кандидатов через этот сервис.',
          },
        }),
        metric('candidate_requests_invalid', {
          label: { en: 'Candidate Requests: Invalid', ru: 'Запросы кандидатов: невалидные' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many requests got a 400 response because of an invalid request body: the candidate profile failed to decode or validate. A sign of a protocol mismatch between the client version and this service.',
            ru: 'Сколько запросов получили ответ 400 из-за невалидного тела запроса — профиль кандидата не прошёл декодирование или проверку. Признак рассинхрона протокола между версией клиента и этого сервиса.',
          },
        }),
      ],
    },
    {
      id: 'startup',
      label: { en: 'Startup', ru: 'Запуск' },
      metrics: [
        metric('catalog_startup_source', {
          label: { en: 'Catalog Startup Source', ru: 'Источник каталога при запуске' },
          color: MetricColor.Default,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Where the market catalog came from at the last process start: 1 means the saved catalog from disk was used, 0 means a full Discovery cycle "from scratch" was needed. Written once at start, then the value simply repeats as a regular gauge; it shows whether the last restart was "cold" or "warm".',
            ru: 'Откуда взялся каталог рынков при последнем старте процесса: 1 — использован сохранённый каталог с диска, 0 — потребовался полный Discovery-цикл «с нуля». Пишется один раз при старте, дальше значение просто повторяется как обычный gauge — по нему видно, был ли последний рестарт «холодным» или «тёплым».',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'A technical liveness mark: the metrics exporter automatically puts 1 into every minute snapshot, whatever happened that minute. Confirms that the process is alive and built the snapshot; says nothing about Discovery, Sweep or Archive individually.',
            ru: 'Техническая отметка живости процесса — экспортёр метрик автоматически проставляет 1 в каждый минутный снепшот, независимо от того, что происходило в этой минуте. Подтверждает, что процесс жив и успешно сформировал снепшот; ничего не говорит о состоянии Discovery, Sweep или Archive по отдельности.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Bot Process', ru: 'Процесс бота' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Bot CPU Avg', ru: 'CPU бота: средн.' },
          color: MetricColor.Red600,
          aggregation: 'avg',
          description: {
            en: "Average share of the server's total CPU power that the bot process itself used over the minute.",
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс бота.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Bot CPU Peak', ru: 'CPU бота: пик' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Peak share of server CPU taken by the bot process in one of the 5-second samples of this minute.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс бота в одном из 5-секундных замеров этой минуты.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Bot RSS', ru: 'RSS бота' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Current RSS of the bot process: how much physical memory the service itself holds right now.',
            ru: 'Текущий RSS процесса бота: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
      ],
    },
  ],
};
