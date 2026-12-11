import { MetricColor } from '@app/shared/metric-colors';
import { MetricConfig, metric, MetricsGroupDefinition } from '@app/shared/metrics-catalog-metric';

// Общее для сервисов Kalshi (spread-capture-bot-v4k и kalshi-scanner): REST-клиент шлёт одни и те же
// имена kalshi_api_*, коллектор и экспортёр — служебные метрики, сэмплер — метрики процесса.
export const KALSHI_API_METRICS_GROUP: MetricsGroupDefinition = {
  id: 'kalshi-api',
  label: { en: 'Kalshi API', ru: 'Kalshi API' },
  metrics: [
    metric('kalshi_api_requests', {
      label: { en: 'API Requests', ru: 'API Requests' },
      color: MetricColor.Blue600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Сколько REST-запросов к Kalshi сделал процесс за минуту, включая неудачные и отменённые. У бота растёт вместе с чтением книг и записью ордеров, у сканера — с обходами каталога. Падение до нуля при живом heartbeat — процесс молчит.',
        ru: 'Сколько REST-запросов к Kalshi сделал процесс за минуту, включая неудачные и отменённые. У бота растёт вместе с чтением книг и записью ордеров, у сканера — с обходами каталога. Падение до нуля при живом heartbeat — процесс молчит.',
      },
    }),
    metric('kalshi_api_requests_read', {
      label: { en: 'API Requests: Read', ru: 'API Requests: Read' },
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Запросы из бакета чтения (книги, каталог, ордера, позиции). Часть kalshi_api_requests. Упирается в токен-бакет чтения аккаунта.',
        ru: 'Запросы из бакета чтения (книги, каталог, ордера, позиции). Часть kalshi_api_requests. Упирается в токен-бакет чтения аккаунта.',
      },
    }),
    metric('kalshi_api_requests_write', {
      label: { en: 'API Requests: Write', ru: 'API Requests: Write' },
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Запросы из бакета записи (создание, amend, отмена ордеров). Часть kalshi_api_requests. У сканера всегда ноль; у бота ноль нормален в dry-run и когда менять нечего.',
        ru: 'Запросы из бакета записи (создание, amend, отмена ордеров). Часть kalshi_api_requests. У сканера всегда ноль; у бота ноль нормален в dry-run и когда менять нечего.',
      },
    }),
    metric('kalshi_api_requests_balance', {
      label: { en: 'API Requests: Balance', ru: 'API Requests: Balance' },
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Запросы баланса — отдельный бакет у Kalshi (1 в секунду на базовых тирах). Часть kalshi_api_requests.',
        ru: 'Запросы баланса — отдельный бакет у Kalshi (1 в секунду на базовых тирах). Часть kalshi_api_requests.',
      },
    }),
    metric('kalshi_api_canceled', {
      label: { en: 'API Canceled', ru: 'API Canceled' },
      color: MetricColor.Slate500,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Запросы, от которых отказался сам процесс: остановка или собственный таймаут контекста. Не ошибки биржи и не входят в счётчики ошибок. Всплеск вне рестарта — процесс сам обрывает запросы.',
        ru: 'Запросы, от которых отказался сам процесс: остановка или собственный таймаут контекста. Не ошибки биржи и не входят в счётчики ошибок. Всплеск вне рестарта — процесс сам обрывает запросы.',
      },
    }),
    metric('kalshi_api_status_429', {
      label: { en: 'API 429 Throttled', ru: 'API 429 Throttled' },
      color: MetricColor.Red500,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Сколько запросов за минуту получили 429 — биржа ограничила частоту. Ноль — норма: локальный токен-бакет должен не допускать 429. Ненулевое значение значит, что бюджет запросов превышен или лимиты аккаунта изменились; скорость чтения при этом снижается (kalshi_api_read_rate). В логе одна запись api_throttled на эпизод.',
        ru: 'Сколько запросов за минуту получили 429 — биржа ограничила частоту. Ноль — норма: локальный токен-бакет должен не допускать 429. Ненулевое значение значит, что бюджет запросов превышен или лимиты аккаунта изменились; скорость чтения при этом снижается (kalshi_api_read_rate). В логе одна запись api_throttled на эпизод.',
      },
    }),
    metric('kalshi_api_status_4xx', {
      label: { en: 'API 4xx Rejected', ru: 'API 4xx Rejected' },
      color: MetricColor.Amber600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Ответы 4xx кроме 429: биржа отклонила запрос (неверные параметры, нет рынка или ордера, конфликт id). Для торговых запросов бота часть отказов штатна (см. kalshi_buy_place_rejected, kalshi_sell_place_rejected); для чтения книг и каталога это аномалия. Каждый отказ есть в логе как api_error_rejected.',
        ru: 'Ответы 4xx кроме 429: биржа отклонила запрос (неверные параметры, нет рынка или ордера, конфликт id). Для торговых запросов бота часть отказов штатна (см. kalshi_buy_place_rejected, kalshi_sell_place_rejected); для чтения книг и каталога это аномалия. Каждый отказ есть в логе как api_error_rejected.',
      },
    }),
    metric('kalshi_api_status_5xx', {
      label: { en: 'API 5xx Errors', ru: 'API 5xx Errors' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Ответы 5xx (и 408): сбой на стороне биржи или шлюза. Для записи исход неизвестен — ордер мог примениться. Каждый случай есть в логе как api_error_retryable.',
        ru: 'Ответы 5xx (и 408): сбой на стороне биржи или шлюза. Для записи исход неизвестен — ордер мог примениться. Каждый случай есть в логе как api_error_retryable.',
      },
    }),
    metric('kalshi_api_transport_errors', {
      label: { en: 'API Transport Errors', ru: 'API Transport Errors' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Запросы без HTTP-ответа: обрыв, сброс соединения, DNS, таймаут. Включает kalshi_api_timeouts. Для записи исход неизвестен. В логе api_request_failed с kind=transport.',
        ru: 'Запросы без HTTP-ответа: обрыв, сброс соединения, DNS, таймаут. Включает kalshi_api_timeouts. Для записи исход неизвестен. В логе api_request_failed с kind=transport.',
      },
    }),
    metric('kalshi_api_timeouts', {
      label: { en: 'API Timeouts', ru: 'API Timeouts' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Часть kalshi_api_transport_errors: запрос не уложился в таймаут HTTP-клиента (15 с). Рост — сеть или биржа тормозят.',
        ru: 'Часть kalshi_api_transport_errors: запрос не уложился в таймаут HTTP-клиента (15 с). Рост — сеть или биржа тормозят.',
      },
    }),
    metric('kalshi_api_read_body_errors', {
      label: { en: 'API Body Read Errors', ru: 'API Body Read Errors' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Ответ пришёл, но тело оборвалось при чтении. Редкая сетевая аномалия; в логе api_request_failed с kind=read_body.',
        ru: 'Ответ пришёл, но тело оборвалось при чтении. Редкая сетевая аномалия; в логе api_request_failed с kind=read_body.',
      },
    }),
    metric('kalshi_api_decode_errors', {
      label: { en: 'API Decode Errors', ru: 'API Decode Errors' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Ответ 2xx, но тело не разобралось как ожидаемый JSON (страница обслуживания, изменение формата API). В логе api_request_failed с kind=decode и началом тела. Любое ненулевое значение требует разбора.',
        ru: 'Ответ 2xx, но тело не разобралось как ожидаемый JSON (страница обслуживания, изменение формата API). В логе api_request_failed с kind=decode и началом тела. Любое ненулевое значение требует разбора.',
      },
    }),
    metric('kalshi_api_build_errors', {
      label: { en: 'API Build Errors', ru: 'API Build Errors' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Запрос не удалось собрать локально: URL, тело или подпись. Баг процесса или битый ключ, не проблема биржи. В логе api_request_build_failed (Error). Норма — ноль.',
        ru: 'Запрос не удалось собрать локально: URL, тело или подпись. Баг процесса или битый ключ, не проблема биржи. В логе api_request_build_failed (Error). Норма — ноль.',
      },
    }),
    metric('kalshi_api_pace_errors', {
      label: { en: 'API Pacing Errors', ru: 'API Pacing Errors' },
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description: {
        en: 'Не удалось дождаться локального токен-бакета: стоимость запроса превышает ёмкость бакета (ошибка настройки лимитов). Отмены при остановке сюда не входят. В логе api_pacing_failed.',
        ru: 'Не удалось дождаться локального токен-бакета: стоимость запроса превышает ёмкость бакета (ошибка настройки лимитов). Отмены при остановке сюда не входят. В логе api_pacing_failed.',
      },
    }),
    metric('kalshi_api_read_rate', {
      label: { en: 'API Read Rate', ru: 'API Read Rate' },
      color: MetricColor.Cyan600,
      unit: 'count',
      aggregation: 'avg',
      description: {
        en: 'Текущая скорость локального бакета чтения, токенов в секунду. Адаптивная: каждый 429 её срезает, после 30 с без 429 она растёт на 10% до потолка. Так бот и сканер, делящие один бюджет аккаунта, сходятся без договорённостей. Провал — недавние 429 (см. kalshi_api_status_429); долго низко — бюджет занят другим процессом на том же ключе. В часе и дне — среднее.',
        ru: 'Текущая скорость локального бакета чтения, токенов в секунду. Адаптивная: каждый 429 её срезает, после 30 с без 429 она растёт на 10% до потолка. Так бот и сканер, делящие один бюджет аккаунта, сходятся без договорённостей. Провал — недавние 429 (см. kalshi_api_status_429); долго низко — бюджет занят другим процессом на том же ключе. В часе и дне — среднее.',
      },
    }),
    metric('kalshi_api_write_rate', {
      label: { en: 'API Write Rate', ru: 'API Write Rate' },
      color: MetricColor.Cyan700,
      unit: 'count',
      aggregation: 'avg',
      description: {
        en: 'Текущая скорость локального бакета записи, токенов в секунду. Не адаптивная: всегда равна лимиту записи аккаунта (пишет только бот). Изменение — сменились лимиты аккаунта. В часе и дне — среднее.',
        ru: 'Текущая скорость локального бакета записи, токенов в секунду. Не адаптивная: всегда равна лимиту записи аккаунта (пишет только бот). Изменение — сменились лимиты аккаунта. В часе и дне — среднее.',
      },
    }),
    metric('kalshi_api_latency_ms_avg', {
      label: { en: 'API Latency (avg)', ru: 'API Latency (avg)' },
      color: MetricColor.Teal500,
      unit: 'durationMs',
      aggregation: 'avg',
      description: {
        en: 'Средняя задержка ответа Kalshi за минуту: от отправки до конца чтения тела, для запросов с ответом (успех и ошибки статуса). Без времени ожидания локального бакета. В часе и дне — среднее минутных средних, без веса по числу запросов. Устойчивый рост — деградация биржи или сети.',
        ru: 'Средняя задержка ответа Kalshi за минуту: от отправки до конца чтения тела, для запросов с ответом (успех и ошибки статуса). Без времени ожидания локального бакета. В часе и дне — среднее минутных средних, без веса по числу запросов. Устойчивый рост — деградация биржи или сети.',
      },
    }),
    metric('kalshi_api_latency_ms_max', {
      label: { en: 'API Latency (max)', ru: 'API Latency (max)' },
      color: MetricColor.Teal700,
      unit: 'durationMs',
      aggregation: 'max',
      description: {
        en: 'Самый медленный ответ Kalshi за минуту. В часе и дне — максимум. Значения выше 5 с пишутся в лог как api_slow_request.',
        ru: 'Самый медленный ответ Kalshi за минуту. В часе и дне — максимум. Значения выше 5 с пишутся в лог как api_slow_request.',
      },
    }),
    metric('kalshi_api_wait_ms_avg', {
      label: { en: 'API Pacing Wait (avg)', ru: 'API Pacing Wait (avg)' },
      color: MetricColor.Amber500,
      unit: 'durationMs',
      aggregation: 'avg',
      description: {
        en: 'Сколько в среднем запрос ждал свой токен в локальном бакете за минуту. Ноль — запросы уходят сразу. Постоянное ожидание значит, что процесс упёрся в бюджет запросов и сам себя притормаживает.',
        ru: 'Сколько в среднем запрос ждал свой токен в локальном бакете за минуту. Ноль — запросы уходят сразу. Постоянное ожидание значит, что процесс упёрся в бюджет запросов и сам себя притормаживает.',
      },
    }),
    metric('kalshi_api_wait_ms_max', {
      label: { en: 'API Pacing Wait (max)', ru: 'API Pacing Wait (max)' },
      color: MetricColor.Amber600,
      unit: 'durationMs',
      aggregation: 'max',
      description: {
        en: 'Самое долгое ожидание токена за минуту. Выше 10 с пишется в лог как api_pacing_wait_long — запросы голодают.',
        ru: 'Самое долгое ожидание токена за минуту. Выше 10 с пишется в лог как api_pacing_wait_long — запросы голодают.',
      },
    }),
    metric('kalshi_api_clock_skew_ms', {
      label: { en: 'Clock Skew', ru: 'Clock Skew' },
      color: MetricColor.Violet600,
      unit: 'durationMs',
      aggregation: 'last',
      description: {
        en: 'Локальные часы минус часы Kalshi (заголовок Date, точность до секунды), в миллисекундах; знак показывает, в какую сторону уехали часы. Биржа отвергает подписи при расхождении больше 30 с. Выше 10 с по модулю — запись api_clock_skew в логе. Публикуется как последнее известное значение.',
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
      en: 'Отметка живости процесса: экспортёр ставит 1 в каждый минутный снепшот. Пропуск минуты — процесс не работает или метрики не доходят. О работе самого сервиса ничего не говорит.',
      ru: 'Отметка живости процесса: экспортёр ставит 1 в каждый минутный снепшот. Пропуск минуты — процесс не работает или метрики не доходят. О работе самого сервиса ничего не говорит.',
    },
  }),
  metric('gauges_stale_minutes', {
    label: { en: 'Gauges Stale (min)', ru: 'Gauges Stale (min)' },
    color: MetricColor.Amber600,
    aggregation: 'max',
    integerValued: true,
    description: {
      en: 'Служебная метрика коллектора: если за минуту ни один гейдж не обновлялся, в снепшот повторно идут прежние значения, а эта метрика — сколько минут им. В нормальную минуту её нет; ненулевое значение — гейджи в снепшоте не свежие.',
      ru: 'Служебная метрика коллектора: если за минуту ни один гейдж не обновлялся, в снепшот повторно идут прежние значения, а эта метрика — сколько минут им. В нормальную минуту её нет; ненулевое значение — гейджи в снепшоте не свежие.',
    },
  }),
  metric('export_pending_snapshots', {
    label: { en: 'Export Pending Snapshots', ru: 'Export Pending Snapshots' },
    color: MetricColor.Amber600,
    aggregation: 'max',
    integerValued: true,
    description: {
      en: 'Сколько минутных снепшотов ещё не подтверждены сервером сбора метрик и лежат в локальном outbox. Норма — 0–1. Растёт без остановки — пуш не проходит, снепшоты копятся на диске.',
      ru: 'Сколько минутных снепшотов ещё не подтверждены сервером сбора метрик и лежат в локальном outbox. Норма — 0–1. Растёт без остановки — пуш не проходит, снепшоты копятся на диске.',
    },
  }),
];

export const KALSHI_PROCESS_METRICS_GROUP: MetricsGroupDefinition = {
  id: 'process',
  label: { en: 'Process', ru: 'Process' },
  metrics: [
    metric('process_cpu_ratio_avg', {
      label: { en: 'CPU Avg', ru: 'CPU Avg' },
      color: MetricColor.Red600,
      aggregation: 'avg',
      description: {
        en: 'Средняя доля общей CPU-мощности сервера, которую за минуту занял процесс.',
        ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту занял процесс.',
      },
    }),
    metric('process_cpu_ratio_max', {
      label: { en: 'CPU Peak', ru: 'CPU Peak' },
      color: MetricColor.Red500,
      aggregation: 'max',
      description: {
        en: 'Пиковая доля CPU сервера в одном из 5-секундных замеров минуты.',
        ru: 'Пиковая доля CPU сервера в одном из 5-секундных замеров минуты.',
      },
    }),
    metric('process_rss_bytes', {
      label: { en: 'RSS', ru: 'RSS' },
      color: MetricColor.Orange600,
      aggregation: 'avg',
      description: {
        en: 'RSS процесса: сколько физической памяти он держит.',
        ru: 'RSS процесса: сколько физической памяти он держит.',
      },
    }),
    metric('process_goroutines', {
      label: { en: 'Goroutines', ru: 'Goroutines' },
      color: MetricColor.Violet400,
      aggregation: 'avg',
      integerValued: true,
      description: {
        en: 'Сколько горутин живёт в процессе (последний замер минуты). Устойчиво растущий «пол» — утечка.',
        ru: 'Сколько горутин живёт в процессе (последний замер минуты). Устойчиво растущий «пол» — утечка.',
      },
    }),
  ],
};
