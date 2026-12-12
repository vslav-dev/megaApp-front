import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

// mm-bot — reward-farming POC на Polymarket (mm-bot/plans/05-reward-farming-poc.implementation-plan.md).
// Не предсказывает цену рынка: читает листинг Polymarket Liquidity Rewards, входит в узкую
// ценовую полосу почти на всех подходящих по бюджету рынках, держит позицию через buy/flip-to-sell
// цикл. Источник дохода — Liquidity Rewards + Maker Rebates; сама торговля (спред) в среднем
// убыточна из-за adverse selection, это ожидаемо и заложено в гипотезу POC. Терминология и разбивка
// причин — mm-bot/plans/06-unified-observability.implementation-plan.md. Отдельный кошелёк
// (FUNDER_ADDRESS), не пересекается со spread-capture-bot v3/v4.
export const MM_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'mm-bot',
  groups: [
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'A technical liveness mark: 1 in every minute snapshot, regardless of trading activity.',
            ru: 'Техническая отметка живости процесса — 1 в каждом минутном снепшоте, независимо от торговой активности.',
          },
        }),
        metric('cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Ошибки цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many place/cancel/replace attempts on the exchange ended with an error per minute. Zero means all attempts succeeded.',
            ru: 'Сколько раз за минуту попытка place/cancel/replace на бирже закончилась ошибкой. Ноль — все попытки прошли успешно.',
          },
        }),
        metric('reconcile_failures', {
          label: { en: 'Reconcile Failures', ru: 'Сбои сверки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times an attempt to process a round-robin chunk, a dust sweep or an account-state refresh could not even start (base data failed to load). The breakdown by cause is in reconcile_failures_cycle_chunk/_dust_sweep_reconcile/_account_state_refresh.',
            ru: 'Сколько раз попытка обработать чанк round-robin, dust-sweep или обновить account-state вообще не смогла начаться (не загрузились базовые данные). Разбивка по причине — в reconcile_failures_cycle_chunk/_dust_sweep_reconcile/_account_state_refresh.',
          },
        }),
        metric('reconcile_failures_cycle_chunk', {
          label: { en: 'Reconcile Failures: Cycle Chunk', ru: 'Сбои сверки: чанк цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of reconcile_failures: loading the books or reconciling one REST chunk (≤BOOKS_CHUNK_SIZE tokens) of the round-robin pass failed.',
            ru: 'Из reconcile_failures — сорвалась загрузка стаканов/reconcile одного REST-чанка (≤BOOKS_CHUNK_SIZE токенов) round-robin обхода.',
          },
        }),
        metric('reconcile_failures_dust_sweep_reconcile', {
          label: { en: 'Reconcile Failures: Dust Sweep', ru: 'Сбои сверки: уборка пыли' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of reconcile_failures: the hourly dust-sweep pass (liquidating leftover position dust) failed.',
            ru: 'Из reconcile_failures — сорвался часовой проход dust-sweep (ликвидация мусорных остатков позиций).',
          },
        }),
        metric('reconcile_failures_account_state_refresh', {
          label: { en: 'Reconcile Failures: Account State', ru: 'Сбои сверки: состояние счёта' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of reconcile_failures: the account-state refresh (balance/positions/orders) failed. The cache stays stale until the next successful refresh.',
            ru: 'Из reconcile_failures — сорвалось обновление account-state (баланс/позиции/ордера). Кэш остаётся устаревшим до следующего успешного обновления.',
          },
        }),
        metric('trading_halted', {
          label: { en: 'Trading Halted', ru: 'Торговля остановлена' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Global stop gate: 1 if the exchange recently answered 503 often enough for the bot to pause new place/replace; 0 normally.',
            ru: 'Глобальный стоп-гейт: 1, если биржа недавно отвечала 503 достаточно часто, чтобы бот приостановил новые place/replace — 0 в норме.',
          },
        }),
        metric('ms_since_last_mutation', {
          label: { en: 'Time Since Last Mutation (ms)', ru: 'Время с последней мутации (мс)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          unit: 'durationMs',
          description: {
            en: 'How many milliseconds have passed since the last real order change on the exchange (confirmed place/cancel). A steadily growing value (hours) means the bot has not changed anything on the exchange for a long time.',
            ru: 'Сколько миллисекунд прошло с последнего реального изменения ордера на бирже (подтверждённые place/cancel). Устойчиво растущее значение (часы) — бот давно ничего не меняет на бирже.',
          },
        }),
      ],
    },
    {
      id: 'account-value',
      label: { en: 'Account Value', ru: 'Стоимость счёта' },
      metrics: [
        metric('free_cash', {
          label: { en: 'Free Cash', ru: 'Свободные деньги' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'How much live money (USD) is free in the account right now: not spent on positions and not reserved for open orders.',
            ru: 'Сколько живых денег (USD) свободно на счету прямо сейчас — не потрачено на позиции, не зарезервировано под открытые ордера.',
          },
        }),
        metric('collateral_balance', {
          label: { en: 'Collateral Balance', ru: 'Баланс обеспечения' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Raw USDC balance in the account, before the allowance cap is subtracted. Used to compute entry_price_ceiling_pts from CASH_PRICE_LADDER.',
            ru: 'Сырой баланс USDC на счету, до вычета allowance-cap. Используется для расчёта entry_price_ceiling_pts по CASH_PRICE_LADDER.',
          },
        }),
        metric('entry_price_ceiling_pts', {
          label: { en: 'Entry Price Ceiling (pts)', ru: 'Потолок цены входа (п.)' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Capital halt gate: the current entry price ceiling in points, computed from the CASH_PRICE_LADDER based on collateral_balance. The less free money, the lower the ceiling, down to fully blocking new buys at the zero rung. Not to be confused with ENTRY_PRICE_BAND_LOW/HIGH, which is a separate, independent entry price filter.',
            ru: 'Capital halt-gate: текущий потолок цены входа в пунктах, вычисленный по лестнице CASH_PRICE_LADDER на основе collateral_balance — чем меньше свободных денег, тем ниже потолок, вплоть до полной блокировки новых покупок на нулевой ступени. Не путать с ENTRY_PRICE_BAND_LOW/HIGH — это отдельный, независимый ценовой фильтр входа.',
          },
        }),
        metric('estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Оценка стоимости счёта' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'free_cash plus the estimated value of open positions from the last cached books (estimated_open_positions_value).',
            ru: 'free_cash + оценочная стоимость открытых позиций по последним закэшированным стаканам (estimated_open_positions_value).',
          },
        }),
        metric('estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Оценка стоимости открытых позиций' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Estimated liquidation value of all open positions from the last cached bid books (not a REST request: computed from books already loaded by the regular round-robin/dust-sweep pass).',
            ru: 'Оценочная ликвидационная стоимость всех открытых позиций по последним закэшированным bid-стаканам (не REST-запрос — считается из книг, уже загруженных обычным round-robin/dust-sweep проходом).',
          },
        }),
        metric('open_positions_no_book_count', {
          label: { en: 'Open Positions: No Book', ru: 'Открытые позиции: нет стакана' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many open positions currently have no cached book at all; their value cannot be computed, so the estimate is understated by their size.',
            ru: 'Сколько открытых позиций сейчас вообще без закэшированного стакана — их стоимость посчитать нельзя, оценка занижена на их объём.',
          },
        }),
        metric('open_positions_empty_bid_count', {
          label: { en: 'Open Positions: Empty Bid', ru: 'Открытые позиции: пустой бид' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many open positions currently have a book but not a single bid in it: effectively unsellable positions at this moment.',
            ru: 'Сколько открытых позиций сейчас со стаканом, но без единой bid-заявки в нём — фактически неликвидируемая позиция на этот момент.',
          },
        }),
        metric('open_positions_partial_depth_count', {
          label: { en: 'Open Positions: Partial Depth', ru: 'Открытые позиции: неполная глубина' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many open positions are larger than the total depth of the book's bid side: a real sale would have to push the price below the top bid.",
            ru: 'Сколько открытых позиций крупнее суммарной глубины bid-стороны стакана — при реальной продаже пришлось бы просаживать цену ниже топ-бида.',
          },
        }),
        metric('open_positions_uncovered_shares', {
          label: { en: 'Open Positions: Uncovered (shares)', ru: 'Открытые позиции: непокрыто (шер)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Total size in contracts not covered by a live sell order, summed over all positions, not per market.',
            ru: 'Суммарный объём в контрактах, не покрытый живой заявкой на продажу — сумма по всем позициям, не по одному рынку.',
          },
        }),
        metric('open_positions_stale_book_count', {
          label: { en: 'Open Positions: Stale Book', ru: 'Открытые позиции: устаревший стакан' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many open positions are valued from a book older than three VALUATION_SWEEP_INTERVAL intervals: the token dropped out of the round-robin worklist long ago, or its books request keeps failing.',
            ru: 'Сколько открытых позиций оценены по стакану старше трёх интервалов VALUATION_SWEEP_INTERVAL — токен давно выпал из worklist round-robin обхода или его books-запрос стабильно падает.',
          },
        }),
      ],
    },
    {
      id: 'rewards',
      label: { en: 'Rewards & Rebates', ru: 'Награды и ребейты' },
      metrics: [
        metric('liquidity_rewards_today_usd', {
          label: { en: 'Liquidity Rewards: Today', ru: 'Награды за ликвидность: сегодня' },
          color: MetricColor.Teal700,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'The main signal of the POC hypothesis: how many $ of Liquidity Rewards Polymarket credited today (UTC), read directly from /rewards/user/total. Usually $0 until the evening settlement; what matters is not the amount but that polling runs steadily without rewards_poll_failed.',
            ru: 'Главный сигнал гипотезы POC — сколько $ Liquidity Rewards Polymarket начислил за сегодня (UTC), читается напрямую из /rewards/user/total. Обычно $0 до вечернего сеттлмента — важна не величина, а то, что поллинг стабильно идёт без rewards_poll_failed.',
          },
        }),
        metric('liquidity_rewards_yesterday_usd', {
          label: { en: 'Liquidity Rewards: Yesterday', ru: 'Награды за ликвидность: вчера' },
          color: MetricColor.Teal700,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: "The same for yesterday (UTC): a reliable, already settled reference while today's figure is still accumulating.",
            ru: 'То же самое за вчера (UTC) — надёжный, уже settled ориентир, пока сегодняшняя цифра ещё копится.',
          },
        }),
        metric('maker_rebates_today_usd', {
          label: { en: 'Maker Rebates: Today', ru: 'Ребейты мейкера: сегодня' },
          color: MetricColor.Teal500,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'A secondary POC income source: how many $ of Maker Rebates were credited today (UTC), read from /rebates/current.',
            ru: 'Второстепенный источник дохода POC — сколько $ Maker Rebates начислено за сегодня (UTC), читается из /rebates/current.',
          },
        }),
        metric('maker_rebates_yesterday_usd', {
          label: { en: 'Maker Rebates: Yesterday', ru: 'Ребейты мейкера: вчера' },
          color: MetricColor.Teal500,
          unit: 'money',
          aggregation: 'last',
          description: { en: 'The same for yesterday (UTC).', ru: 'То же самое за вчера (UTC).' },
        }),
        metric('rewards_poll_success_total', {
          label: { en: 'Rewards Poll Success', ru: 'Опрос наград: успех' },
          color: MetricColor.Teal700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the rewards/rebates poll (REWARDS_POLL_INTERVAL) fully succeeded, all 4 requests.',
            ru: 'Сколько раз за минуту опрос rewards/rebates (REWARDS_POLL_INTERVAL) прошёл полностью успешно, все 4 запроса.',
          },
        }),
        metric('rewards_poll_partial_failure_total', {
          label: { en: 'Rewards Poll Partial Failure', ru: 'Опрос наград: частичный сбой' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times at least one of the 4 rewards/rebates poll requests ended with an error; earlier successful gauges are not overwritten in that case.',
            ru: 'Сколько раз хотя бы один из 4 запросов опроса rewards/rebates закончился ошибкой — предыдущие успешные гейджи в этом случае не перезаписываются.',
          },
        }),
      ],
    },
    {
      id: 'reward-markets',
      label: { en: 'Reward Markets Scan', ru: 'Скан рынков с наградами' },
      metrics: [
        metric('reward_markets_scan_success_total', {
          label: { en: 'Reward Markets Scan Success', ru: 'Скан рынков с наградами: успех' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the periodic scan of the Polymarket Liquidity Rewards listing (REWARD_MARKETS_RESCAN_INTERVAL, 15 minutes by default) completed successfully and updated the cache.',
            ru: 'Сколько раз periodic-скан листинга Polymarket Liquidity Rewards (REWARD_MARKETS_RESCAN_INTERVAL, по умолчанию 15 минут) успешно завершился и обновил кэш.',
          },
        }),
        metric('reward_markets_scan_failed_total', {
          label: { en: 'Reward Markets Scan Failed', ru: 'Скан рынков с наградами: сбой' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the listing scan failed entirely; the cache is not updated in that case and the bot keeps working from the previous one.',
            ru: 'Сколько раз скан листинга упал целиком — кэш в этом случае не обновляется, бот продолжает работать по предыдущему.',
          },
        }),
        metric('reward_markets_scan_pool_size', {
          label: { en: 'Reward Markets Pool Size', ru: 'Пул рынков с наградами' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market rows came from the whole /rewards/user/markets listing in the last scan, before any filtering.',
            ru: 'Сколько всего строк рынков пришло со всего листинга /rewards/user/markets в последнем скане, до какой-либо фильтрации.',
          },
        }),
        metric('reward_markets_scan_candidates', {
          label: { en: 'Reward Markets Candidates', ru: 'Кандидаты из рынков с наградами' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens (YES+NO for each market) passed the rough listing filters (active program, daily rate, competitiveness, wide price band) in the last scan, before the exact check against the live book.',
            ru: 'Сколько токенов (YES+NO по каждому рынку) прошли грубые фильтры листинга (программа активна, дневная ставка, конкурентность, широкая ценовая полоса) в последнем скане — ещё до точной проверки по живому стакану.',
          },
        }),
        metric('reward_markets_scan_duration_ms', {
          label: { en: 'Reward Markets Scan Duration (ms)', ru: 'Длительность скана рынков с наградами (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'How many milliseconds one full paged pass over the listing took: a heavy request, usually tens of seconds for thousands of markets.',
            ru: 'Сколько миллисекунд занял один полный постраничный обход листинга — тяжёлый запрос, обычно десятки секунд на тысячи рынков.',
          },
        }),
      ],
    },
    {
      id: 'cycle',
      label: { en: 'Candidates, Worklist and Performance', ru: 'Кандидаты, рабочий список и производительность' },
      metrics: [
        metric('candidates_total', {
          label: { en: 'Candidates Total', ru: 'Всего кандидатов' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens in the last completed round-robin pass actually passed the exact check against the live book (is_candidate=true); buy decisions are made from them.',
            ru: 'Сколько токенов в последнем завершённом проходе round-robin реально прошли точную проверку по живому стакану (is_candidate=true) — из них и формируются buy-решения.',
          },
        }),
        metric('worklist_size', {
          label: { en: 'Worklist Size', ru: 'Размер рабочего списка' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Total worklist size of the last pass: candidates ∪ own open orders ∪ inventory, before the TOKEN_ID_FILTER_SUFFIXES filter.',
            ru: 'Общий размер рабочего списка последнего прохода: кандидаты ∪ свои открытые ордера ∪ инвентарь, до фильтра TOKEN_ID_FILTER_SUFFIXES.',
          },
        }),
        metric('filtered_out', {
          label: { en: 'Filtered Out', ru: 'Отфильтровано' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many tokens per minute were cut off by the debug TOKEN_ID_FILTER_SUFFIXES, used to temporarily run the bot on a narrow subset of markets. Zero means the filter is off.',
            ru: 'Сколько токенов за минуту отсечено отладочным TOKEN_ID_FILTER_SUFFIXES — используется, чтобы временно погонять бота на узком подмножестве рынков. Ноль — фильтр выключен.',
          },
        }),
        metric('books_missing', {
          label: { en: 'Missing Books', ru: 'Нет стаканов' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'For how many tokens in the last pass the book could not be fetched; without it no decision is made for the token, and it is skipped in this pass.',
            ru: 'Сколько токенов в последнем проходе не удалось получить стакан — без него решение по токену не принимается, он пропускается в этом проходе.',
          },
        }),
        metric('reconcile_cycles', {
          label: { en: 'Reconcile Cycles', ru: 'Циклы сверки' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many full round-robin passes over the whole worklist the bot completed per minute (bounded from below by MIN_CYCLE_INTERVAL).',
            ru: 'Сколько полных проходов round-robin обхода всего worklist бот завершил за минуту (ограничено снизу MIN_CYCLE_INTERVAL).',
          },
        }),
        metric('cycle_chunks_total', {
          label: { en: 'Cycle Chunks', ru: 'Чанки цикла' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many REST chunks (≤BOOKS_CHUNK_SIZE tokens) the round-robin pass processed per minute.',
            ru: 'Сколько REST-чанков (≤BOOKS_CHUNK_SIZE токенов) round-robin обход обработал за минуту.',
          },
        }),
        metric('cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Длительность цикла (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'How many milliseconds one full round-robin pass over the whole worklist took, from start to the last chunk.',
            ru: 'Сколько миллисекунд занял один полный проход round-robin обхода всего worklist, от старта до последнего чанка.',
          },
        }),
        metric('cycle_chunk_size_avg', {
          label: { en: 'Cycle Chunk Size: Avg', ru: 'Размер чанка цикла: средн.' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Average REST chunk size per minute, usually close to BOOKS_CHUNK_SIZE.',
            ru: 'Средний размер REST-чанка за минуту — обычно близко к BOOKS_CHUNK_SIZE.',
          },
        }),
        metric('cycle_chunk_size_max', {
          label: { en: 'Cycle Chunk Size: Max', ru: 'Размер чанка цикла: макс.' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          integerValued: true,
          description: { en: 'The largest REST chunk per minute.', ru: 'Самый большой REST-чанк за минуту.' },
        }),
        metric('cycle_chunk_ms_avg', {
          label: { en: 'Cycle Chunk Duration: Avg (ms)', ru: 'Длительность чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Average processing time of one chunk per minute (books plus decisions).',
            ru: 'Средняя длительность обработки одного чанка за минуту (стаканы + принятие решений).',
          },
        }),
        metric('cycle_chunk_ms_max', {
          label: { en: 'Cycle Chunk Duration: Max (ms)', ru: 'Длительность чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          unit: 'durationMs',
          description: {
            en: 'The longest processing of one chunk per minute.',
            ru: 'Самая долгая обработка одного чанка за минуту.',
          },
        }),
        metric('cycle_chunk_books_ms_avg', {
          label: { en: 'Cycle Chunk Books: Avg (ms)', ru: 'Стаканы чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Part of cycle_chunk_ms_avg: how long the REST /books request inside a chunk took on average.',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем занял именно REST-запрос /books внутри чанка.',
          },
        }),
        metric('cycle_chunk_books_ms_max', {
          label: { en: 'Cycle Chunk Books: Max (ms)', ru: 'Стаканы чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          unit: 'durationMs',
          description: {
            en: 'The longest REST /books request inside one chunk per minute.',
            ru: 'Самый долгий REST-запрос /books внутри одного чанка за минуту.',
          },
        }),
        metric('cycle_chunk_reconcile_ms_avg', {
          label: { en: 'Cycle Chunk Reconcile: Avg (ms)', ru: 'Сверка чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Part of cycle_chunk_ms_avg: how long making and executing decisions for a chunk took on average (without loading books).',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем заняло принятие и исполнение решений по чанку (без загрузки стаканов).',
          },
        }),
        metric('cycle_chunk_reconcile_ms_max', {
          label: { en: 'Cycle Chunk Reconcile: Max (ms)', ru: 'Сверка чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          unit: 'durationMs',
          description: {
            en: 'The longest decision execution for one chunk per minute.',
            ru: 'Самое долгое исполнение решений по одному чанку за минуту.',
          },
        }),
      ],
    },
    {
      id: 'dust-sweep',
      label: { en: 'Dust Sweep', ru: 'Уборка пыли' },
      metrics: [
        metric('dust_sweep_batches_total', {
          label: { en: 'Dust Sweep Batches', ru: 'Пакеты уборки пыли' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many dust-sweep passes per hour found real candidates for liquidating leftover dust.',
            ru: 'Сколько раз за час прошёл dust-sweep проход, у которого нашлись реальные кандидаты на ликвидацию мусорного остатка.',
          },
        }),
        metric('dust_sweep_size', {
          label: { en: 'Dust Sweep Size', ru: 'Размер уборки пыли' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens were in the last dust-sweep pass.',
            ru: 'Сколько токенов было в последнем dust-sweep проходе.',
          },
        }),
        metric('dust_sweep_ms', {
          label: { en: 'Dust Sweep Duration (ms)', ru: 'Длительность уборки пыли (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'How many milliseconds one hourly dust-sweep pass took (DUST_SWEEP_INTERVAL).',
            ru: 'Сколько миллисекунд занял один часовой проход dust-sweep (DUST_SWEEP_INTERVAL).',
          },
        }),
      ],
    },
    {
      id: 'redeem',
      label: { en: 'Redeem', ru: 'Погашение' },
      metrics: [
        metric('redeem_sweep_redeemed_total', {
          label: { en: 'Redeem: Redeemed', ru: 'Погашение: погашено' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many resolved positions the bot successfully closed through the Relayer over the period (REDEEM_INTERVAL).',
            ru: 'Сколько разрешившихся (resolved) позиций бот успешно закрыл через Relayer за период (REDEEM_INTERVAL).',
          },
        }),
        metric('redeem_sweep_failed_total', {
          label: { en: 'Redeem: Failed', ru: 'Погашение: сбой' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to close a resolved position ended with a Relayer error.',
            ru: 'Сколько попыток закрыть разрешившуюся позицию закончились ошибкой Relayer.',
          },
        }),
        metric('redeem_sweep_fetch_failed_total', {
          label: { en: 'Redeem: Fetch Failed', ru: 'Погашение: сбой загрузки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the list of redeemable positions could not even be loaded, before any redeem attempt.',
            ru: 'Сколько раз не удалось даже загрузить список разрешимых позиций — до попытки редима.',
          },
        }),
        metric('redeem_sweep_realized_pnl_total', {
          label: { en: 'Redeem: Realized PnL', ru: 'Погашение: реализованный PnL' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'sum',
          description: {
            en: 'Total realized PnL (USD) for positions redeemed over the period; may be negative.',
            ru: 'Суммарный реализованный PnL (USD) по редимнутым за период позициям — может быть отрицательным.',
          },
        }),
        metric('redeem_sweep_redeemable_found', {
          label: { en: 'Redeem: Redeemable Found', ru: 'Погашение: найдено к погашению' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many redeemable positions were found in the last redeem pass.',
            ru: 'Сколько разрешимых позиций найдено в последнем redeem-проходе.',
          },
        }),
        metric('redeem_sweep_ms', {
          label: { en: 'Redeem Sweep Duration (ms)', ru: 'Длительность свипа погашения (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'How many milliseconds one redeem pass took.',
            ru: 'Сколько миллисекунд занял один redeem-проход.',
          },
        }),
      ],
    },
    {
      id: 'account-state',
      label: { en: 'Account State', ru: 'Состояние счёта' },
      metrics: [
        metric('account_state_refresh_total', {
          label: { en: 'Account State Refreshes', ru: 'Обновления состояния счёта' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the account state (balance/positions) was successfully refreshed from the exchange: on a trade, a WS reconnect, the start, or the hourly ceiling.',
            ru: 'Сколько раз account-state (баланс/позиции) был успешно обновлён с биржи — по сделке, реконнекту WS, старту или часовому потолку.',
          },
        }),
        metric('account_state_refresh_ms', {
          label: { en: 'Account State Refresh Duration (ms)', ru: 'Длительность обновления состояния счёта (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'How many milliseconds one account-state refresh took.',
            ru: 'Сколько миллисекунд заняло одно обновление account-state.',
          },
        }),
        metric('account_state_pending_confirmation_total', {
          label: { en: 'Account State Pending Confirmation', ru: 'Состояние счёта: ждёт подтверждения' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times a token was paused because of an unconfirmed cancel/replace/place outcome; the real order state is unknown until the next full account-state refresh.',
            ru: 'Сколько раз токен поставлен на паузу из-за неподтверждённого исхода cancel/replace/place — реальное состояние заявки неизвестно до следующего полного обновления account-state.',
          },
        }),
      ],
    },
    {
      id: 'orders',
      label: { en: 'Orders and Trades', ru: 'Ордера и сделки' },
      metrics: [
        metric('orders_total', {
          label: { en: 'Open Orders', ru: 'Открытые ордера' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many orders are actually resting on the exchange right now, according to the exchange.',
            ru: 'Сколько ордеров сейчас реально стоит на бирже, по данным биржи.',
          },
        }),
        metric('orders_buy', {
          label: { en: 'Buy Orders', ru: 'Ордера на покупку' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many buy orders are open right now.',
            ru: 'Сколько заявок на покупку сейчас открыто.',
          },
        }),
        metric('orders_sell', {
          label: { en: 'Sell Orders', ru: 'Ордера на продажу' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many sell orders are open. On the minute chart it is the current value; on 5-minute cards, hourly and daily views it is the maximum over the period.',
            ru: 'Сколько заявок на продажу открыто. На минутном графике — текущее значение, на 5-минутных карточках, часовом и дневном — максимум за период.',
          },
        }),
        metric('orders_buy_shares', {
          label: { en: 'Buy Orders: Shares', ru: 'Ордера на покупку: шеры' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Total size in contracts across all open buy orders.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на покупку.',
          },
        }),
        metric('orders_sell_shares', {
          label: { en: 'Sell Orders: Shares', ru: 'Ордера на продажу: шеры' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Total size in contracts across all open sell orders.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на продажу.',
          },
        }),
        metric('orders_buy_unique', {
          label: { en: 'Buy Orders: Unique Markets', ru: 'Ордера на покупку: уникальные рынки' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are covered by at least one buy order.',
            ru: 'Сколько разных рынков покрыто хотя бы одной заявкой на покупку.',
          },
        }),
        metric('orders_sell_unique', {
          label: { en: 'Sell Orders: Unique Markets', ru: 'Ордера на продажу: уникальные рынки' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are covered by at least one sell order.',
            ru: 'Сколько разных рынков покрыто хотя бы одной заявкой на продажу.',
          },
        }),
        metric('orders_buy_duplicates', {
          label: { en: 'Buy Orders: Duplicates', ru: 'Ордера на покупку: дубликаты' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many extra buy orders beyond one per market are resting right now (see duplicate_orders_canceled).',
            ru: 'Сколько лишних заявок на покупку сверх одной на рынок стоит сейчас (см. duplicate_orders_canceled).',
          },
        }),
        metric('orders_sell_duplicates', {
          label: { en: 'Sell Orders: Duplicates', ru: 'Ордера на продажу: дубликаты' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: { en: 'The same for sell orders.', ru: 'То же самое для заявок на продажу.' },
        }),
        metric('duplicate_orders_canceled', {
          label: { en: 'Duplicate Orders Canceled', ru: 'Дубликаты ордеров отменены' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many duplicate orders the bot found and successfully canceled itself per minute.',
            ru: 'Сколько дублирующих ордеров бот сам обнаружил и успешно отменил за минуту.',
          },
        }),
        metric('duplicate_orders_not_confirmed', {
          label: { en: 'Duplicate Orders Cancel Not Confirmed', ru: 'Отмена дубликатов не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many duplicate cancel attempts the exchange did not confirm. The token is paused until the next account-state refresh.',
            ru: 'Сколько попыток отменить дубль биржа не подтвердила. Токен временно приостанавливается до следующего account-state refresh.',
          },
        }),
        metric('duplicate_orders_cancel_failed', {
          label: { en: 'Duplicate Orders Cancel Failed', ru: 'Отмена дубликатов не удалась' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many duplicate cancel attempts ended with an exchange error.',
            ru: 'Сколько попыток отменить дубль закончились ошибкой биржи.',
          },
        }),
        metric('blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Записи в блэклисте' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets are blacklisted for buying right now: the exchange refused several times in a row (tick_size_violation/invalid_token_id).',
            ru: 'Сколько рынков сейчас в чёрном списке на покупку — биржа несколько раз подряд отказала (tick_size_violation/invalid_token_id).',
          },
        }),
        metric('trade_post', {
          label: { en: 'Post Actions', ru: 'Действия выставления' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many orders the bot actually placed on the exchange per minute (new ones and re-placed ones).',
            ru: 'Сколько заявок бот реально успешно выставил на биржу за минуту (новых и после переустановки).',
          },
        }),
        metric('trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Действия отмены' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many orders the bot actually canceled on the exchange per minute.',
            ru: 'Сколько заявок бот реально успешно отменил на бирже за минуту.',
          },
        }),
        metric('order_events_total', {
          label: { en: 'Order Events', ru: 'События ордеров' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many events about own orders arrived from the private WS channel per minute.',
            ru: 'Сколько событий по своим ордерам пришло с приватного WS-канала за минуту.',
          },
        }),
        metric('order_events_applied', {
          label: { en: 'Order Events: Applied', ru: 'События ордеров: применены' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many WS order events were successfully applied to the local cache.',
            ru: 'Сколько WS-событий по ордерам успешно применено к локальному кэшу.',
          },
        }),
        metric('order_events_removed', {
          label: { en: 'Order Events: Removed', ru: 'События ордеров: удалены' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many orders were removed from the local cache by a terminal WS event.',
            ru: 'Сколько ордеров удалено из локального кэша по терминальному WS-событию.',
          },
        }),
        metric('order_events_unknown_status', {
          label: { en: 'Order Events: Unknown Status', ru: 'События ордеров: неизвестный статус' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many WS events arrived with an unknown order status; should not appear in a healthy run.',
            ru: 'Сколько WS-событий пришло с незнакомым статусом ордера — не должно появляться в здоровом прогоне.',
          },
        }),
        metric('order_events_parse_failed', {
          label: { en: 'Order Events: Parse Failed', ru: 'События ордеров: ошибка разбора' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many WS order event messages could not be parsed.',
            ru: 'Сколько WS-сообщений о событии ордера не удалось распарсить.',
          },
        }),
        metric('ws_user_connected_total', {
          label: { en: 'User WS Connected', ru: 'User WS подключён' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the private user channel connected successfully per minute (including reconnects).',
            ru: 'Сколько раз приватный user-канал успешно подключился за минуту (включая переподключения).',
          },
        }),
        metric('ws_user_dropped_total', {
          label: { en: 'User WS Dropped', ru: 'User WS отвалился' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the private user channel dropped per minute.',
            ru: 'Сколько раз приватный user-канал оборвался за минуту.',
          },
        }),
        metric('ws_user_terminal_trade_total', {
          label: { en: 'User WS Terminal Trades', ru: 'User WS: финальные сделки' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many terminal trade events (CONFIRMED/FAILED) the private channel sent; these are what trigger the account-state refresh.',
            ru: 'Сколько терминальных событий сделки (CONFIRMED/FAILED) прислал приватный канал — именно они триггерят обновление account-state.',
          },
        }),
        metric('buy_place_confirmed', {
          label: { en: 'Buy: Place Confirmed', ru: 'Покупка: выставление подтверждено' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the exchange confirmed as placed per minute.',
            ru: 'Сколько buy-заявок биржа подтвердила размещёнными за минуту.',
          },
        }),
        metric('sell_place_confirmed', {
          label: { en: 'Sell: Place Confirmed', ru: 'Продажа: выставление подтверждено' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the exchange confirmed as placed per minute.',
            ru: 'Сколько sell-заявок биржа подтвердила размещёнными за минуту.',
          },
        }),
        metric('buy_place_rejected', {
          label: { en: 'Buy: Place Rejected', ru: 'Покупка: выставление отклонено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the exchange rejected at placement.',
            ru: 'Сколько buy-заявок биржа отклонила при размещении.',
          },
        }),
        metric('sell_place_rejected', {
          label: { en: 'Sell: Place Rejected', ru: 'Продажа: выставление отклонено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the exchange rejected at placement.',
            ru: 'Сколько sell-заявок биржа отклонила при размещении.',
          },
        }),
        metric('buy_exchange_rejected_insufficient_balance', {
          label: { en: 'Buy: Rejected — Insufficient Balance', ru: 'Покупка: отклонено — мало средств' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_place_rejected: how many were rejected specifically for lack of free balance at placement time.',
            ru: 'Из buy_place_rejected — сколько именно из-за нехватки свободного баланса на момент размещения.',
          },
        }),
        metric('sell_exchange_rejected_insufficient_balance', {
          label: { en: 'Sell: Rejected — Insufficient Balance', ru: 'Продажа: отклонено — мало средств' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_place_rejected: how many were rejected specifically for lack of balance.',
            ru: 'Из sell_place_rejected — сколько именно из-за нехватки баланса.',
          },
        }),
        metric('buy_place_not_confirmed', {
          label: { en: 'Buy: Place Not Confirmed', ru: 'Покупка: выставление не подтверждено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy placement attempts the exchange did not confirm (outcome unclear); the token is paused until a full account-state refresh.',
            ru: 'Сколько попыток разместить buy-заявку биржа не подтвердила (исход неясен) — токен приостанавливается до полного обновления account-state.',
          },
        }),
        metric('sell_place_not_confirmed', {
          label: { en: 'Sell: Place Not Confirmed', ru: 'Продажа: выставление не подтверждено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'The same for sell orders.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_place_blocked_invalid_request', {
          label: {
            en: 'Buy: Place Blocked — Invalid Request',
            ru: 'Покупка: выставление заблокировано — невалидный запрос',
          },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy placement attempts were rejected before sending: the request itself is invalid.',
            ru: 'Сколько попыток разместить buy-заявку отклонено ещё до отправки — запрос сам по себе невалиден.',
          },
        }),
        metric('sell_place_blocked_invalid_request', {
          label: {
            en: 'Sell: Place Blocked — Invalid Request',
            ru: 'Продажа: выставление заблокировано — невалидный запрос',
          },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'The same for sell orders.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_cancel_confirmed', {
          label: { en: 'Buy: Cancel Confirmed', ru: 'Покупка: отмена подтверждена' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the exchange confirmed as canceled.',
            ru: 'Сколько buy-заявок биржа подтвердила отменёнными.',
          },
        }),
        metric('sell_cancel_confirmed', {
          label: { en: 'Sell: Cancel Confirmed', ru: 'Продажа: отмена подтверждена' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the exchange confirmed as canceled.',
            ru: 'Сколько sell-заявок биржа подтвердила отменёнными.',
          },
        }),
        metric('buy_cancel_not_confirmed', {
          label: { en: 'Buy: Cancel Not Confirmed', ru: 'Покупка: отмена не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy order cancel attempts the exchange did not confirm.',
            ru: 'Сколько попыток отменить buy-заявку биржа не подтвердила.',
          },
        }),
        metric('sell_cancel_not_confirmed', {
          label: { en: 'Sell: Cancel Not Confirmed', ru: 'Продажа: отмена не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'The same for sell orders.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_cancel_transport_error', {
          label: { en: 'Buy: Cancel Transport Error', ru: 'Покупка: транспортная ошибка отмены' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy order cancel attempts failed at the transport level (a network error, not an exchange response).',
            ru: 'Сколько попыток отменить buy-заявку упало на транспортном уровне (сетевая ошибка, не ответ биржи).',
          },
        }),
        metric('sell_cancel_transport_error', {
          label: { en: 'Sell: Cancel Transport Error', ru: 'Продажа: транспортная ошибка отмены' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'The same for sell orders.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_matched_shares_total', {
          label: { en: 'Buy: Matched Shares', ru: 'Покупка: исполнено шер' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          description: {
            en: 'Total size in contracts filled on buy orders per minute (from terminal WS trade events).',
            ru: 'Суммарный объём в контрактах, исполнившийся по buy-заявкам за минуту (по терминальным WS-событиям сделки).',
          },
        }),
        metric('sell_matched_shares_total', {
          label: { en: 'Sell: Matched Shares', ru: 'Продажа: исполнено шер' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Total size in contracts filled on sell orders per minute.',
            ru: 'Суммарный объём в контрактах, исполнившийся по sell-заявкам за минуту.',
          },
        }),
      ],
    },
    {
      id: 'buy',
      label: { en: 'Buy Actions', ru: 'Действия покупки' },
      metrics: [
        metric('buy_place', {
          label: { en: 'Buy Place', ru: 'Покупка: выставить' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot placed a new buy order where there was none before.',
            ru: 'Сколько раз за минуту бот впервые поставил новую buy-заявку там, где её раньше не было.',
          },
        }),
        metric('buy_keep', {
          label: { en: 'Buy Keep', ru: 'Покупка: оставить' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many resting buy orders the bot left unchanged per minute.',
            ru: 'Сколько уже стоящих buy-заявок бот оставил без изменений за минуту.',
          },
        }),
        metric('buy_replace', {
          label: { en: 'Buy Replace', ru: 'Покупка: заменить' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many resting buy orders the bot re-placed per minute; the reason is in the group below.',
            ru: 'Сколько уже стоящих buy-заявок бот переставил за минуту — причина в группе ниже.',
          },
        }),
        metric('buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Покупка: замена — переоценка' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_replace: re-placed only because the reward-aware formula price changed; the size stayed the same.',
            ru: 'Из buy_replace — переставлено только из-за смены цены reward-aware формулы, размер не менялся.',
          },
        }),
        metric('buy_replace_rung_topup', {
          label: { en: 'Buy Replace: Rung Topup', ru: 'Покупка: замена — добор ступени' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_replace: re-placed to top up the size to the target share of the reward rung (target_share/est_share).',
            ru: 'Из buy_replace — переставлено, чтобы добрать размер до целевой доли reward-ступени (target_share/est_share).',
          },
        }),
        metric('buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Покупка заблокирована' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the bot wanted to place or keep a buy order but could not; the reason is in the group below.',
            ru: 'Сколько раз бот хотел поставить/поддержать buy-заявку, но не смог — причина в группе ниже.',
          },
        }),
        metric('buy_blocked_trading_halted', {
          label: { en: 'Buy Blocked: Trading Halted', ru: 'Покупка заблокирована: торговля остановлена' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_blocked: the global trading stop gate is active.',
            ru: 'Из buy_blocked — глобальный стоп-гейт торговли активен.',
          },
        }),
        metric('buy_blocked_backoff', {
          label: { en: 'Buy Blocked: Backoff', ru: 'Покупка заблокирована: бэкофф' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_blocked: the market is under backoff after a recent series of errors.',
            ru: 'Из buy_blocked — рынок сейчас под backoff после недавней серии ошибок.',
          },
        }),
        metric('buy_stop', {
          label: { en: 'Buy Stop', ru: 'Покупка: стоп' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot fully canceled per minute because buying is no longer needed or allowed.',
            ru: 'Сколько buy-заявок бот полностью отменил за минуту, потому что покупать больше не нужно или нельзя.',
          },
        }),
        metric('buy_stop_not_candidate', {
          label: { en: 'Buy Stop: Not Candidate', ru: 'Покупка: стоп — не кандидат' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_stop: the market no longer passes the candidate filters (price band/rate/competitiveness/reward window).',
            ru: 'Из buy_stop — рынок больше не проходит фильтры кандидатуры (price-band/rate/конкурентность/reward-window).',
          },
        }),
        metric('buy_stop_position_ceiling_reached', {
          label: { en: 'Buy Stop: Position Ceiling Reached', ru: 'Покупка: стоп — достигнут потолок позиции' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_stop: the position has already reached the ceiling (POSITION_CEILING_MULTIPLIER), no need to buy more.',
            ru: 'Из buy_stop — позиция уже достигла потолка (POSITION_CEILING_MULTIPLIER), докупать дальше не нужно.',
          },
        }),
        metric('buy_stop_capital_preservation', {
          label: { en: 'Buy Stop: Capital Preservation', ru: 'Покупка: стоп — сохранение капитала' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of buy_stop: mass cancel by the cash-floor guard (CASH_PRICE_LADDER): free balance has become too low.',
            ru: 'Из buy_stop — массовая отмена из-за cash-floor guard (CASH_PRICE_LADDER): свободного баланса стало слишком мало.',
          },
        }),
      ],
    },
    {
      id: 'sell',
      label: { en: 'Sell Actions', ru: 'Действия продажи' },
      metrics: [
        metric('sell_place', {
          label: { en: 'Sell Place', ru: 'Продажа: выставить' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot placed a first sell order for a bought position that had none.',
            ru: 'Сколько раз за минуту бот впервые поставил sell-заявку по купленной позиции без неё.',
          },
        }),
        metric('sell_dust_liquidation_attempted_shares', {
          label: { en: 'Sell: Dust Liquidation Attempted (shares)', ru: 'Продажа: попытка ликвидации пыли (шер)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Total size in contracts the bot tried to sell as "dust": a remainder below REWARD_MIN not covered by the regular sell logic.',
            ru: 'Суммарный объём в контрактах, который бот попытался продать как «пыль» — остаток меньше REWARD_MIN, не покрытый обычной sell-логикой.',
          },
        }),
        metric('sell_keep', {
          label: { en: 'Sell Keep', ru: 'Продажа: оставить' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many resting sell orders the bot left unchanged per minute.',
            ru: 'Сколько уже стоящих sell-заявок бот оставил без изменений за минуту.',
          },
        }),
        metric('sell_replace', {
          label: { en: 'Sell Replace', ru: 'Продажа: заменить' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many resting sell orders the bot re-placed per minute (repricing by the midpoint).',
            ru: 'Сколько уже стоящих sell-заявок бот переставил за минуту (репрайс по midpoint).',
          },
        }),
        metric('sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Продажа заблокирована' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the bot wanted to place or keep a sell order but could not; the reason is in the group below.',
            ru: 'Сколько раз бот хотел поставить/поддержать sell-заявку, но не смог — причина в группе ниже.',
          },
        }),
        metric('sell_blocked_trading_halted', {
          label: { en: 'Sell Blocked: Trading Halted', ru: 'Продажа заблокирована: торговля остановлена' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_blocked: the global trading stop gate is active.',
            ru: 'Из sell_blocked — глобальный стоп-гейт торговли активен.',
          },
        }),
        metric('sell_blocked_backoff', {
          label: { en: 'Sell Blocked: Backoff', ru: 'Продажа заблокирована: бэкофф' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_blocked: the market is under backoff after a recent series of errors.',
            ru: 'Из sell_blocked — рынок сейчас под backoff после недавней серии ошибок.',
          },
        }),
        metric('sell_stop', {
          label: { en: 'Sell Stop', ru: 'Продажа: стоп' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot fully canceled per minute without re-placing; the reason is in the group below.',
            ru: 'Сколько sell-заявок бот полностью отменил за минуту без переустановки — причина в группе ниже.',
          },
        }),
        metric('sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Продажа: стоп — нет инвентаря' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_stop: nothing left to sell, the position is already sold out.',
            ru: 'Из sell_stop — продавать больше нечего, позиция уже распродана.',
          },
        }),
        metric('sell_stop_below_reward_min_waiting', {
          label: { en: 'Sell Stop: Below Reward Min (Waiting)', ru: 'Продажа: стоп — ниже минимума наград (ожидание)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_stop: the position remainder is below REWARD_MIN, but the market is still in the reward window; the bot waits for a chance to collect it into one lot instead of liquidating at once.',
            ru: 'Из sell_stop — остаток позиции меньше REWARD_MIN, но рынок ещё в reward-окне, бот ждёт возможности собрать в один лот вместо мгновенной ликвидации.',
          },
        }),
        metric('sell_stop_below_reward_min_no_candidate', {
          label: {
            en: 'Sell Stop: Below Reward Min (No Candidate)',
            ru: 'Продажа: стоп — ниже минимума наград (не кандидат)',
          },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_stop: the remainder is below REWARD_MIN and the market is no longer in the reward window; no point waiting, it will go through the dust sweep.',
            ru: 'Из sell_stop — остаток меньше REWARD_MIN и рынок больше не в reward-окне — ждать нет смысла, уйдёт через dust-sweep.',
          },
        }),
        metric('sell_stop_no_book', {
          label: { en: 'Sell Stop: No Book', ru: 'Продажа: стоп — нет стакана' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of sell_stop: no book available to compute a safe sell price.',
            ru: 'Из sell_stop — нет доступного стакана для расчёта безопасной цены продажи.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Process (Linux only)', ru: 'Процесс (только Linux)' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Process CPU: Avg', ru: 'CPU процесса: средн.' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          unit: 'ratio',
          description: {
            en: 'Average CPU load of the process per minute (0..1). Linux only; not collected on macOS or a dev machine (process_metrics_disabled).',
            ru: 'Средняя загрузка CPU процессом за минуту (0..1). Только на Linux — на macOS/dev-машине не собирается (process_metrics_disabled).',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Process CPU: Max', ru: 'CPU процесса: макс.' },
          color: MetricColor.Slate500,
          aggregation: 'max',
          unit: 'ratio',
          description: {
            en: 'Peak CPU load of the process per minute.',
            ru: 'Пиковая загрузка CPU процессом за минуту.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Process RSS', ru: 'RSS процесса' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          unit: 'bytes',
          description: { en: 'Resident memory of the process (RSS).', ru: 'Резидентная память процесса (RSS).' },
        }),
        metric('process_goroutines', {
          label: { en: 'Process Goroutines', ru: 'Горутины процесса' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Number of active goroutines in the Go process; steady growth may indicate a leak.',
            ru: 'Число активных горутин Go-процесса — устойчивый рост может указывать на утечку.',
          },
        }),
      ],
    },
  ],
};
