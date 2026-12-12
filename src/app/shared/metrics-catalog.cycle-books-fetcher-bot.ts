import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const CYCLE_BOOKS_FETCHER_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'cycle-books-fetcher-bot',
  groups: [
    {
      id: 'connection',
      label: { en: 'Connection', ru: 'Соединение' },
      metrics: [
        metric('ws_connected', {
          label: { en: 'WS Connected', ru: 'WS подключён' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Whether the WebSocket connection to the public Polymarket (CLOB) market channel is alive right now; through it the bot receives live bid/ask quotes for the tracked tokens. 1 means connected, 0 means disconnected right now (reconnecting). Short drops to 0 are normal during a reconnect; if the metric stays at 0 for long, the bot sees no new prices at all.',
            ru: 'Жив ли сейчас WebSocket-коннект к публичному market-каналу Polymarket (CLOB), через который бот получает live-котировки bid/ask по отслеживаемым токенам. 1 — соединение установлено, 0 — сейчас разорвано (идёт переподключение). Кратковременные провалы в 0 — норма при реконнекте; если метрика подолгу держится на 0, бот вообще не видит новых цен.',
          },
        }),
        metric('ws_reconnects_total', {
          label: { en: 'WS Reconnects', ru: 'Переподключения WS' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot had to reconnect to the Polymarket WS channel: because the connection dropped, the network failed, or the server stayed silent longer than the watchdog timer (ping/pong). Zero means the connection held for the whole minute. Frequent reconnects are not a disaster by themselves (after each one the bot resends all subscriptions), but they mean periods when prices were not updating.',
            ru: 'Сколько раз за эту минуту боту пришлось заново подключаться к WS-каналу Polymarket — из-за разрыва соединения, обрыва сети или молчания сервера дольше сторожевого таймера (ping/pong). Ноль — соединение стабильно продержалось всю минуту. Частые реконнекты сами по себе не катастрофа (после каждого бот досылает заново все подписки), но означают периоды, когда цены временно не обновлялись.',
          },
        }),
        metric('max_quote_staleness_seconds', {
          label: { en: 'Max Quote Staleness (s)', ru: 'Макс. устаревание котировок (с)' },
          color: MetricColor.Amber600,
          unit: 'count',
          aggregation: 'max',
          description: {
            en: 'Worst case among all currently tracked tokens: how many seconds have passed since the last price update was received. One number catches a stuck quote on any of the ~20 subscribed tokens at once, with no per-token metric. Tokens that have had no quote yet (just subscribed) are not counted. A steadily growing number means the WS is formally alive (ws_connected=1), but real price updates have stopped arriving.',
            ru: 'Худший случай среди всех сейчас отслеживаемых токенов: сколько секунд прошло с последнего полученного обновления цены. Один номер ловит зависшую котировку по любому из ~20 подписанных токенов сразу, не требуя метрики на каждый токен отдельно. Токены, по которым ещё не было ни одной котировки (только что подписались), в расчёт не берутся. Устойчиво растущее число — признак, что WS формально жив (ws_connected=1), но реальные апдейты цен перестали приходить.',
          },
        }),
      ],
    },
    {
      id: 'tracking',
      label: { en: 'Market Tracking', ru: 'Отслеживание рынков' },
      metrics: [
        metric('markets_tracked', {
          label: { en: 'Markets Tracked', ru: 'Отслеживаемые рынки' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets (live and next combined, across all coins tracked in the COINS config) are actually tracked right now. Expected value: 2 per coin, one live market for the current slot and one next market to replace it. Dropping below that means discovery fails to find new markets in time.',
            ru: 'Сколько рынков (live и next суммарно, по всем отслеживаемым монетам из конфига COINS) реально в трекинге прямо сейчас. Ожидаемое значение — 2 на каждую монету: один live-рынок текущего слота и один next на смену. Просадка ниже ожидаемого означает, что discovery не успевает находить новые рынки вовремя.',
          },
        }),
        metric('markets_missing_next', {
          label: { en: 'Markets Missing Next', ru: 'Рынки без следующего' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'For how many of the tracked coins there is no cached next market right now, the one that should replace the current live market at the nearest slot boundary. Normally 0. Any value above zero is the most direct signal that the discovery loop is broken or lagging: unless it recovers before the current slot ends, the live/next switch for that coin will leave a gap in the recorded data.',
            ru: 'По скольким из отслеживаемых монет прямо сейчас нет закэшированного next-рынка — того, что должен сменить текущий live-рынок на ближайшей границе слота. В норме — 0. Любое значение больше нуля — самый прямой сигнал, что discovery-цикл сломался или отстаёт: если не исправится до конца текущего слота, при смене live/next по этой монете возникнет провал в записи данных.',
          },
        }),
      ],
    },
    {
      id: 'storage',
      label: { en: 'Storage', ru: 'Хранилище' },
      metrics: [
        metric('quote_rows_written_total', {
          label: { en: 'Quote Rows Written', ru: 'Записано строк котировок' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many quote rows (top-of-book bid/ask) the bot wrote to its NDJSON file this minute: one row per WS price update event for a tracked token, with no filtering or deduplication at write time. The last line of defense against a silent stall: if the WS is formally connected but this metric stops growing, writing to disk broke somewhere.',
            ru: 'Сколько строк с котировками (top-of-book bid/ask) бот записал в свой NDJSON-файл за эту минуту — по одной строке на каждое WS-событие обновления цены по отслеживаемому токену, без фильтрации и дедупликации на этапе записи. Последняя линия обороны против «тихого» зависания: если WS формально подключён, но эта метрика перестала расти, значит запись на диск где-то сломалась.',
          },
        }),
        metric('store_bytes_written_total', {
          label: { en: 'Store Bytes Written', ru: 'Записано байт в хранилище' },
          color: MetricColor.Default,
          unit: 'bytes',
          aggregation: 'sum',
          description: {
            en: 'How many bytes the bot actually wrote to disk this minute, to the quotes file and the market metadata file combined. A direct measurement of disk usage instead of a design-time estimate. Helps spot abnormal growth early, for example a reconnect storm or a burst of order book activity.',
            ru: 'Сколько байт бот реально записал на диск за эту минуту — в файл котировок и в файл метаданных рынков суммарно. Прямое измерение фактического расхода места вместо расчётной оценки на этапе проектирования. Помогает вовремя заметить аномальный рост объёма — например, шторм переподключений или всплеск активности в стакане.',
          },
        }),
        metric('archive_failures_total', {
          label: { en: 'Archive Failures', ru: 'Сбои архивации' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the background archiving (zipping a closed daily NDJSON file, or one closed early by size) ended with an error. Zero means archiving works normally. Otherwise the raw file may stay in the working directory instead of the archive; with repeated errors, check free disk space and write permissions.',
            ru: 'Сколько раз за эту минуту фоновая архивация — сжатие закрытого суточного (или досрочно закрытого по объёму) NDJSON-файла в zip — закончилась ошибкой. Ноль — архивация идёт штатно. Если не ноль, необработанный файл рискует остаться неубранным в рабочей директории вместо архива; при повторяющихся ошибках стоит проверить свободное место на диске и права на запись.',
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
            en: 'A technical liveness mark: the metrics exporter automatically puts 1 into every minute snapshot, whatever happened that minute. Confirms that the process is alive and built the snapshot; says nothing about the quote collection itself.',
            ru: 'Техническая отметка живости процесса — экспортёр метрик автоматически проставляет 1 в каждый минутный снепшот, независимо от того, что происходило в этой минуте. Подтверждает, что процесс жив и успешно сформировал снепшот; ничего не говорит о состоянии самого сбора котировок.',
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
