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
        metric('catalog_replace_db_ms', {
          label: { en: 'Catalog DB Write (ms)', ru: 'Запись каталога в БД (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'How long writing the new catalog into markets.db took in the last Discovery: ID resolution, staging, retiring and upsert. After the compact catalog (plan 14) it is under a minute; it was 4–9 minutes on the full 5.4M-row DB.',
            ru: 'Сколько заняла запись нового каталога в markets.db в последнем Discovery: выдача ID, staging, вывод из сбора, upsert. После компактного каталога (план 14) меньше минуты; на полной базе в 5,4 млн строк было 4–9 минут.',
          },
        }),
        metric('catalog_ids_minted', {
          label: { en: 'Catalog IDs Minted', ru: 'Выдано новых ID' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'New internal IDs issued in the last Discovery, from the counter in catalog_state. IDs only grow and are never reused, so parquet history stays unambiguous.',
            ru: 'Новых внутренних ID выдано в последнем Discovery, от счётчика в catalog_state. ID только растут и не переиспользуются, история в parquet однозначна.',
          },
        }),
        metric('catalog_ids_from_archive', {
          label: { en: 'Catalog IDs From Archive', ru: 'ID из архива' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens in the last Discovery that came back from markets.archive.db with their old IDs (a market that left and returned).',
            ru: 'Токены в последнем Discovery, вернувшиеся из markets.archive.db со своими старыми ID (рынок ушёл и вернулся).',
          },
        }),
        metric('catalog_last_id', {
          label: { en: 'Catalog Last ID', ru: 'Последний выданный ID' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'The ID counter after the last Discovery. Must only grow; a drop means a broken catalog.',
            ru: 'Счётчик ID после последнего Discovery. Только растёт; падение — сломанный каталог.',
          },
        }),
        metric('catalog_db_rows', {
          label: { en: 'Catalog DB Rows', ru: 'Строк в markets.db' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Rows in the hot markets.db after the last Discovery: active markets plus those retired since the last cleanup. Growth without bound means retired rows are not cleaned up.',
            ru: 'Строк в рабочей markets.db после последнего Discovery: активные рынки плюс выведенные со времени последней чистки. Рост без предела — выведенные строки не чистятся.',
          },
        }),
        metric('catalog_age_s_avg', {
          label: { en: 'Catalog Age Avg (s)', ru: 'Возраст каталога: средн. (с)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Seconds since the current catalog was published, averaged over the minute. Saw-tooth up to DISCOVERY_INTERVAL; going past it means Discovery is failing or stuck.',
            ru: 'Секунды с публикации текущего каталога, среднее за минуту. Пила до DISCOVERY_INTERVAL; выход за него — Discovery падает или завис.',
          },
        }),
        metric('catalog_age_s_max', {
          label: { en: 'Catalog Age Peak (s)', ru: 'Возраст каталога: пик (с)' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Peak catalog age this minute.',
            ru: 'Пик возраста каталога за минуту.',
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
            en: 'How many milliseconds one full Sweep pass took: polling current bid/ask prices for all catalog markets in parallel via CLOB /prices, in batches of a few hundred tokens. Sweep runs without pauses, one pass right after another, so its growth directly slows quotes, the archive and candidate statuses in the book stream.',
            ru: 'Сколько миллисекунд занял один полный проход Sweep — параллельный опрос текущих bid/ask цен по всем рынкам каталога через CLOB /prices, батчами по нескольку сотен токенов. Sweep крутится без пауз: один проход сразу сменяется следующим, поэтому её рост напрямую замедляет котировки, архив и статусы кандидатов в потоке стаканов.',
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
        metric('quote_snapshot_age_s_avg', {
          label: { en: 'Quote Snapshot Age Avg (s)', ru: 'Возраст котировок: средн. (с)' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Seconds since the last complete /prices sweep finished, averaged over the minute. The real freshness of quotes and of the candidate condition.',
            ru: 'Секунды с окончания последнего полного круга /prices, среднее за минуту. Реальная свежесть котировок и условия отбора.',
          },
        }),
        metric('quote_snapshot_age_s_max', {
          label: { en: 'Quote Snapshot Age Peak (s)', ru: 'Возраст котировок: пик (с)' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Peak quote age this minute. Should stay near the sweep duration; growth means sweeps fail or hang.',
            ru: 'Пик возраста котировок за минуту. Должен быть около длительности круга; рост — круги падают или висят.',
          },
        }),
      ],
    },
    {
      id: 'books-circle',
      label: { en: 'Books Circle', ru: 'Круг стаканов' },
      metrics: [
        metric('books_circle_ms_avg', {
          label: { en: 'Books Circle Avg (ms)', ru: 'Круг стаканов: средн. (мс)' },
          color: MetricColor.Teal700,
          aggregation: 'avg',
          description: {
            en: 'Average time of one /books circle this minute: one pass over every token some subscriber needs (own lists plus condition matches), in batches of up to 500. The pause up to BOOKS_MIN_CIRCLE is not included. Growth means a slower exchange or a bigger set (books_circle_tokens).',
            ru: 'Среднее время одного круга /books за минуту: проход по всем токенам, нужным подписчикам (свои списки плюс совпавшие с условием), пачками до 500. Пауза до BOOKS_MIN_CIRCLE не входит. Рост — биржа медленнее или набор больше (books_circle_tokens).',
          },
        }),
        metric('books_circle_ms_max', {
          label: { en: 'Books Circle Peak (ms)', ru: 'Круг стаканов: пик (мс)' },
          color: MetricColor.Teal500,
          aggregation: 'max',
          description: {
            en: 'Longest /books circle this minute. Together with BOOKS_MIN_CIRCLE it bounds how old a book a subscriber can hold.',
            ru: 'Самый долгий круг /books за минуту. Вместе с BOOKS_MIN_CIRCLE ограничивает, насколько старый стакан может быть у подписчика.',
          },
        }),
        metric('books_circle_tokens', {
          label: { en: 'Books Circle Tokens', ru: 'Токенов в круге стаканов' },
          color: MetricColor.Teal700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens the last /books circle covered: the union of all subscribers\' own lists and condition matches.',
            ru: 'Сколько токенов покрыл последний круг /books: объединение своих списков и совпадений условия всех подписчиков.',
          },
        }),
        metric('books_circles', {
          label: { en: 'Books Circles', ru: 'Кругов стаканов' },
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many /books circles finished this minute. With BOOKS_MIN_CIRCLE=10s the norm is about 6. Zero while subscribers exist means the books loop is stuck.',
            ru: 'Сколько кругов /books завершилось за минуту. При BOOKS_MIN_CIRCLE=10s норма около 6. Ноль при живых подписчиках — цикл стаканов встал.',
          },
        }),
        metric('books_requests', {
          label: { en: 'Books Requests', ru: 'Запросы /books' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'HTTP attempts to the exchange /books endpoint this minute, retries included.',
            ru: 'HTTP-попытки к /books биржи за минуту, включая повторы.',
          },
        }),
        metric('books_request_ms_avg', {
          label: { en: 'Books Request Avg (ms)', ru: 'Запрос /books: средн. (мс)' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Average duration of one /books batch request this minute, retries and backoff included.',
            ru: 'Средняя длительность одного пакетного запроса /books за минуту, с повторами и паузами.',
          },
        }),
        metric('books_request_ms_max', {
          label: { en: 'Books Request Peak (ms)', ru: 'Запрос /books: пик (мс)' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          description: {
            en: 'Slowest /books batch request this minute. Spikes point to exchange slowness or retries.',
            ru: 'Самый медленный пакетный запрос /books за минуту. Всплески — медленная биржа или повторы.',
          },
        }),
        metric('books_retries', {
          label: { en: 'Books Retries', ru: 'Повторы /books' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many /books attempts this minute were repeats after an error or a 429.',
            ru: 'Сколько попыток /books за минуту были повторами после ошибки или 429.',
          },
        }),
        metric('books_rate_limited', {
          label: { en: 'Books Rate Limited (429)', ru: '/books: лимит (429)' },
          color: MetricColor.Red500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many /books responses this minute were 429 Too Many Requests. Should stay zero; growth means the circle is too frequent for the exchange limit.',
            ru: 'Сколько ответов /books за минуту были 429 Too Many Requests. Норма — ноль; рост значит, что круг слишком частый для лимита биржи.',
          },
        }),
        metric('books_request_errors', {
          label: { en: 'Books Request Errors', ru: 'Ошибки запросов /books' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many /books batches failed for good this minute after all retries. Their tokens keep the previous book and age (books_age_s_max).',
            ru: 'Сколько пакетов /books окончательно провалились за минуту после всех повторов. Их токены остаются со старым стаканом и стареют (books_age_s_max).',
          },
        }),
        metric('books_bytes', {
          label: { en: 'Books Response Bytes', ru: 'Объём ответов /books' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          description: {
            en: 'Response bytes received from /books this minute.',
            ru: 'Байты ответов /books за минуту.',
          },
        }),
        metric('books_changed', {
          label: { en: 'Books Changed', ru: 'Стаканы изменились' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many fetched books differed from the previous one (by hash) and were sent to subscribers this minute.',
            ru: 'Сколько полученных стаканов отличались от прошлого (по хэшу) и ушли подписчикам за минуту.',
          },
        }),
        metric('books_unchanged', {
          label: { en: 'Books Unchanged', ru: 'Стаканы без изменений' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many fetched books matched the previous one and were not sent. Subscribers learn they are still fresh from the heartbeat.',
            ru: 'Сколько полученных стаканов совпали с прошлым и не отправлялись. О том, что они ещё свежие, подписчик узнаёт из пульса.',
          },
        }),
        metric('books_stale_dropped', {
          label: { en: 'Books Stale Dropped', ru: 'Отброшено старых стаканов' },
          color: MetricColor.Amber500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many fetched books had an older exchange timestamp than the one already held (a lagging replica) and were dropped.',
            ru: 'Сколько полученных стаканов оказались старше уже имеющегося по времени биржи (отставшая реплика) и отброшены.',
          },
        }),
        metric('books_absent', {
          label: { en: 'Books Became Absent', ru: 'Стакан пропал' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many tokens this minute switched to "no book" (the exchange returned nothing for them); subscribers got a no-book frame.',
            ru: 'Сколько токенов за минуту перешли в «стакана нет» (биржа ничего не вернула); подписчики получили кадр «стакана нет».',
          },
        }),
        metric('books_absent_tokens', {
          label: { en: 'Tokens Without Book', ru: 'Токенов без стакана' },
          color: MetricColor.Amber700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens of the current set have no book right now. Usually closed or resolved markets that still sit in some own list.',
            ru: 'Сколько токенов текущего набора сейчас без стакана. Обычно закрытые или разрешённые рынки, ещё сидящие в чьём-то своём списке.',
          },
        }),
        metric('books_age_s_avg', {
          label: { en: 'Oldest Book Check Avg (s)', ru: 'Старейшая проверка стакана: средн. (с)' },
          color: MetricColor.Teal700,
          aggregation: 'avg',
          description: {
            en: 'Seconds since the oldest successful /books check among all tokens of the set, averaged over this minute\'s seconds. Tracks circle time plus BOOKS_MIN_CIRCLE.',
            ru: 'Секунды с самой старой успешной проверки /books среди токенов набора, среднее по секундам минуты. Следует за временем круга плюс BOOKS_MIN_CIRCLE.',
          },
        }),
        metric('books_age_s_max', {
          label: { en: 'Oldest Book Check Peak (s)', ru: 'Старейшая проверка стакана: пик (с)' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Peak of the same age this minute. Growing toward minutes means some tokens are not being refreshed (request errors or a stuck loop); V4 cancels its orders when its own-list age passes 5 minutes.',
            ru: 'Пик того же возраста за минуту. Рост к минутам — часть токенов не обновляется (ошибки запросов или встал цикл); V4 снимает ордера, когда возраст его списка превышает 5 минут.',
          },
        }),
      ],
    },
    {
      id: 'stream',
      label: { en: 'Stream & Subscribers', ru: 'Поток и подписчики' },
      metrics: [
        metric('stream_subscribers', {
          label: { en: 'Stream Subscribers', ru: 'Подписчики потока' },
          color: MetricColor.Violet600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many bots hold an open book stream (V4 now). Not sent when zero: a heartbeat without this metric means nobody is subscribed.',
            ru: 'Сколько ботов держат открытый поток стаканов (сейчас V4). Ноль не отправляется: heartbeat без этой метрики — подписчиков нет.',
          },
        }),
        metric('stream_own_tokens', {
          label: { en: 'Own-List Tokens', ru: 'Токены своих списков' },
          color: MetricColor.Violet600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens in subscribers\' own lists: the tokens where they have orders or shares. Fetched every circle regardless of the condition.',
            ru: 'Токены своих списков подписчиков: где у них ордера или акции. Опрашиваются каждый круг независимо от условия.',
          },
        }),
        metric('stream_match_tokens', {
          label: { en: 'Condition Match Tokens', ru: 'Токены по условию' },
          color: MetricColor.Violet400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens that currently match some subscriber\'s condition (candidates). Tokens held in the grace period after leaving are not counted.',
            ru: 'Токены, совпавшие сейчас с условием какого-либо подписчика (кандидаты). Удерживаемые после выхода в льготный период не считаются.',
          },
        }),
        metric('stream_set_tokens', {
          label: { en: 'Stream Set Tokens', ru: 'Токенов в наборе потока' },
          color: MetricColor.Violet400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Union of all tokens sent to subscribers (own, matched and held). This is what the /books circle polls.',
            ru: 'Объединение всех токенов, отправляемых подписчикам (свои, совпавшие, удерживаемые). Именно их опрашивает круг /books.',
          },
        }),
        metric('stream_tokens_known', {
          label: { en: 'Known Tokens', ru: 'Известных токенов' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens registered in the stream hub since start; references never shrink within a process.',
            ru: 'Токенов, зарегистрированных в хабе потока с запуска; внутри процесса не уменьшается.',
          },
        }),
        metric('stream_conditions_known', {
          label: { en: 'Conditions Known', ru: 'Условие посчитано' },
          color: MetricColor.Green600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: '1 once a full /prices circle has evaluated subscriber conditions. Until then own tokens have status unknown and V4 does not open new buys.',
            ru: '1, когда полный круг /prices посчитал условия подписчиков. До этого свои токены в статусе «неизвестно», V4 не открывает новые покупки.',
          },
        }),
        metric('stream_own_check_age_s_avg', {
          label: { en: 'Own-List Check Age Avg (s)', ru: 'Возраст проверки своего списка: средн. (с)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Age of the oldest successful book check over a subscriber\'s own list: exactly what the v2 heartbeat tells V4. Averaged over this minute\'s seconds.',
            ru: 'Возраст самой старой успешной проверки стакана по своему списку подписчика — ровно то, что пульс v2 сообщает V4. Среднее по секундам минуты.',
          },
        }),
        metric('stream_own_check_age_s_max', {
          label: { en: 'Own-List Check Age Peak (s)', ru: 'Возраст проверки своего списка: пик (с)' },
          color: MetricColor.Red600,
          aggregation: 'max',
          description: {
            en: 'Peak of the same age. At 300 s V4 treats books as stale and cancels all its orders, even with the stream alive.',
            ru: 'Пик того же возраста. На 300 с V4 считает стаканы устаревшими и снимает все ордера, даже при живом потоке.',
          },
        }),
        metric('stream_outbox_bytes_avg', {
          label: { en: 'Outbox Avg', ru: 'Очередь отправки: средн.' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          description: {
            en: 'Bytes waiting to be written to the largest subscriber connection, averaged over this minute\'s seconds.',
            ru: 'Байты, ждущие записи в самое загруженное соединение подписчика, среднее по секундам минуты.',
          },
        }),
        metric('stream_outbox_bytes_max', {
          label: { en: 'Outbox Peak', ru: 'Очередь отправки: пик' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'Peak outbox of any subscriber this minute. Reaching the limit drops the subscriber (stream_subs_dropped).',
            ru: 'Пик очереди отправки любого подписчика за минуту. При достижении лимита подписчик отключается (stream_subs_dropped).',
          },
        }),
        metric('stream_disconnects', {
          label: { en: 'Stream Disconnects', ru: 'Отключения потока' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Subscriber connections that closed this minute (the subscriber left, a write failed, or the outbox overflowed). Each is followed by a V4 reconnect.',
            ru: 'Соединения подписчиков, закрытые за минуту (подписчик ушёл, ошибка записи, переполнение очереди). За каждым следует переподключение V4.',
          },
        }),
        metric('stream_subs_dropped', {
          label: { en: 'Subscribers Dropped (Overflow)', ru: 'Отключено за переполнение' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Subscribers dropped this minute because their outbox overflowed: the client reads slower than books change.',
            ru: 'Подписчики, отключённые за минуту из-за переполнения очереди: клиент читает медленнее, чем меняются стаканы.',
          },
        }),
        metric('stream_subscribe_rejected', {
          label: { en: 'Subscribe Rejected', ru: 'Отказы в подписке' },
          color: MetricColor.Red500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Subscribe attempts refused this minute: too many subscribers or an own list over the limit.',
            ru: 'Попытки подписки, отклонённые за минуту: слишком много подписчиков или свой список больше лимита.',
          },
        }),
        metric('stream_set_limit_hits', {
          label: { en: 'Set Limit Hits', ru: 'Упор в лимит набора' },
          color: MetricColor.Red500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a token could not join a subscriber\'s set because the set limit was reached.',
            ru: 'Сколько раз за минуту токен не попал в набор подписчика из-за лимита набора.',
          },
        }),
      ],
    },
    {
      id: 'condition',
      label: { en: 'Candidate Condition', ru: 'Условие отбора' },
      metrics: [
        metric('stream_condition_matched', {
          label: { en: 'Condition: Matched', ru: 'Условие: прошли' },
          color: MetricColor.Green600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens that passed subscriber conditions on the last full /prices circle, summed over subscribers. Replaces V4\'s candidates_stage1_total minus drops.',
            ru: 'Токены, прошедшие условия подписчиков на последнем полном круге /prices, сумма по подписчикам. Замена кандидатам первой стадии V4.',
          },
        }),
        metric('stream_condition_dropped_date_like', {
          label: { en: 'Condition Dropped: Date-Like', ru: 'Условие отсеяло: похожие на дату' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: market looks like a daily or dated event (excluded by the subscriber). Summed over subscribers. Replaces V4 candidates_stage1_dropped_date_like.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: рынок похож на ежедневное или датированное событие (исключено подписчиком). Сумма по подписчикам. Замена candidates_stage1_dropped_date_like в V4.',
          },
        }),
        metric('stream_condition_dropped_no_price', {
          label: { en: 'Condition Dropped: No Price', ru: 'Условие отсеяло: нет цены' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: no valid bid and ask in the /prices quote. Summed over subscribers. Replaces V4 candidates_stage1_dropped_no_price.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: нет корректных bid и ask в котировке /prices. Сумма по подписчикам. Замена candidates_stage1_dropped_no_price в V4.',
          },
        }),
        metric('stream_condition_dropped_bid_range', {
          label: { en: 'Condition Dropped: Bid Range', ru: 'Условие отсеяло: диапазон bid' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: bid outside the allowed range. Summed over subscribers. Replaces V4 candidates_stage1_dropped_bid_range.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: bid вне допустимого диапазона. Сумма по подписчикам. Замена candidates_stage1_dropped_bid_range в V4.',
          },
        }),
        metric('stream_condition_dropped_spread', {
          label: { en: 'Condition Dropped: Spread', ru: 'Условие отсеяло: спред' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: spread outside the allowed range. Summed over subscribers. Replaces V4 candidates_stage1_dropped_spread.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: спред вне допустимого диапазона. Сумма по подписчикам. Замена candidates_stage1_dropped_spread в V4.',
          },
        }),
        metric('stream_condition_dropped_volume', {
          label: { en: 'Condition Dropped: Volume', ru: 'Условие отсеяло: объём' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: market volume below the minimum. Summed over subscribers. Replaces V4 candidates_stage1_dropped_volume.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: объём рынка ниже минимума. Сумма по подписчикам. Замена candidates_stage1_dropped_volume в V4.',
          },
        }),
        metric('stream_condition_dropped_missing_dates', {
          label: { en: 'Condition Dropped: Missing Dates', ru: 'Условие отсеяло: нет дат' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: start or end date missing. Summed over subscribers. Replaces V4 candidates_stage1_dropped_missing_dates.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: нет даты начала или окончания. Сумма по подписчикам. Замена candidates_stage1_dropped_missing_dates в V4.',
          },
        }),
        metric('stream_condition_dropped_days_to_end', {
          label: { en: 'Condition Dropped: Days To End', ru: 'Условие отсеяло: дней до конца' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: too few days left until the market ends. Summed over subscribers. Replaces V4 candidates_stage1_dropped_days_to_end.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: слишком мало дней до окончания рынка. Сумма по подписчикам. Замена candidates_stage1_dropped_days_to_end в V4.',
          },
        }),
        metric('stream_condition_dropped_market_age', {
          label: { en: 'Condition Dropped: Market Age', ru: 'Условие отсеяло: возраст рынка' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens dropped on the last full /prices circle: market is younger than the minimum age. Summed over subscribers. Replaces V4 candidates_stage1_dropped_market_age.',
            ru: 'Токены, отсеянные на последнем полном круге /prices: рынок моложе минимального возраста. Сумма по подписчикам. Замена candidates_stage1_dropped_market_age в V4.',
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
            en: 'How long publishing a finished UTC day took: collapsing that day\'s pending sweep files into the per-minute and hourly parquet files plus the manifest. Fires once a day, shortly after 00:00 UTC.',
            ru: 'Сколько заняла публикация завершённого UTC-дня: свёртка промежуточных файлов кругов в поминутный и почасовой parquet плюс манифест. Срабатывает раз в сутки, вскоре после 00:00 UTC.',
          },
        }),
        metric('archive_minute_rows', {
          label: { en: 'Archive Minute Rows', ru: 'Строки минутного архива' },
          color: MetricColor.Pink600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Per-minute quote rows in the daily parquet just published.',
            ru: 'Строк поминутных котировок в только что опубликованном суточном parquet.',
          },
        }),
        metric('archive_hour_rows', {
          label: { en: 'Archive Hour Rows', ru: 'Строки часового архива' },
          color: MetricColor.Pink600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Hourly OHLC bar rows (open/high/low/close for bid and ask per hour) in the daily parquet just published.',
            ru: 'Строк часовых OHLC-баров (open/high/low/close по bid и ask за час) в только что опубликованном суточном parquet.',
          },
        }),
        metric('archive_publish_errors', {
          label: { en: 'Archive Publish Errors', ru: 'Ошибки публикации архива' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times publishing a day failed. The error stops the whole process, so this counter points at the cause of a crash before you read the server logs.',
            ru: 'Сколько раз публикация дня закончилась ошибкой. Ошибка останавливает весь процесс, поэтому счётчик подсказывает причину падения до чтения логов сервера.',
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
        metric('archive_pending_files', {
          label: { en: 'Archive Pending Files', ru: 'Файлов ждут выгрузки' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many per-sweep pending files were collapsed into the day just published (about 8,600 a day at one sweep per 10 s).',
            ru: 'Сколько промежуточных файлов кругов свёрнуто в только что опубликованный день (около 8 600 в сутки при круге раз в 10 с).',
          },
        }),
        metric('archive_late_samples', {
          label: { en: 'Archive Late Samples', ru: 'Опоздавшие замеры архива' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Quote samples that arrived for a day already finalized and were dropped from the archive.',
            ru: 'Замеры котировок, пришедшие за уже закрытый день и не попавшие в архив.',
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
            en: 'Requests to the legacy /v1/spread-candidates endpoint this minute. Since V4 switched to the book stream (plan 57) nobody calls it, so absence is normal; the endpoint is removed after the stream proves stable.',
            ru: 'Запросы к старому эндпоинту /v1/spread-candidates за минуту. С переходом V4 на поток стаканов (план 57) его никто не вызывает, отсутствие метрики — норма; эндпоинт удаляется, когда поток подтвердит стабильность.',
          },
        }),
        metric('candidate_requests_stale_snapshot', {
          label: { en: 'Candidate Requests: Stale Snapshot', ru: 'Запросы кандидатов: устаревший снапшот' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Legacy endpoint requests answered 503 because the quote snapshot was older than CANDIDATE_MAX_AGE or missing. Normally absent: V4 uses the stream.',
            ru: 'Запросы к старому эндпоинту с ответом 503: снимок котировок старше CANDIDATE_MAX_AGE или отсутствует. В норме метрики нет: V4 работает через поток.',
          },
        }),
        metric('candidate_requests_invalid', {
          label: { en: 'Candidate Requests: Invalid', ru: 'Запросы кандидатов: невалидные' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Legacy endpoint requests answered 400 because the candidate profile failed to decode or validate. Normally absent: V4 uses the stream.',
            ru: 'Запросы к старому эндпоинту с ответом 400: профиль кандидата не прошёл декодирование или проверку. В норме метрики нет: V4 работает через поток.',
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
            en: '1 if the last start found active markets in markets.db and went straight to sweeps, with the first Discovery shortly after. Absent (0) if the DB was empty and the start waited for a full Discovery first.',
            ru: '1 — последний старт нашёл активные рынки в markets.db и сразу начал круги, первый Discovery вскоре после. Нет метрики (0) — база была пустой, и старт сначала ждал полного Discovery.',
          },
        }),
        metric('catalog_open_ms', {
          label: { en: 'Catalog Open (ms)', ru: 'Открытие каталога (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          description: {
            en: 'How long opening the catalog took at the last start: migrations, archive check and loading active markets. About 9 s on the compact catalog; the old binary spent ~13 minutes on a full integrity check.',
            ru: 'Сколько заняло открытие каталога при последнем старте: миграции, проверка архива, загрузка активных рынков. Около 9 с на компактном каталоге; старый бинарник тратил ~13 минут на полную проверку целостности.',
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
        metric('gauges_stale_minutes', {
          label: { en: 'Gauges Stale Minutes', ru: 'Минут без новых gauge' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Minutes since any gauge was last written. The stream ticker writes gauges every second, so for this bot it is always absent; freshness is shown by quote_snapshot_age_s and catalog_age_s instead.',
            ru: 'Минут с последней записи любого gauge. Тикер потока пишет gauges каждую секунду, поэтому у этого бота метрики нет; свежесть показывают quote_snapshot_age_s и catalog_age_s.',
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
            en: 'RSS of the bot process at the last 5-second sample of the minute. The peak is in process_rss_bytes_max.',
            ru: 'RSS процесса бота на последнем 5-секундном замере минуты. Пик — в process_rss_bytes_max.',
          },
        }),
        metric('process_rss_bytes_max', {
          label: { en: 'Bot RSS Peak', ru: 'RSS бота: пик' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          description: {
            en: 'Peak RSS among this minute\'s 5-second samples. Shows the Discovery spike (about 800 MB) that the last-value metric hides.',
            ru: 'Пиковый RSS среди 5-секундных замеров минуты. Показывает всплеск Discovery (около 800 МБ), который прячет метрика последнего значения.',
          },
        }),
      ],
    },
    {
      id: 'removed',
      label: { en: 'Removed', ru: 'Удалённые' },
      metrics: [
        metric('catalog_recovered_from_previous', {
          label: { en: 'Catalog Recovered From Previous', ru: 'Каталог восстановлен из предыдущего' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: the catalog is one SQLite DB opened at start (catalog_open_ms)',
            ru: 'Замены нет: каталог — одна SQLite-база, открываемая при старте (catalog_open_ms)',
          },
          description: {
            en: 'Former recovery of the catalog from the previous generation. The bot no longer sends it.',
            ru: 'Прежнее восстановление каталога из предыдущего поколения. Бот её больше не шлёт.',
          },
        }),
      ],
    },
  ],
};
