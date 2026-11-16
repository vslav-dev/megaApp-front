import { MetricColor } from '@app/shared/metric-colors';
import { MetricConfig, metric, MetricsGroupDefinition } from '@app/shared/metrics-catalog-metric';

// Общее для сервисов Kalshi (spread-capture-bot-v4k и kalshi-scanner): REST-клиент шлёт одни и те же
// имена kalshi_api_*, коллектор и экспортёр — служебные метрики, сэмплер — метрики процесса.
export const KALSHI_API_METRICS_GROUP: MetricsGroupDefinition = {
  id: 'kalshi-api',
  label: 'Kalshi API',
  metrics: [
    metric('kalshi_api_requests', {
      label: 'API Requests',
      color: MetricColor.Blue600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Сколько REST-запросов к Kalshi сделал процесс за минуту, включая неудачные и отменённые. У бота растёт вместе с чтением книг и записью ордеров, у сканера — с обходами каталога. Падение до нуля при живом heartbeat — процесс молчит.',
    }),
    metric('kalshi_api_requests_read', {
      label: 'API Requests: Read',
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Запросы из бакета чтения (книги, каталог, ордера, позиции). Часть kalshi_api_requests. Упирается в токен-бакет чтения аккаунта.',
    }),
    metric('kalshi_api_requests_write', {
      label: 'API Requests: Write',
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Запросы из бакета записи (создание, amend, отмена ордеров). Часть kalshi_api_requests. У сканера всегда ноль; у бота ноль нормален в dry-run и когда менять нечего.',
    }),
    metric('kalshi_api_requests_balance', {
      label: 'API Requests: Balance',
      color: MetricColor.Blue400,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Запросы баланса — отдельный бакет у Kalshi (1 в секунду на базовых тирах). Часть kalshi_api_requests.',
    }),
    metric('kalshi_api_canceled', {
      label: 'API Canceled',
      color: MetricColor.Slate500,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Запросы, от которых отказался сам процесс: остановка или собственный таймаут контекста. Не ошибки биржи и не входят в счётчики ошибок. Всплеск вне рестарта — процесс сам обрывает запросы.',
    }),
    metric('kalshi_api_status_429', {
      label: 'API 429 Throttled',
      color: MetricColor.Red500,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Сколько запросов за минуту получили 429 — биржа ограничила частоту. Ноль — норма: локальный токен-бакет должен не допускать 429. Ненулевое значение значит, что бюджет запросов превышен или лимиты аккаунта изменились; скорость чтения при этом снижается (kalshi_api_read_rate). В логе одна запись api_throttled на эпизод.',
    }),
    metric('kalshi_api_status_4xx', {
      label: 'API 4xx Rejected',
      color: MetricColor.Amber600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Ответы 4xx кроме 429: биржа отклонила запрос (неверные параметры, нет рынка или ордера, конфликт id). Для торговых запросов бота часть отказов штатна (см. kalshi_buy_place_rejected, kalshi_sell_place_rejected); для чтения книг и каталога это аномалия. Каждый отказ есть в логе как api_error_rejected.',
    }),
    metric('kalshi_api_status_5xx', {
      label: 'API 5xx Errors',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Ответы 5xx (и 408): сбой на стороне биржи или шлюза. Для записи исход неизвестен — ордер мог примениться. Каждый случай есть в логе как api_error_retryable.',
    }),
    metric('kalshi_api_transport_errors', {
      label: 'API Transport Errors',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Запросы без HTTP-ответа: обрыв, сброс соединения, DNS, таймаут. Включает kalshi_api_timeouts. Для записи исход неизвестен. В логе api_request_failed с kind=transport.',
    }),
    metric('kalshi_api_timeouts', {
      label: 'API Timeouts',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Часть kalshi_api_transport_errors: запрос не уложился в таймаут HTTP-клиента (15 с). Рост — сеть или биржа тормозят.',
    }),
    metric('kalshi_api_read_body_errors', {
      label: 'API Body Read Errors',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Ответ пришёл, но тело оборвалось при чтении. Редкая сетевая аномалия; в логе api_request_failed с kind=read_body.',
    }),
    metric('kalshi_api_decode_errors', {
      label: 'API Decode Errors',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Ответ 2xx, но тело не разобралось как ожидаемый JSON (страница обслуживания, изменение формата API). В логе api_request_failed с kind=decode и началом тела. Любое ненулевое значение требует разбора.',
    }),
    metric('kalshi_api_build_errors', {
      label: 'API Build Errors',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Запрос не удалось собрать локально: URL, тело или подпись. Баг процесса или битый ключ, не проблема биржи. В логе api_request_build_failed (Error). Норма — ноль.',
    }),
    metric('kalshi_api_pace_errors', {
      label: 'API Pacing Errors',
      color: MetricColor.Red600,
      unit: 'count',
      aggregation: 'sum',
      integerValued: true,
      description:
        'Не удалось дождаться локального токен-бакета: стоимость запроса превышает ёмкость бакета (ошибка настройки лимитов). Отмены при остановке сюда не входят. В логе api_pacing_failed.',
    }),
    metric('kalshi_api_read_rate', {
      label: 'API Read Rate',
      color: MetricColor.Cyan600,
      unit: 'count',
      aggregation: 'avg',
      description:
        'Текущая скорость локального бакета чтения, токенов в секунду. Адаптивная: каждый 429 её срезает, после 30 с без 429 она растёт на 10% до потолка. Так бот и сканер, делящие один бюджет аккаунта, сходятся без договорённостей. Провал — недавние 429 (см. kalshi_api_status_429); долго низко — бюджет занят другим процессом на том же ключе. В часе и дне — среднее.',
    }),
    metric('kalshi_api_write_rate', {
      label: 'API Write Rate',
      color: MetricColor.Cyan700,
      unit: 'count',
      aggregation: 'avg',
      description:
        'Текущая скорость локального бакета записи, токенов в секунду. Не адаптивная: всегда равна лимиту записи аккаунта (пишет только бот). Изменение — сменились лимиты аккаунта. В часе и дне — среднее.',
    }),
    metric('kalshi_api_latency_ms_avg', {
      label: 'API Latency (avg)',
      color: MetricColor.Teal500,
      unit: 'durationMs',
      aggregation: 'avg',
      description:
        'Средняя задержка ответа Kalshi за минуту: от отправки до конца чтения тела, для запросов с ответом (успех и ошибки статуса). Без времени ожидания локального бакета. В часе и дне — среднее минутных средних, без веса по числу запросов. Устойчивый рост — деградация биржи или сети.',
    }),
    metric('kalshi_api_latency_ms_max', {
      label: 'API Latency (max)',
      color: MetricColor.Teal700,
      unit: 'durationMs',
      aggregation: 'max',
      description:
        'Самый медленный ответ Kalshi за минуту. В часе и дне — максимум. Значения выше 5 с пишутся в лог как api_slow_request.',
    }),
    metric('kalshi_api_wait_ms_avg', {
      label: 'API Pacing Wait (avg)',
      color: MetricColor.Amber500,
      unit: 'durationMs',
      aggregation: 'avg',
      description:
        'Сколько в среднем запрос ждал свой токен в локальном бакете за минуту. Ноль — запросы уходят сразу. Постоянное ожидание значит, что процесс упёрся в бюджет запросов и сам себя притормаживает.',
    }),
    metric('kalshi_api_wait_ms_max', {
      label: 'API Pacing Wait (max)',
      color: MetricColor.Amber600,
      unit: 'durationMs',
      aggregation: 'max',
      description:
        'Самое долгое ожидание токена за минуту. Выше 10 с пишется в лог как api_pacing_wait_long — запросы голодают.',
    }),
    metric('kalshi_api_clock_skew_ms', {
      label: 'Clock Skew',
      color: MetricColor.Violet600,
      unit: 'durationMs',
      aggregation: 'last',
      description:
        'Локальные часы минус часы Kalshi (заголовок Date, точность до секунды), в миллисекундах; знак показывает, в какую сторону уехали часы. Биржа отвергает подписи при расхождении больше 30 с. Выше 10 с по модулю — запись api_clock_skew в логе. Публикуется как последнее известное значение.',
    }),
  ],
};

// Служебные метрики коллектора и экспортёра; входят в группу Pulse каждого сервиса Kalshi.
export const KALSHI_PULSE_METRICS: MetricConfig[] = [
  metric('heartbeat', {
    label: 'Heartbeat',
    aggregation: 'last',
    integerValued: true,
    description:
      'Отметка живости процесса: экспортёр ставит 1 в каждый минутный снепшот. Пропуск минуты — процесс не работает или метрики не доходят. О работе самого сервиса ничего не говорит.',
  }),
  metric('gauges_stale_minutes', {
    label: 'Gauges Stale (min)',
    color: MetricColor.Amber600,
    aggregation: 'max',
    integerValued: true,
    description:
      'Служебная метрика коллектора: если за минуту ни один гейдж не обновлялся, в снепшот повторно идут прежние значения, а эта метрика — сколько минут им. В нормальную минуту её нет; ненулевое значение — гейджи в снепшоте не свежие.',
  }),
  metric('export_pending_snapshots', {
    label: 'Export Pending Snapshots',
    color: MetricColor.Amber600,
    aggregation: 'max',
    integerValued: true,
    description:
      'Сколько минутных снепшотов ещё не подтверждены сервером сбора метрик и лежат в локальном outbox. Норма — 0–1. Растёт без остановки — пуш не проходит, снепшоты копятся на диске.',
  }),
];

export const KALSHI_PROCESS_METRICS_GROUP: MetricsGroupDefinition = {
  id: 'process',
  label: 'Process',
  metrics: [
    metric('process_cpu_ratio_avg', {
      label: 'CPU Avg',
      color: MetricColor.Red600,
      aggregation: 'avg',
      description: 'Средняя доля общей CPU-мощности сервера, которую за минуту занял процесс.',
    }),
    metric('process_cpu_ratio_max', {
      label: 'CPU Peak',
      color: MetricColor.Red500,
      aggregation: 'max',
      description: 'Пиковая доля CPU сервера в одном из 5-секундных замеров минуты.',
    }),
    metric('process_rss_bytes', {
      label: 'RSS',
      color: MetricColor.Orange600,
      aggregation: 'avg',
      description: 'RSS процесса: сколько физической памяти он держит.',
    }),
    metric('process_goroutines', {
      label: 'Goroutines',
      color: MetricColor.Violet400,
      aggregation: 'avg',
      integerValued: true,
      description: 'Сколько горутин живёт в процессе (последний замер минуты). Устойчиво растущий «пол» — утечка.',
    }),
  ],
};
