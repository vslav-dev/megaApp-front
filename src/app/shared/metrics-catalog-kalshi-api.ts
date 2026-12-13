import { MetricColor } from '@app/shared/metric-colors';
import { MetricConfig, metric, MetricsGroupDefinition } from '@app/shared/metrics-catalog-metric';

// Общее для сервисов Kalshi (spread-capture-bot-v4k и kalshi-scanner): REST-клиент шлёт одни и те же
// имена kalshi_api_*, коллектор и экспортёр — служебные метрики, сэмплер — метрики процесса.
export const KALSHI_API_METRICS_GROUP: MetricsGroupDefinition = {
  id: 'kalshi-api',
  label: { en: 'Kalshi API', ru: 'Kalshi API' },
  metrics: [
    metric('kalshi_api_requests', {
      label: { en: 'API Requests', ru: 'Запросы API' },
      color: MetricColor.Blue600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'How many REST requests to Kalshi the process made per minute, including failed and canceled ones. For the bot it grows with reading books and writing orders; for the scanner, with catalog sweeps. A drop to zero with a live heartbeat means the process is silent.',
        ru: 'Сколько REST-запросов к Kalshi сделал процесс за минуту, включая неудачные и отменённые. У бота растёт вместе с чтением книг и записью ордеров, у сканера — с обходами каталога. Падение до нуля при живом heartbeat — процесс молчит.',
      },
    }),
    metric('kalshi_api_requests_read', {
      label: { en: 'API Requests: Read', ru: 'Запросы API: чтение' },
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: "Requests from the read bucket (books, catalog, orders, positions). Part of kalshi_api_requests. Limited by the account's read token bucket.",
        ru: 'Запросы из бакета чтения (книги, каталог, ордера, позиции). Часть kalshi_api_requests. Упирается в токен-бакет чтения аккаунта.',
      },
    }),
    metric('kalshi_api_requests_write', {
      label: { en: 'API Requests: Write', ru: 'Запросы API: запись' },
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Requests from the write bucket (creating, amending, canceling orders). Part of kalshi_api_requests. Always zero for the scanner; zero is normal for the bot in dry run and when there is nothing to change.',
        ru: 'Запросы из бакета записи (создание, amend, отмена ордеров). Часть kalshi_api_requests. У сканера всегда ноль; у бота ноль нормален в dry-run и когда менять нечего.',
      },
    }),
    metric('kalshi_api_requests_balance', {
      label: { en: 'API Requests: Balance', ru: 'Запросы API: баланс' },
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Balance requests: a separate bucket at Kalshi (1 per second on base tiers). Part of kalshi_api_requests.',
        ru: 'Запросы баланса — отдельный бакет у Kalshi (1 в секунду на базовых тирах). Часть kalshi_api_requests.',
      },
    }),
    metric('kalshi_api_canceled', {
      label: { en: 'API Canceled', ru: 'API: отменено' },
      color: MetricColor.Slate500,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Requests the process itself abandoned: a shutdown or its own context timeout. Not exchange errors, and not included in the error counters. A spike outside a restart means the process is cutting off its own requests.',
        ru: 'Запросы, от которых отказался сам процесс: остановка или собственный таймаут контекста. Не ошибки биржи и не входят в счётчики ошибок. Всплеск вне рестарта — процесс сам обрывает запросы.',
      },
    }),
    metric('kalshi_api_status_429', {
      label: { en: 'API 429 Throttled', ru: 'API: 429 троттлинг' },
      color: MetricColor.Red500,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'How many requests per minute got a 429: the exchange limited the rate. Zero is normal: the local token bucket should prevent 429s. A nonzero value means the request budget was exceeded or the account limits changed; the read rate drops as a result (kalshi_api_read_rate). The log has one api_throttled entry per episode.',
        ru: 'Сколько запросов за минуту получили 429 — биржа ограничила частоту. Ноль — норма: локальный токен-бакет должен не допускать 429. Ненулевое значение значит, что бюджет запросов превышен или лимиты аккаунта изменились; скорость чтения при этом снижается (kalshi_api_read_rate). В логе одна запись api_throttled на эпизод.',
      },
    }),
    metric('kalshi_api_status_4xx', {
      label: { en: 'API 4xx Rejected', ru: 'API: 4xx отказы' },
      color: MetricColor.Amber600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: "4xx responses other than 429: the exchange rejected the request (wrong parameters, no market or order, an id conflict). For the bot's trading requests some refusals are normal (see kalshi_buy_place_rejected, kalshi_sell_place_rejected); for reading books and the catalog it is an anomaly. Each refusal is in the log as api_error_rejected.",
        ru: 'Ответы 4xx кроме 429: биржа отклонила запрос (неверные параметры, нет рынка или ордера, конфликт id). Для торговых запросов бота часть отказов штатна (см. kalshi_buy_place_rejected, kalshi_sell_place_rejected); для чтения книг и каталога это аномалия. Каждый отказ есть в логе как api_error_rejected.',
      },
    }),
    metric('kalshi_api_status_5xx', {
      label: { en: 'API 5xx Errors', ru: 'API: 5xx ошибки' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: '5xx (and 408) responses: a failure on the exchange or gateway side. For writes the outcome is unknown; the order may have been applied. Each case is in the log as api_error_retryable.',
        ru: 'Ответы 5xx (и 408): сбой на стороне биржи или шлюза. Для записи исход неизвестен — ордер мог примениться. Каждый случай есть в логе как api_error_retryable.',
      },
    }),
    metric('kalshi_api_transport_errors', {
      label: { en: 'API Transport Errors', ru: 'API: транспортные ошибки' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Requests without an HTTP response: a disconnect, a connection reset, DNS, a timeout. Includes kalshi_api_timeouts. For writes the outcome is unknown. The log shows api_request_failed with kind=transport.',
        ru: 'Запросы без HTTP-ответа: обрыв, сброс соединения, DNS, таймаут. Включает kalshi_api_timeouts. Для записи исход неизвестен. В логе api_request_failed с kind=transport.',
      },
    }),
    metric('kalshi_api_timeouts', {
      label: { en: 'API Timeouts', ru: 'API: таймауты' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Part of kalshi_api_transport_errors: the request did not fit into the HTTP client timeout (15 s). Growth means the network or the exchange is slow.',
        ru: 'Часть kalshi_api_transport_errors: запрос не уложился в таймаут HTTP-клиента (15 с). Рост — сеть или биржа тормозят.',
      },
    }),
    metric('kalshi_api_read_body_errors', {
      label: { en: 'API Body Read Errors', ru: 'API: ошибки чтения тела' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'A response arrived, but the body broke off while reading. A rare network anomaly; the log shows api_request_failed with kind=read_body.',
        ru: 'Ответ пришёл, но тело оборвалось при чтении. Редкая сетевая аномалия; в логе api_request_failed с kind=read_body.',
      },
    }),
    metric('kalshi_api_decode_errors', {
      label: { en: 'API Decode Errors', ru: 'API: ошибки декодирования' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'A 2xx response whose body did not parse as the expected JSON (a maintenance page, an API format change). The log shows api_request_failed with kind=decode and the start of the body. Any nonzero value needs a look.',
        ru: 'Ответ 2xx, но тело не разобралось как ожидаемый JSON (страница обслуживания, изменение формата API). В логе api_request_failed с kind=decode и началом тела. Любое ненулевое значение требует разбора.',
      },
    }),
    metric('kalshi_api_build_errors', {
      label: { en: 'API Build Errors', ru: 'API: ошибки сборки запроса' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'The request could not be built locally: the URL, the body or the signature. A process bug or a broken key, not an exchange problem. The log shows api_request_build_failed (Error). Normally zero.',
        ru: 'Запрос не удалось собрать локально: URL, тело или подпись. Баг процесса или битый ключ, не проблема биржи. В логе api_request_build_failed (Error). Норма — ноль.',
      },
    }),
    metric('kalshi_api_pace_errors', {
      label: { en: 'API Pacing Errors', ru: 'API: ошибки пейсинга' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Could not wait for the local token bucket: the request cost exceeds the bucket capacity (a limit configuration error). Cancels during shutdown do not count here. The log shows api_pacing_failed.',
        ru: 'Не удалось дождаться локального токен-бакета: стоимость запроса превышает ёмкость бакета (ошибка настройки лимитов). Отмены при остановке сюда не входят. В логе api_pacing_failed.',
      },
    }),
    metric('kalshi_api_read_rate', {
      label: { en: 'API Read Rate', ru: 'API: темп чтения' },
      color: MetricColor.Cyan600,
      unit: 'count',
      aggregation: 'avg',
      description: {
        en: 'Current rate of the local read bucket, tokens per second. Adaptive: each 429 cuts it, and after 30 s without a 429 it grows by 10% up to the ceiling. This way the bot and the scanner, sharing one account budget, converge without coordination. A dip means recent 429s (see kalshi_api_status_429); staying low for long means the budget is taken by another process on the same key. Hour and day views show the average.',
        ru: 'Текущая скорость локального бакета чтения, токенов в секунду. Адаптивная: каждый 429 её срезает, после 30 с без 429 она растёт на 10% до потолка. Так бот и сканер, делящие один бюджет аккаунта, сходятся без договорённостей. Провал — недавние 429 (см. kalshi_api_status_429); долго низко — бюджет занят другим процессом на том же ключе. В часе и дне — среднее.',
      },
    }),
    metric('kalshi_api_write_rate', {
      label: { en: 'API Write Rate', ru: 'API: темп записи' },
      color: MetricColor.Cyan700,
      unit: 'count',
      aggregation: 'avg',
      description: {
        en: 'Current rate of the local write bucket, tokens per second. Not adaptive: always equals the account write limit (only the bot writes). A change means the account limits changed. Hour and day views show the average.',
        ru: 'Текущая скорость локального бакета записи, токенов в секунду. Не адаптивная: всегда равна лимиту записи аккаунта (пишет только бот). Изменение — сменились лимиты аккаунта. В часе и дне — среднее.',
      },
    }),
    metric('kalshi_api_latency_ms_avg', {
      label: { en: 'API Latency (avg)', ru: 'Задержка API (средн.)' },
      color: MetricColor.Teal500,
      unit: 'durationMs',
      aggregation: 'avg',
      description: {
        en: 'Average Kalshi response latency per minute: from sending to the end of reading the body, for requests with a response (success and status errors). Excludes the wait for the local bucket. Hour and day views show the average of minute averages, not weighted by request count. Steady growth means exchange or network degradation.',
        ru: 'Средняя задержка ответа Kalshi за минуту: от отправки до конца чтения тела, для запросов с ответом (успех и ошибки статуса). Без времени ожидания локального бакета. В часе и дне — среднее минутных средних, без веса по числу запросов. Устойчивый рост — деградация биржи или сети.',
      },
    }),
    metric('kalshi_api_latency_ms_max', {
      label: { en: 'API Latency (max)', ru: 'Задержка API (макс.)' },
      color: MetricColor.Teal700,
      unit: 'durationMs',
      aggregation: 'max',
      description: {
        en: 'The slowest Kalshi response per minute. Hour and day views show the maximum. Values above 5 s are logged as api_slow_request.',
        ru: 'Самый медленный ответ Kalshi за минуту. В часе и дне — максимум. Значения выше 5 с пишутся в лог как api_slow_request.',
      },
    }),
    metric('kalshi_api_wait_ms_avg', {
      label: { en: 'API Pacing Wait (avg)', ru: 'Ожидание пейсинга API (средн.)' },
      color: MetricColor.Amber500,
      unit: 'durationMs',
      aggregation: 'avg',
      description: {
        en: 'How long a request waited for its token in the local bucket on average per minute. Zero means requests go out immediately. Constant waiting means the process has hit its request budget and is throttling itself.',
        ru: 'Сколько в среднем запрос ждал свой токен в локальном бакете за минуту. Ноль — запросы уходят сразу. Постоянное ожидание значит, что процесс упёрся в бюджет запросов и сам себя притормаживает.',
      },
    }),
    metric('kalshi_api_wait_ms_max', {
      label: { en: 'API Pacing Wait (max)', ru: 'Ожидание пейсинга API (макс.)' },
      color: MetricColor.Amber600,
      unit: 'durationMs',
      aggregation: 'max',
      description: {
        en: 'The longest token wait per minute. Above 10 s it is logged as api_pacing_wait_long: requests are starving.',
        ru: 'Самое долгое ожидание токена за минуту. Выше 10 с пишется в лог как api_pacing_wait_long — запросы голодают.',
      },
    }),
    metric('kalshi_api_clock_skew_ms', {
      label: { en: 'Clock Skew', ru: 'Расхождение часов' },
      color: MetricColor.Violet600,
      unit: 'durationMs',
      aggregation: 'last',
      description: {
        en: 'Local clock minus the Kalshi clock (the Date header, to the second), in milliseconds; the sign shows which way the clock drifted. The exchange rejects signatures when the drift exceeds 30 s. Above 10 s in absolute value, an api_clock_skew entry goes to the log. Published as the last known value.',
        ru: 'Локальные часы минус часы Kalshi (заголовок Date, точность до секунды), в миллисекундах; знак показывает, в какую сторону уехали часы. Биржа отвергает подписи при расхождении больше 30 с. Выше 10 с по модулю — запись api_clock_skew в логе. Публикуется как последнее известное значение.',
      },
    }),
  ],
};

// Служебные метрики коллектора и экспортёра; входят в группу Pulse каждого сервиса Kalshi.
export const KALSHI_PULSE_METRICS: MetricConfig[] = [
  metric('heartbeat', {
    label: { en: 'Heartbeat', ru: 'Heartbeat' },
    aggregation: 'last',
    integerValued: true,
    description: {
      en: 'A process liveness mark: the exporter puts 1 into every minute snapshot. A missing minute means the process is not running or the metrics are not arriving. Says nothing about how the service itself works.',
      ru: 'Отметка живости процесса: экспортёр ставит 1 в каждый минутный снепшот. Пропуск минуты — процесс не работает или метрики не доходят. О работе самого сервиса ничего не говорит.',
    },
  }),
  metric('gauges_stale_minutes', {
    label: { en: 'Gauges Stale (min)', ru: 'Устаревание гейджей (мин)' },
    color: MetricColor.Amber600,
    aggregation: 'max',
    integerValued: true,
    description: {
      en: 'A collector service metric: if no gauge was updated during a minute, the previous values go into the snapshot again, and this metric shows how many minutes old they are. A normal minute does not have it; a nonzero value means the gauges in the snapshot are not fresh.',
      ru: 'Служебная метрика коллектора: если за минуту ни один гейдж не обновлялся, в снепшот повторно идут прежние значения, а эта метрика — сколько минут им. В нормальную минуту её нет; ненулевое значение — гейджи в снепшоте не свежие.',
    },
  }),
  metric('export_pending_snapshots', {
    label: { en: 'Export Pending Snapshots', ru: 'Снапшоты в очереди экспорта' },
    color: MetricColor.Amber600,
    aggregation: 'max',
    integerValued: true,
    description: {
      en: 'How many minute snapshots are not yet acknowledged by the metrics collection server and sit in the local outbox. Normally 0–1. Growing without stopping means the push is not going through, and snapshots pile up on disk.',
      ru: 'Сколько минутных снепшотов ещё не подтверждены сервером сбора метрик и лежат в локальном outbox. Норма — 0–1. Растёт без остановки — пуш не проходит, снепшоты копятся на диске.',
    },
  }),
];

export const KALSHI_PROCESS_METRICS_GROUP: MetricsGroupDefinition = {
  id: 'process',
  label: { en: 'Process', ru: 'Процесс' },
  metrics: [
    metric('process_cpu_ratio_avg', {
      label: { en: 'CPU Avg', ru: 'CPU: средн.' },
      color: MetricColor.Red600,
      aggregation: 'avg',
      description: {
        en: "Average share of the server's total CPU power that the process took over the minute.",
        ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту занял процесс.',
      },
    }),
    metric('process_cpu_ratio_max', {
      label: { en: 'CPU Peak', ru: 'CPU: пик' },
      color: MetricColor.Red500,
      aggregation: 'max',
      description: {
        en: 'Peak share of server CPU in one of the 5-second samples of the minute.',
        ru: 'Пиковая доля CPU сервера в одном из 5-секундных замеров минуты.',
      },
    }),
    metric('process_rss_bytes', {
      label: { en: 'RSS', ru: 'RSS' },
      color: MetricColor.Orange600,
      aggregation: 'avg',
      description: {
        en: 'RSS of the process: how much physical memory it holds.',
        ru: 'RSS процесса: сколько физической памяти он держит.',
      },
    }),
    metric('process_goroutines', {
      label: { en: 'Goroutines', ru: 'Горутины' },
      color: MetricColor.Violet400,
      aggregation: 'avg',
      integerValued: true,
      description: {
        en: 'How many goroutines live in the process (the last sample of the minute). A steadily rising "floor" means a leak.',
        ru: 'Сколько горутин живёт в процессе (последний замер минуты). Устойчиво растущий «пол» — утечка.',
      },
    }),
  ],
};
