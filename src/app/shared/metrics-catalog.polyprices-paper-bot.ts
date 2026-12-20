import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricConfig, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';
import { MetricAggregation } from '@app/shared/metrics-aggregation';
import { MetricUnit } from '@app/shared/metric-units';

// The paper bot process itself (polyprices-paper-bot plans/04 §5): data from the fetcher,
// history, kernel cost. Strategy instances are separate services, see metrics-catalog.paper.ts.

interface Options {
  aggregation: MetricAggregation;
  color: MetricColor;
  unit?: MetricUnit;
  integerValued?: boolean;
}

function m(name: string, en: string, ru: string, descEn: string, descRu: string, options: Options): MetricConfig {
  return metric(name, { label: { en, ru }, description: { en: descEn, ru: descRu }, ...options });
}

const COUNT_LAST = { aggregation: 'last', integerValued: true } as const;
const EVENTS = { aggregation: 'sum', integerValued: true } as const;

export const POLYPRICES_PAPER_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'polyprices-paper-bot',
  groups: [
    {
      id: 'stream',
      label: { en: 'Fetcher Stream and Freshness', ru: 'Поток фетчера и свежесть' },
      metrics: [
        m(
          'paper_stream_connected',
          'Stream Connected',
          'Поток подключён',
          '1 while the books stream from live-books-fetcher-bot is connected at the end of the minute.',
          '1, пока поток стаканов от live-books-fetcher-bot подключён на конец минуты.',
          { ...COUNT_LAST, color: MetricColor.Green600 },
        ),
        m(
          'paper_stream_reconnects_n',
          'Stream Reconnects',
          'Переподключений потока',
          'Reconnects of the books stream. Each one resends the book set.',
          'Переподключений потока стаканов. Каждое пересылает весь набор.',
          { ...EVENTS, color: MetricColor.Red500 },
        ),
        m(
          'paper_fetcher_restarts_n',
          'Fetcher Restarts',
          'Рестартов фетчера',
          'A new fetcher process seen on the stream.',
          'Новый процесс фетчера на потоке.',
          { ...EVENTS, color: MetricColor.Red600 },
        ),
        m(
          'paper_data_age_ms_max',
          'Data Age',
          'Возраст данных',
          'Time since the latest data (fetcher clock) at the end of the minute. Over 15 minutes every market history gets a gap marker.',
          'Время с последних данных (часы фетчера) на конец минуты. Больше 15 минут — в историю всех рынков ставится дыра.',
          { aggregation: 'max', unit: 'durationMs', color: MetricColor.Orange600 },
        ),
        m(
          'paper_quotes_poll_age_ms_max',
          'Prices Poll Age',
          'Возраст опроса цен',
          'Time since the last successful poll of the fetcher prices endpoint (every 5 s normally).',
          'Время с последнего успешного опроса цен у фетчера (обычно раз в 5 с).',
          { aggregation: 'max', unit: 'durationMs', color: MetricColor.Amber600 },
        ),
        m(
          'paper_gaps_n',
          'Data Gaps',
          'Дыр в данных',
          'Gap markers put into the history after a silence of all data over 15 minutes. Strategies give no signal across a gap.',
          'Дыр, поставленных в историю после молчания всех данных дольше 15 минут. Через дыру стратегии сигнал не дают.',
          { ...EVENTS, color: MetricColor.Red600 },
        ),
      ],
    },
    {
      id: 'market',
      label: { en: 'Catalog, Prices and Books', ru: 'Каталог, цены и стаканы' },
      metrics: [
        m(
          'paper_markets',
          'Catalog Markets',
          'Рынков в каталоге',
          'Markets in the catalog taken from the fetcher.',
          'Рынков в каталоге от фетчера.',
          {
            ...COUNT_LAST,
            color: MetricColor.Cyan700,
          },
        ),
        m(
          'paper_quoted_markets',
          'Quoted Markets',
          'Рынков с котировкой',
          'Markets with both a bid and an ask right now.',
          'Рынков, у которых сейчас есть и бид, и аск.',
          { ...COUNT_LAST, color: MetricColor.Cyan600 },
        ),
        m(
          'paper_catalog_updates_n',
          'Catalog Updates',
          'Обновлений каталога',
          'New catalog revisions downloaded (about hourly).',
          'Скачано новых ревизий каталога (примерно раз в час).',
          { ...EVENTS, color: MetricColor.Teal700 },
        ),
        m(
          'paper_quote_updates_n',
          'Price Updates',
          'Обновлений цен',
          'Best-price updates applied, for markets without a book in the set.',
          'Применено обновлений лучших цен — по рынкам без стакана в наборе.',
          { ...EVENTS, color: MetricColor.Teal500 },
        ),
        m(
          'paper_unknown_quotes_n',
          'Unknown Quotes',
          'Цен вне каталога',
          'Prices of markets the catalog does not have yet; normally only right after a catalog change.',
          'Цен рынков, которых ещё нет в каталоге; обычно только сразу после смены каталога.',
          { ...EVENTS, color: MetricColor.Amber500 },
        ),
        m(
          'paper_book_set',
          'Book Set',
          'Набор стаканов',
          'Tokens the fetcher keeps in the bot book set (tight quote, 1–97¢, a day to the end).',
          'Токенов в наборе стаканов бота у фетчера (плотная котировка, 1–97 ¢, сутки до конца).',
          { ...COUNT_LAST, color: MetricColor.Blue600 },
        ),
        m('paper_books', 'Books', 'Стаканов', 'Books held in memory.', 'Стаканов в памяти.', {
          ...COUNT_LAST,
          color: MetricColor.Blue400,
        }),
        m(
          'paper_book_frames_n',
          'Book Updates',
          'Обновлений стаканов',
          'Book changes received from the stream.',
          'Изменений стаканов, полученных из потока.',
          { ...EVENTS, color: MetricColor.Blue600 },
        ),
      ],
    },
    {
      id: 'history',
      label: { en: 'History and Journal', ru: 'История и журнал' },
      metrics: [
        m(
          'paper_history_markets',
          'History Markets',
          'Рынков в истории',
          'Markets with a quote history (minutes for 72 h, hourly closes up to 14 days).',
          'Рынков с историей котировок (минуты за 72 ч, часовые закрытия до 14 дней).',
          { ...COUNT_LAST, color: MetricColor.Violet600 },
        ),
        m(
          'paper_history_points',
          'History Points',
          'Точек истории',
          'Points in all histories.',
          'Точек во всех историях.',
          {
            ...COUNT_LAST,
            color: MetricColor.Violet400,
          },
        ),
        m(
          'paper_journal_bytes_n',
          'Journal Written',
          'Записано в журнал',
          'Bytes of history changes written to the on-disk journal (kept 21 days).',
          'Байт изменений истории, записанных в журнал на диске (хранится 21 день).',
          { aggregation: 'sum', unit: 'bytes', color: MetricColor.Slate500 },
        ),
      ],
    },
    {
      id: 'kernel',
      label: { en: 'Kernel and Process', ru: 'Ядро и процесс' },
      metrics: [
        m(
          'paper_tick_ms_avg',
          'Tick Avg',
          'Тик: средн.',
          'One heartbeat tick of the kernel, average.',
          'Один тик ядра по пульсу, среднее.',
          {
            aggregation: 'avg',
            unit: 'durationMs',
            color: MetricColor.Pink600,
          },
        ),
        m('paper_tick_ms_max', 'Tick Peak', 'Тик: пик', 'The slowest kernel tick.', 'Самый медленный тик ядра.', {
          aggregation: 'max',
          unit: 'durationMs',
          color: MetricColor.Pink500,
        }),
        m(
          'paper_poll_ms_max',
          'Poll Apply Peak',
          'Применение опроса: пик',
          'The slowest application of a catalog or prices poll in the kernel.',
          'Самое долгое применение опроса каталога или цен в ядре.',
          { aggregation: 'max', unit: 'durationMs', color: MetricColor.Pink500 },
        ),
        m(
          'process_cpu_ratio_avg',
          'CPU Avg',
          'CPU: средн.',
          'Process CPU share of the machine, average over 5-second samples.',
          'Доля CPU машины у процесса, среднее по 5-секундным замерам.',
          {
            aggregation: 'avg',
            color: MetricColor.Red600,
          },
        ),
        m(
          'process_cpu_ratio_max',
          'CPU Peak',
          'CPU: пик',
          'Process CPU share, peak sample.',
          'Доля CPU у процесса, пиковый замер.',
          {
            aggregation: 'max',
            color: MetricColor.Red500,
          },
        ),
        m(
          'process_rss_bytes',
          'RSS',
          'RSS',
          'Resident memory of the process. The unit caps it at 400 MB.',
          'Резидентная память процесса. Юнит ограничивает её 400 МБ.',
          {
            aggregation: 'avg',
            color: MetricColor.Amber700,
          },
        ),
        m('process_goroutines', 'Goroutines', 'Горутин', 'Live goroutines.', 'Живых горутин.', {
          aggregation: 'avg',
          integerValued: true,
          color: MetricColor.Slate500,
        }),
        m(
          'export_pending_snapshots',
          'Metrics Backlog',
          'Очередь метрик',
          'Minute snapshots of all bot services not yet taken by Flatline.',
          'Минутных снимков всех сервисов бота, ещё не принятых Flatline.',
          { aggregation: 'max', integerValued: true, color: MetricColor.Slate500 },
        ),
        m(
          'heartbeat',
          'Heartbeat',
          'Пульс',
          '1 in every minute the bot process was alive.',
          '1 в каждой минуте, когда процесс бота был жив.',
          {
            aggregation: 'max',
            integerValued: true,
            color: MetricColor.Green600,
          },
        ),
      ],
    },
  ],
};
