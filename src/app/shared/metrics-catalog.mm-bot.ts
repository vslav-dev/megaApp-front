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
      label: { en: 'Pulse', ru: 'Pulse' },
      metrics: [
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Техническая отметка живости процесса — 1 в каждом минутном снепшоте, независимо от торговой активности.',
            ru: 'Техническая отметка живости процесса — 1 в каждом минутном снепшоте, независимо от торговой активности.',
          },
        }),
        metric('cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Cycle Errors' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту попытка place/cancel/replace на бирже закончилась ошибкой. Ноль — все попытки прошли успешно.',
            ru: 'Сколько раз за минуту попытка place/cancel/replace на бирже закончилась ошибкой. Ноль — все попытки прошли успешно.',
          },
        }),
        metric('reconcile_failures', {
          label: { en: 'Reconcile Failures', ru: 'Reconcile Failures' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз попытка обработать чанк round-robin, dust-sweep или обновить account-state вообще не смогла начаться (не загрузились базовые данные). Разбивка по причине — в reconcile_failures_cycle_chunk/_dust_sweep_reconcile/_account_state_refresh.',
            ru: 'Сколько раз попытка обработать чанк round-robin, dust-sweep или обновить account-state вообще не смогла начаться (не загрузились базовые данные). Разбивка по причине — в reconcile_failures_cycle_chunk/_dust_sweep_reconcile/_account_state_refresh.',
          },
        }),
        metric('reconcile_failures_cycle_chunk', {
          label: { en: 'Reconcile Failures: Cycle Chunk', ru: 'Reconcile Failures: Cycle Chunk' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сорвалась загрузка стаканов/reconcile одного REST-чанка (≤BOOKS_CHUNK_SIZE токенов) round-robin обхода.',
            ru: 'Из reconcile_failures — сорвалась загрузка стаканов/reconcile одного REST-чанка (≤BOOKS_CHUNK_SIZE токенов) round-robin обхода.',
          },
        }),
        metric('reconcile_failures_dust_sweep_reconcile', {
          label: { en: 'Reconcile Failures: Dust Sweep', ru: 'Reconcile Failures: Dust Sweep' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сорвался часовой проход dust-sweep (ликвидация мусорных остатков позиций).',
            ru: 'Из reconcile_failures — сорвался часовой проход dust-sweep (ликвидация мусорных остатков позиций).',
          },
        }),
        metric('reconcile_failures_account_state_refresh', {
          label: { en: 'Reconcile Failures: Account State', ru: 'Reconcile Failures: Account State' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сорвалось обновление account-state (баланс/позиции/ордера). Кэш остаётся устаревшим до следующего успешного обновления.',
            ru: 'Из reconcile_failures — сорвалось обновление account-state (баланс/позиции/ордера). Кэш остаётся устаревшим до следующего успешного обновления.',
          },
        }),
        metric('trading_halted', {
          label: { en: 'Trading Halted', ru: 'Trading Halted' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Глобальный стоп-гейт: 1, если биржа недавно отвечала 503 достаточно часто, чтобы бот приостановил новые place/replace — 0 в норме.',
            ru: 'Глобальный стоп-гейт: 1, если биржа недавно отвечала 503 достаточно часто, чтобы бот приостановил новые place/replace — 0 в норме.',
          },
        }),
        metric('ms_since_last_mutation', {
          label: { en: 'Time Since Last Mutation (ms)', ru: 'Time Since Last Mutation (ms)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          unit: 'durationMs',
          description: {
            en: 'Сколько миллисекунд прошло с последнего реального изменения ордера на бирже (подтверждённые place/cancel). Устойчиво растущее значение (часы) — бот давно ничего не меняет на бирже.',
            ru: 'Сколько миллисекунд прошло с последнего реального изменения ордера на бирже (подтверждённые place/cancel). Устойчиво растущее значение (часы) — бот давно ничего не меняет на бирже.',
          },
        }),
      ],
    },
    {
      id: 'account-value',
      label: { en: 'Account Value', ru: 'Account Value' },
      metrics: [
        metric('free_cash', {
          label: { en: 'Free Cash', ru: 'Free Cash' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Сколько живых денег (USD) свободно на счету прямо сейчас — не потрачено на позиции, не зарезервировано под открытые ордера.',
            ru: 'Сколько живых денег (USD) свободно на счету прямо сейчас — не потрачено на позиции, не зарезервировано под открытые ордера.',
          },
        }),
        metric('collateral_balance', {
          label: { en: 'Collateral Balance', ru: 'Collateral Balance' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Сырой баланс USDC на счету, до вычета allowance-cap. Используется для расчёта entry_price_ceiling_pts по CASH_PRICE_LADDER.',
            ru: 'Сырой баланс USDC на счету, до вычета allowance-cap. Используется для расчёта entry_price_ceiling_pts по CASH_PRICE_LADDER.',
          },
        }),
        metric('entry_price_ceiling_pts', {
          label: { en: 'Entry Price Ceiling (pts)', ru: 'Entry Price Ceiling (pts)' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Capital halt-gate: текущий потолок цены входа в пунктах, вычисленный по лестнице CASH_PRICE_LADDER на основе collateral_balance — чем меньше свободных денег, тем ниже потолок, вплоть до полной блокировки новых покупок на нулевой ступени. Не путать с ENTRY_PRICE_BAND_LOW/HIGH — это отдельный, независимый ценовой фильтр входа.',
            ru: 'Capital halt-gate: текущий потолок цены входа в пунктах, вычисленный по лестнице CASH_PRICE_LADDER на основе collateral_balance — чем меньше свободных денег, тем ниже потолок, вплоть до полной блокировки новых покупок на нулевой ступени. Не путать с ENTRY_PRICE_BAND_LOW/HIGH — это отдельный, независимый ценовой фильтр входа.',
          },
        }),
        metric('estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Estimated Account Value' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'free_cash + оценочная стоимость открытых позиций по последним закэшированным стаканам (estimated_open_positions_value).',
            ru: 'free_cash + оценочная стоимость открытых позиций по последним закэшированным стаканам (estimated_open_positions_value).',
          },
        }),
        metric('estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Estimated Open Positions Value' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Оценочная ликвидационная стоимость всех открытых позиций по последним закэшированным bid-стаканам (не REST-запрос — считается из книг, уже загруженных обычным round-robin/dust-sweep проходом).',
            ru: 'Оценочная ликвидационная стоимость всех открытых позиций по последним закэшированным bid-стаканам (не REST-запрос — считается из книг, уже загруженных обычным round-robin/dust-sweep проходом).',
          },
        }),
        metric('open_positions_no_book_count', {
          label: { en: 'Open Positions: No Book', ru: 'Open Positions: No Book' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько открытых позиций сейчас вообще без закэшированного стакана — их стоимость посчитать нельзя, оценка занижена на их объём.',
            ru: 'Сколько открытых позиций сейчас вообще без закэшированного стакана — их стоимость посчитать нельзя, оценка занижена на их объём.',
          },
        }),
        metric('open_positions_empty_bid_count', {
          label: { en: 'Open Positions: Empty Bid', ru: 'Open Positions: Empty Bid' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько открытых позиций сейчас со стаканом, но без единой bid-заявки в нём — фактически неликвидируемая позиция на этот момент.',
            ru: 'Сколько открытых позиций сейчас со стаканом, но без единой bid-заявки в нём — фактически неликвидируемая позиция на этот момент.',
          },
        }),
        metric('open_positions_partial_depth_count', {
          label: { en: 'Open Positions: Partial Depth', ru: 'Open Positions: Partial Depth' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько открытых позиций крупнее суммарной глубины bid-стороны стакана — при реальной продаже пришлось бы просаживать цену ниже топ-бида.',
            ru: 'Сколько открытых позиций крупнее суммарной глубины bid-стороны стакана — при реальной продаже пришлось бы просаживать цену ниже топ-бида.',
          },
        }),
        metric('open_positions_uncovered_shares', {
          label: { en: 'Open Positions: Uncovered (shares)', ru: 'Open Positions: Uncovered (shares)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Суммарный объём в контрактах, не покрытый живой заявкой на продажу — сумма по всем позициям, не по одному рынку.',
            ru: 'Суммарный объём в контрактах, не покрытый живой заявкой на продажу — сумма по всем позициям, не по одному рынку.',
          },
        }),
        metric('open_positions_stale_book_count', {
          label: { en: 'Open Positions: Stale Book', ru: 'Open Positions: Stale Book' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько открытых позиций оценены по стакану старше трёх интервалов VALUATION_SWEEP_INTERVAL — токен давно выпал из worklist round-robin обхода или его books-запрос стабильно падает.',
            ru: 'Сколько открытых позиций оценены по стакану старше трёх интервалов VALUATION_SWEEP_INTERVAL — токен давно выпал из worklist round-robin обхода или его books-запрос стабильно падает.',
          },
        }),
      ],
    },
    {
      id: 'rewards',
      label: { en: 'Rewards & Rebates', ru: 'Rewards & Rebates' },
      metrics: [
        metric('liquidity_rewards_today_usd', {
          label: { en: 'Liquidity Rewards: Today', ru: 'Liquidity Rewards: Today' },
          color: MetricColor.Teal700,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Главный сигнал гипотезы POC — сколько $ Liquidity Rewards Polymarket начислил за сегодня (UTC), читается напрямую из /rewards/user/total. Обычно $0 до вечернего сеттлмента — важна не величина, а то, что поллинг стабильно идёт без rewards_poll_failed.',
            ru: 'Главный сигнал гипотезы POC — сколько $ Liquidity Rewards Polymarket начислил за сегодня (UTC), читается напрямую из /rewards/user/total. Обычно $0 до вечернего сеттлмента — важна не величина, а то, что поллинг стабильно идёт без rewards_poll_failed.',
          },
        }),
        metric('liquidity_rewards_yesterday_usd', {
          label: { en: 'Liquidity Rewards: Yesterday', ru: 'Liquidity Rewards: Yesterday' },
          color: MetricColor.Teal700,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'То же самое за вчера (UTC) — надёжный, уже settled ориентир, пока сегодняшняя цифра ещё копится.',
            ru: 'То же самое за вчера (UTC) — надёжный, уже settled ориентир, пока сегодняшняя цифра ещё копится.',
          },
        }),
        metric('maker_rebates_today_usd', {
          label: { en: 'Maker Rebates: Today', ru: 'Maker Rebates: Today' },
          color: MetricColor.Teal500,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Второстепенный источник дохода POC — сколько $ Maker Rebates начислено за сегодня (UTC), читается из /rebates/current.',
            ru: 'Второстепенный источник дохода POC — сколько $ Maker Rebates начислено за сегодня (UTC), читается из /rebates/current.',
          },
        }),
        metric('maker_rebates_yesterday_usd', {
          label: { en: 'Maker Rebates: Yesterday', ru: 'Maker Rebates: Yesterday' },
          color: MetricColor.Teal500,
          unit: 'money',
          aggregation: 'last',
          description: { en: 'То же самое за вчера (UTC).', ru: 'То же самое за вчера (UTC).' },
        }),
        metric('rewards_poll_success_total', {
          label: { en: 'Rewards Poll Success', ru: 'Rewards Poll Success' },
          color: MetricColor.Teal700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту опрос rewards/rebates (REWARDS_POLL_INTERVAL) прошёл полностью успешно, все 4 запроса.',
            ru: 'Сколько раз за минуту опрос rewards/rebates (REWARDS_POLL_INTERVAL) прошёл полностью успешно, все 4 запроса.',
          },
        }),
        metric('rewards_poll_partial_failure_total', {
          label: { en: 'Rewards Poll Partial Failure', ru: 'Rewards Poll Partial Failure' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз хотя бы один из 4 запросов опроса rewards/rebates закончился ошибкой — предыдущие успешные гейджи в этом случае не перезаписываются.',
            ru: 'Сколько раз хотя бы один из 4 запросов опроса rewards/rebates закончился ошибкой — предыдущие успешные гейджи в этом случае не перезаписываются.',
          },
        }),
      ],
    },
    {
      id: 'reward-markets',
      label: { en: 'Reward Markets Scan', ru: 'Reward Markets Scan' },
      metrics: [
        metric('reward_markets_scan_success_total', {
          label: { en: 'Reward Markets Scan Success', ru: 'Reward Markets Scan Success' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз periodic-скан листинга Polymarket Liquidity Rewards (REWARD_MARKETS_RESCAN_INTERVAL, по умолчанию 15 минут) успешно завершился и обновил кэш.',
            ru: 'Сколько раз periodic-скан листинга Polymarket Liquidity Rewards (REWARD_MARKETS_RESCAN_INTERVAL, по умолчанию 15 минут) успешно завершился и обновил кэш.',
          },
        }),
        metric('reward_markets_scan_failed_total', {
          label: { en: 'Reward Markets Scan Failed', ru: 'Reward Markets Scan Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз скан листинга упал целиком — кэш в этом случае не обновляется, бот продолжает работать по предыдущему.',
            ru: 'Сколько раз скан листинга упал целиком — кэш в этом случае не обновляется, бот продолжает работать по предыдущему.',
          },
        }),
        metric('reward_markets_scan_pool_size', {
          label: { en: 'Reward Markets Pool Size', ru: 'Reward Markets Pool Size' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько всего строк рынков пришло со всего листинга /rewards/user/markets в последнем скане, до какой-либо фильтрации.',
            ru: 'Сколько всего строк рынков пришло со всего листинга /rewards/user/markets в последнем скане, до какой-либо фильтрации.',
          },
        }),
        metric('reward_markets_scan_candidates', {
          label: { en: 'Reward Markets Candidates', ru: 'Reward Markets Candidates' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов (YES+NO по каждому рынку) прошли грубые фильтры листинга (программа активна, дневная ставка, конкурентность, широкая ценовая полоса) в последнем скане — ещё до точной проверки по живому стакану.',
            ru: 'Сколько токенов (YES+NO по каждому рынку) прошли грубые фильтры листинга (программа активна, дневная ставка, конкурентность, широкая ценовая полоса) в последнем скане — ещё до точной проверки по живому стакану.',
          },
        }),
        metric('reward_markets_scan_duration_ms', {
          label: { en: 'Reward Markets Scan Duration (ms)', ru: 'Reward Markets Scan Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Сколько миллисекунд занял один полный постраничный обход листинга — тяжёлый запрос, обычно десятки секунд на тысячи рынков.',
            ru: 'Сколько миллисекунд занял один полный постраничный обход листинга — тяжёлый запрос, обычно десятки секунд на тысячи рынков.',
          },
        }),
      ],
    },
    {
      id: 'cycle',
      label: { en: 'Candidates, Worklist and Performance', ru: 'Candidates, Worklist and Performance' },
      metrics: [
        metric('candidates_total', {
          label: { en: 'Candidates Total', ru: 'Candidates Total' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов в последнем завершённом проходе round-robin реально прошли точную проверку по живому стакану (is_candidate=true) — из них и формируются buy-решения.',
            ru: 'Сколько токенов в последнем завершённом проходе round-robin реально прошли точную проверку по живому стакану (is_candidate=true) — из них и формируются buy-решения.',
          },
        }),
        metric('worklist_size', {
          label: { en: 'Worklist Size', ru: 'Worklist Size' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Общий размер рабочего списка последнего прохода: кандидаты ∪ свои открытые ордера ∪ инвентарь, до фильтра TOKEN_ID_FILTER_SUFFIXES.',
            ru: 'Общий размер рабочего списка последнего прохода: кандидаты ∪ свои открытые ордера ∪ инвентарь, до фильтра TOKEN_ID_FILTER_SUFFIXES.',
          },
        }),
        metric('filtered_out', {
          label: { en: 'Filtered Out', ru: 'Filtered Out' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько токенов за минуту отсечено отладочным TOKEN_ID_FILTER_SUFFIXES — используется, чтобы временно погонять бота на узком подмножестве рынков. Ноль — фильтр выключен.',
            ru: 'Сколько токенов за минуту отсечено отладочным TOKEN_ID_FILTER_SUFFIXES — используется, чтобы временно погонять бота на узком подмножестве рынков. Ноль — фильтр выключен.',
          },
        }),
        metric('books_missing', {
          label: { en: 'Missing Books', ru: 'Missing Books' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов в последнем проходе не удалось получить стакан — без него решение по токену не принимается, он пропускается в этом проходе.',
            ru: 'Сколько токенов в последнем проходе не удалось получить стакан — без него решение по токену не принимается, он пропускается в этом проходе.',
          },
        }),
        metric('reconcile_cycles', {
          label: { en: 'Reconcile Cycles', ru: 'Reconcile Cycles' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько полных проходов round-robin обхода всего worklist бот завершил за минуту (ограничено снизу MIN_CYCLE_INTERVAL).',
            ru: 'Сколько полных проходов round-robin обхода всего worklist бот завершил за минуту (ограничено снизу MIN_CYCLE_INTERVAL).',
          },
        }),
        metric('cycle_chunks_total', {
          label: { en: 'Cycle Chunks', ru: 'Cycle Chunks' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько REST-чанков (≤BOOKS_CHUNK_SIZE токенов) round-robin обход обработал за минуту.',
            ru: 'Сколько REST-чанков (≤BOOKS_CHUNK_SIZE токенов) round-robin обход обработал за минуту.',
          },
        }),
        metric('cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Cycle Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Сколько миллисекунд занял один полный проход round-robin обхода всего worklist, от старта до последнего чанка.',
            ru: 'Сколько миллисекунд занял один полный проход round-robin обхода всего worklist, от старта до последнего чанка.',
          },
        }),
        metric('cycle_chunk_size_avg', {
          label: { en: 'Cycle Chunk Size: Avg', ru: 'Cycle Chunk Size: Avg' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Средний размер REST-чанка за минуту — обычно близко к BOOKS_CHUNK_SIZE.',
            ru: 'Средний размер REST-чанка за минуту — обычно близко к BOOKS_CHUNK_SIZE.',
          },
        }),
        metric('cycle_chunk_size_max', {
          label: { en: 'Cycle Chunk Size: Max', ru: 'Cycle Chunk Size: Max' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          integerValued: true,
          description: { en: 'Самый большой REST-чанк за минуту.', ru: 'Самый большой REST-чанк за минуту.' },
        }),
        metric('cycle_chunk_ms_avg', {
          label: { en: 'Cycle Chunk Duration: Avg (ms)', ru: 'Cycle Chunk Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Средняя длительность обработки одного чанка за минуту (стаканы + принятие решений).',
            ru: 'Средняя длительность обработки одного чанка за минуту (стаканы + принятие решений).',
          },
        }),
        metric('cycle_chunk_ms_max', {
          label: { en: 'Cycle Chunk Duration: Max (ms)', ru: 'Cycle Chunk Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          unit: 'durationMs',
          description: {
            en: 'Самая долгая обработка одного чанка за минуту.',
            ru: 'Самая долгая обработка одного чанка за минуту.',
          },
        }),
        metric('cycle_chunk_books_ms_avg', {
          label: { en: 'Cycle Chunk Books: Avg (ms)', ru: 'Cycle Chunk Books: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Из cycle_chunk_ms_avg — сколько в среднем занял именно REST-запрос /books внутри чанка.',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем занял именно REST-запрос /books внутри чанка.',
          },
        }),
        metric('cycle_chunk_books_ms_max', {
          label: { en: 'Cycle Chunk Books: Max (ms)', ru: 'Cycle Chunk Books: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          unit: 'durationMs',
          description: {
            en: 'Самый долгий REST-запрос /books внутри одного чанка за минуту.',
            ru: 'Самый долгий REST-запрос /books внутри одного чанка за минуту.',
          },
        }),
        metric('cycle_chunk_reconcile_ms_avg', {
          label: { en: 'Cycle Chunk Reconcile: Avg (ms)', ru: 'Cycle Chunk Reconcile: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Из cycle_chunk_ms_avg — сколько в среднем заняло принятие и исполнение решений по чанку (без загрузки стаканов).',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем заняло принятие и исполнение решений по чанку (без загрузки стаканов).',
          },
        }),
        metric('cycle_chunk_reconcile_ms_max', {
          label: { en: 'Cycle Chunk Reconcile: Max (ms)', ru: 'Cycle Chunk Reconcile: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          unit: 'durationMs',
          description: {
            en: 'Самое долгое исполнение решений по одному чанку за минуту.',
            ru: 'Самое долгое исполнение решений по одному чанку за минуту.',
          },
        }),
      ],
    },
    {
      id: 'dust-sweep',
      label: { en: 'Dust Sweep', ru: 'Dust Sweep' },
      metrics: [
        metric('dust_sweep_batches_total', {
          label: { en: 'Dust Sweep Batches', ru: 'Dust Sweep Batches' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за час прошёл dust-sweep проход, у которого нашлись реальные кандидаты на ликвидацию мусорного остатка.',
            ru: 'Сколько раз за час прошёл dust-sweep проход, у которого нашлись реальные кандидаты на ликвидацию мусорного остатка.',
          },
        }),
        metric('dust_sweep_size', {
          label: { en: 'Dust Sweep Size', ru: 'Dust Sweep Size' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов было в последнем dust-sweep проходе.',
            ru: 'Сколько токенов было в последнем dust-sweep проходе.',
          },
        }),
        metric('dust_sweep_ms', {
          label: { en: 'Dust Sweep Duration (ms)', ru: 'Dust Sweep Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Сколько миллисекунд занял один часовой проход dust-sweep (DUST_SWEEP_INTERVAL).',
            ru: 'Сколько миллисекунд занял один часовой проход dust-sweep (DUST_SWEEP_INTERVAL).',
          },
        }),
      ],
    },
    {
      id: 'redeem',
      label: { en: 'Redeem', ru: 'Redeem' },
      metrics: [
        metric('redeem_sweep_redeemed_total', {
          label: { en: 'Redeem: Redeemed', ru: 'Redeem: Redeemed' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько разрешившихся (resolved) позиций бот успешно закрыл через Relayer за период (REDEEM_INTERVAL).',
            ru: 'Сколько разрешившихся (resolved) позиций бот успешно закрыл через Relayer за период (REDEEM_INTERVAL).',
          },
        }),
        metric('redeem_sweep_failed_total', {
          label: { en: 'Redeem: Failed', ru: 'Redeem: Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток закрыть разрешившуюся позицию закончились ошибкой Relayer.',
            ru: 'Сколько попыток закрыть разрешившуюся позицию закончились ошибкой Relayer.',
          },
        }),
        metric('redeem_sweep_fetch_failed_total', {
          label: { en: 'Redeem: Fetch Failed', ru: 'Redeem: Fetch Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз не удалось даже загрузить список разрешимых позиций — до попытки редима.',
            ru: 'Сколько раз не удалось даже загрузить список разрешимых позиций — до попытки редима.',
          },
        }),
        metric('redeem_sweep_realized_pnl_total', {
          label: { en: 'Redeem: Realized PnL', ru: 'Redeem: Realized PnL' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'sum',
          description: {
            en: 'Суммарный реализованный PnL (USD) по редимнутым за период позициям — может быть отрицательным.',
            ru: 'Суммарный реализованный PnL (USD) по редимнутым за период позициям — может быть отрицательным.',
          },
        }),
        metric('redeem_sweep_redeemable_found', {
          label: { en: 'Redeem: Redeemable Found', ru: 'Redeem: Redeemable Found' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разрешимых позиций найдено в последнем redeem-проходе.',
            ru: 'Сколько разрешимых позиций найдено в последнем redeem-проходе.',
          },
        }),
        metric('redeem_sweep_ms', {
          label: { en: 'Redeem Sweep Duration (ms)', ru: 'Redeem Sweep Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Сколько миллисекунд занял один redeem-проход.',
            ru: 'Сколько миллисекунд занял один redeem-проход.',
          },
        }),
      ],
    },
    {
      id: 'account-state',
      label: { en: 'Account State', ru: 'Account State' },
      metrics: [
        metric('account_state_refresh_total', {
          label: { en: 'Account State Refreshes', ru: 'Account State Refreshes' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз account-state (баланс/позиции) был успешно обновлён с биржи — по сделке, реконнекту WS, старту или часовому потолку.',
            ru: 'Сколько раз account-state (баланс/позиции) был успешно обновлён с биржи — по сделке, реконнекту WS, старту или часовому потолку.',
          },
        }),
        metric('account_state_refresh_ms', {
          label: { en: 'Account State Refresh Duration (ms)', ru: 'Account State Refresh Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          unit: 'durationMs',
          description: {
            en: 'Сколько миллисекунд заняло одно обновление account-state.',
            ru: 'Сколько миллисекунд заняло одно обновление account-state.',
          },
        }),
        metric('account_state_pending_confirmation_total', {
          label: { en: 'Account State Pending Confirmation', ru: 'Account State Pending Confirmation' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз токен поставлен на паузу из-за неподтверждённого исхода cancel/replace/place — реальное состояние заявки неизвестно до следующего полного обновления account-state.',
            ru: 'Сколько раз токен поставлен на паузу из-за неподтверждённого исхода cancel/replace/place — реальное состояние заявки неизвестно до следующего полного обновления account-state.',
          },
        }),
      ],
    },
    {
      id: 'orders',
      label: { en: 'Orders and Trades', ru: 'Orders and Trades' },
      metrics: [
        metric('orders_total', {
          label: { en: 'Open Orders', ru: 'Open Orders' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько ордеров сейчас реально стоит на бирже, по данным биржи.',
            ru: 'Сколько ордеров сейчас реально стоит на бирже, по данным биржи.',
          },
        }),
        metric('orders_buy', {
          label: { en: 'Buy Orders', ru: 'Buy Orders' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку сейчас открыто.',
            ru: 'Сколько заявок на покупку сейчас открыто.',
          },
        }),
        metric('orders_sell', {
          label: { en: 'Sell Orders', ru: 'Sell Orders' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько заявок на продажу открыто. На минутном графике — текущее значение, на 5-минутных карточках, часовом и дневном — максимум за период.',
            ru: 'Сколько заявок на продажу открыто. На минутном графике — текущее значение, на 5-минутных карточках, часовом и дневном — максимум за период.',
          },
        }),
        metric('orders_buy_shares', {
          label: { en: 'Buy Orders: Shares', ru: 'Buy Orders: Shares' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Суммарный объём в контрактах по всем открытым заявкам на покупку.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на покупку.',
          },
        }),
        metric('orders_sell_shares', {
          label: { en: 'Sell Orders: Shares', ru: 'Sell Orders: Shares' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Суммарный объём в контрактах по всем открытым заявкам на продажу.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на продажу.',
          },
        }),
        metric('orders_buy_unique', {
          label: { en: 'Buy Orders: Unique Markets', ru: 'Buy Orders: Unique Markets' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разных рынков покрыто хотя бы одной заявкой на покупку.',
            ru: 'Сколько разных рынков покрыто хотя бы одной заявкой на покупку.',
          },
        }),
        metric('orders_sell_unique', {
          label: { en: 'Sell Orders: Unique Markets', ru: 'Sell Orders: Unique Markets' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разных рынков покрыто хотя бы одной заявкой на продажу.',
            ru: 'Сколько разных рынков покрыто хотя бы одной заявкой на продажу.',
          },
        }),
        metric('orders_buy_duplicates', {
          label: { en: 'Buy Orders: Duplicates', ru: 'Buy Orders: Duplicates' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько лишних заявок на покупку сверх одной на рынок стоит сейчас (см. duplicate_orders_canceled).',
            ru: 'Сколько лишних заявок на покупку сверх одной на рынок стоит сейчас (см. duplicate_orders_canceled).',
          },
        }),
        metric('orders_sell_duplicates', {
          label: { en: 'Sell Orders: Duplicates', ru: 'Sell Orders: Duplicates' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: { en: 'То же самое для заявок на продажу.', ru: 'То же самое для заявок на продажу.' },
        }),
        metric('duplicate_orders_canceled', {
          label: { en: 'Duplicate Orders Canceled', ru: 'Duplicate Orders Canceled' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько дублирующих ордеров бот сам обнаружил и успешно отменил за минуту.',
            ru: 'Сколько дублирующих ордеров бот сам обнаружил и успешно отменил за минуту.',
          },
        }),
        metric('duplicate_orders_not_confirmed', {
          label: { en: 'Duplicate Orders Cancel Not Confirmed', ru: 'Duplicate Orders Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить дубль биржа не подтвердила. Токен временно приостанавливается до следующего account-state refresh.',
            ru: 'Сколько попыток отменить дубль биржа не подтвердила. Токен временно приостанавливается до следующего account-state refresh.',
          },
        }),
        metric('duplicate_orders_cancel_failed', {
          label: { en: 'Duplicate Orders Cancel Failed', ru: 'Duplicate Orders Cancel Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить дубль закончились ошибкой биржи.',
            ru: 'Сколько попыток отменить дубль закончились ошибкой биржи.',
          },
        }),
        metric('blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Blacklisted Entries' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков сейчас в чёрном списке на покупку — биржа несколько раз подряд отказала (tick_size_violation/invalid_token_id).',
            ru: 'Сколько рынков сейчас в чёрном списке на покупку — биржа несколько раз подряд отказала (tick_size_violation/invalid_token_id).',
          },
        }),
        metric('trade_post', {
          label: { en: 'Post Actions', ru: 'Post Actions' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок бот реально успешно выставил на биржу за минуту (новых и после переустановки).',
            ru: 'Сколько заявок бот реально успешно выставил на биржу за минуту (новых и после переустановки).',
          },
        }),
        metric('trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Cancel Actions' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок бот реально успешно отменил на бирже за минуту.',
            ru: 'Сколько заявок бот реально успешно отменил на бирже за минуту.',
          },
        }),
        metric('order_events_total', {
          label: { en: 'Order Events', ru: 'Order Events' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько событий по своим ордерам пришло с приватного WS-канала за минуту.',
            ru: 'Сколько событий по своим ордерам пришло с приватного WS-канала за минуту.',
          },
        }),
        metric('order_events_applied', {
          label: { en: 'Order Events: Applied', ru: 'Order Events: Applied' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько WS-событий по ордерам успешно применено к локальному кэшу.',
            ru: 'Сколько WS-событий по ордерам успешно применено к локальному кэшу.',
          },
        }),
        metric('order_events_removed', {
          label: { en: 'Order Events: Removed', ru: 'Order Events: Removed' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько ордеров удалено из локального кэша по терминальному WS-событию.',
            ru: 'Сколько ордеров удалено из локального кэша по терминальному WS-событию.',
          },
        }),
        metric('order_events_unknown_status', {
          label: { en: 'Order Events: Unknown Status', ru: 'Order Events: Unknown Status' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько WS-событий пришло с незнакомым статусом ордера — не должно появляться в здоровом прогоне.',
            ru: 'Сколько WS-событий пришло с незнакомым статусом ордера — не должно появляться в здоровом прогоне.',
          },
        }),
        metric('order_events_parse_failed', {
          label: { en: 'Order Events: Parse Failed', ru: 'Order Events: Parse Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько WS-сообщений о событии ордера не удалось распарсить.',
            ru: 'Сколько WS-сообщений о событии ордера не удалось распарсить.',
          },
        }),
        metric('ws_user_connected_total', {
          label: { en: 'User WS Connected', ru: 'User WS Connected' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз приватный user-канал успешно подключился за минуту (включая переподключения).',
            ru: 'Сколько раз приватный user-канал успешно подключился за минуту (включая переподключения).',
          },
        }),
        metric('ws_user_dropped_total', {
          label: { en: 'User WS Dropped', ru: 'User WS Dropped' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз приватный user-канал оборвался за минуту.',
            ru: 'Сколько раз приватный user-канал оборвался за минуту.',
          },
        }),
        metric('ws_user_terminal_trade_total', {
          label: { en: 'User WS Terminal Trades', ru: 'User WS Terminal Trades' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько терминальных событий сделки (CONFIRMED/FAILED) прислал приватный канал — именно они триггерят обновление account-state.',
            ru: 'Сколько терминальных событий сделки (CONFIRMED/FAILED) прислал приватный канал — именно они триггерят обновление account-state.',
          },
        }),
        metric('buy_place_confirmed', {
          label: { en: 'Buy: Place Confirmed', ru: 'Buy: Place Confirmed' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько buy-заявок биржа подтвердила размещёнными за минуту.',
            ru: 'Сколько buy-заявок биржа подтвердила размещёнными за минуту.',
          },
        }),
        metric('sell_place_confirmed', {
          label: { en: 'Sell: Place Confirmed', ru: 'Sell: Place Confirmed' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько sell-заявок биржа подтвердила размещёнными за минуту.',
            ru: 'Сколько sell-заявок биржа подтвердила размещёнными за минуту.',
          },
        }),
        metric('buy_place_rejected', {
          label: { en: 'Buy: Place Rejected', ru: 'Buy: Place Rejected' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько buy-заявок биржа отклонила при размещении.',
            ru: 'Сколько buy-заявок биржа отклонила при размещении.',
          },
        }),
        metric('sell_place_rejected', {
          label: { en: 'Sell: Place Rejected', ru: 'Sell: Place Rejected' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько sell-заявок биржа отклонила при размещении.',
            ru: 'Сколько sell-заявок биржа отклонила при размещении.',
          },
        }),
        metric('buy_exchange_rejected_insufficient_balance', {
          label: { en: 'Buy: Rejected — Insufficient Balance', ru: 'Buy: Rejected — Insufficient Balance' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_place_rejected — сколько именно из-за нехватки свободного баланса на момент размещения.',
            ru: 'Из buy_place_rejected — сколько именно из-за нехватки свободного баланса на момент размещения.',
          },
        }),
        metric('sell_exchange_rejected_insufficient_balance', {
          label: { en: 'Sell: Rejected — Insufficient Balance', ru: 'Sell: Rejected — Insufficient Balance' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_place_rejected — сколько именно из-за нехватки баланса.',
            ru: 'Из sell_place_rejected — сколько именно из-за нехватки баланса.',
          },
        }),
        metric('buy_place_not_confirmed', {
          label: { en: 'Buy: Place Not Confirmed', ru: 'Buy: Place Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток разместить buy-заявку биржа не подтвердила (исход неясен) — токен приостанавливается до полного обновления account-state.',
            ru: 'Сколько попыток разместить buy-заявку биржа не подтвердила (исход неясен) — токен приостанавливается до полного обновления account-state.',
          },
        }),
        metric('sell_place_not_confirmed', {
          label: { en: 'Sell: Place Not Confirmed', ru: 'Sell: Place Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'То же самое для sell-заявок.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_place_blocked_invalid_request', {
          label: { en: 'Buy: Place Blocked — Invalid Request', ru: 'Buy: Place Blocked — Invalid Request' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток разместить buy-заявку отклонено ещё до отправки — запрос сам по себе невалиден.',
            ru: 'Сколько попыток разместить buy-заявку отклонено ещё до отправки — запрос сам по себе невалиден.',
          },
        }),
        metric('sell_place_blocked_invalid_request', {
          label: { en: 'Sell: Place Blocked — Invalid Request', ru: 'Sell: Place Blocked — Invalid Request' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'То же самое для sell-заявок.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_cancel_confirmed', {
          label: { en: 'Buy: Cancel Confirmed', ru: 'Buy: Cancel Confirmed' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько buy-заявок биржа подтвердила отменёнными.',
            ru: 'Сколько buy-заявок биржа подтвердила отменёнными.',
          },
        }),
        metric('sell_cancel_confirmed', {
          label: { en: 'Sell: Cancel Confirmed', ru: 'Sell: Cancel Confirmed' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько sell-заявок биржа подтвердила отменёнными.',
            ru: 'Сколько sell-заявок биржа подтвердила отменёнными.',
          },
        }),
        metric('buy_cancel_not_confirmed', {
          label: { en: 'Buy: Cancel Not Confirmed', ru: 'Buy: Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить buy-заявку биржа не подтвердила.',
            ru: 'Сколько попыток отменить buy-заявку биржа не подтвердила.',
          },
        }),
        metric('sell_cancel_not_confirmed', {
          label: { en: 'Sell: Cancel Not Confirmed', ru: 'Sell: Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'То же самое для sell-заявок.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_cancel_transport_error', {
          label: { en: 'Buy: Cancel Transport Error', ru: 'Buy: Cancel Transport Error' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить buy-заявку упало на транспортном уровне (сетевая ошибка, не ответ биржи).',
            ru: 'Сколько попыток отменить buy-заявку упало на транспортном уровне (сетевая ошибка, не ответ биржи).',
          },
        }),
        metric('sell_cancel_transport_error', {
          label: { en: 'Sell: Cancel Transport Error', ru: 'Sell: Cancel Transport Error' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: { en: 'То же самое для sell-заявок.', ru: 'То же самое для sell-заявок.' },
        }),
        metric('buy_matched_shares_total', {
          label: { en: 'Buy: Matched Shares', ru: 'Buy: Matched Shares' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          description: {
            en: 'Суммарный объём в контрактах, исполнившийся по buy-заявкам за минуту (по терминальным WS-событиям сделки).',
            ru: 'Суммарный объём в контрактах, исполнившийся по buy-заявкам за минуту (по терминальным WS-событиям сделки).',
          },
        }),
        metric('sell_matched_shares_total', {
          label: { en: 'Sell: Matched Shares', ru: 'Sell: Matched Shares' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Суммарный объём в контрактах, исполнившийся по sell-заявкам за минуту.',
            ru: 'Суммарный объём в контрактах, исполнившийся по sell-заявкам за минуту.',
          },
        }),
      ],
    },
    {
      id: 'buy',
      label: { en: 'Buy Actions', ru: 'Buy Actions' },
      metrics: [
        metric('buy_place', {
          label: { en: 'Buy Place', ru: 'Buy Place' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот впервые поставил новую buy-заявку там, где её раньше не было.',
            ru: 'Сколько раз за минуту бот впервые поставил новую buy-заявку там, где её раньше не было.',
          },
        }),
        metric('buy_keep', {
          label: { en: 'Buy Keep', ru: 'Buy Keep' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько уже стоящих buy-заявок бот оставил без изменений за минуту.',
            ru: 'Сколько уже стоящих buy-заявок бот оставил без изменений за минуту.',
          },
        }),
        metric('buy_replace', {
          label: { en: 'Buy Replace', ru: 'Buy Replace' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько уже стоящих buy-заявок бот переставил за минуту — причина в группе ниже.',
            ru: 'Сколько уже стоящих buy-заявок бот переставил за минуту — причина в группе ниже.',
          },
        }),
        metric('buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Buy Replace: Reprice' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_replace — переставлено только из-за смены цены reward-aware формулы, размер не менялся.',
            ru: 'Из buy_replace — переставлено только из-за смены цены reward-aware формулы, размер не менялся.',
          },
        }),
        metric('buy_replace_rung_topup', {
          label: { en: 'Buy Replace: Rung Topup', ru: 'Buy Replace: Rung Topup' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_replace — переставлено, чтобы добрать размер до целевой доли reward-ступени (target_share/est_share).',
            ru: 'Из buy_replace — переставлено, чтобы добрать размер до целевой доли reward-ступени (target_share/est_share).',
          },
        }),
        metric('buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Buy Blocked' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз бот хотел поставить/поддержать buy-заявку, но не смог — причина в группе ниже.',
            ru: 'Сколько раз бот хотел поставить/поддержать buy-заявку, но не смог — причина в группе ниже.',
          },
        }),
        metric('buy_blocked_trading_halted', {
          label: { en: 'Buy Blocked: Trading Halted', ru: 'Buy Blocked: Trading Halted' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_blocked — глобальный стоп-гейт торговли активен.',
            ru: 'Из buy_blocked — глобальный стоп-гейт торговли активен.',
          },
        }),
        metric('buy_blocked_backoff', {
          label: { en: 'Buy Blocked: Backoff', ru: 'Buy Blocked: Backoff' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_blocked — рынок сейчас под backoff после недавней серии ошибок.',
            ru: 'Из buy_blocked — рынок сейчас под backoff после недавней серии ошибок.',
          },
        }),
        metric('buy_stop', {
          label: { en: 'Buy Stop', ru: 'Buy Stop' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько buy-заявок бот полностью отменил за минуту, потому что покупать больше не нужно или нельзя.',
            ru: 'Сколько buy-заявок бот полностью отменил за минуту, потому что покупать больше не нужно или нельзя.',
          },
        }),
        metric('buy_stop_not_candidate', {
          label: { en: 'Buy Stop: Not Candidate', ru: 'Buy Stop: Not Candidate' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_stop — рынок больше не проходит фильтры кандидатуры (price-band/rate/конкурентность/reward-window).',
            ru: 'Из buy_stop — рынок больше не проходит фильтры кандидатуры (price-band/rate/конкурентность/reward-window).',
          },
        }),
        metric('buy_stop_position_ceiling_reached', {
          label: { en: 'Buy Stop: Position Ceiling Reached', ru: 'Buy Stop: Position Ceiling Reached' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_stop — позиция уже достигла потолка (POSITION_CEILING_MULTIPLIER), докупать дальше не нужно.',
            ru: 'Из buy_stop — позиция уже достигла потолка (POSITION_CEILING_MULTIPLIER), докупать дальше не нужно.',
          },
        }),
        metric('buy_stop_capital_preservation', {
          label: { en: 'Buy Stop: Capital Preservation', ru: 'Buy Stop: Capital Preservation' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из buy_stop — массовая отмена из-за cash-floor guard (CASH_PRICE_LADDER): свободного баланса стало слишком мало.',
            ru: 'Из buy_stop — массовая отмена из-за cash-floor guard (CASH_PRICE_LADDER): свободного баланса стало слишком мало.',
          },
        }),
      ],
    },
    {
      id: 'sell',
      label: { en: 'Sell Actions', ru: 'Sell Actions' },
      metrics: [
        metric('sell_place', {
          label: { en: 'Sell Place', ru: 'Sell Place' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот впервые поставил sell-заявку по купленной позиции без неё.',
            ru: 'Сколько раз за минуту бот впервые поставил sell-заявку по купленной позиции без неё.',
          },
        }),
        metric('sell_dust_liquidation_attempted_shares', {
          label: { en: 'Sell: Dust Liquidation Attempted (shares)', ru: 'Sell: Dust Liquidation Attempted (shares)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Суммарный объём в контрактах, который бот попытался продать как «пыль» — остаток меньше REWARD_MIN, не покрытый обычной sell-логикой.',
            ru: 'Суммарный объём в контрактах, который бот попытался продать как «пыль» — остаток меньше REWARD_MIN, не покрытый обычной sell-логикой.',
          },
        }),
        metric('sell_keep', {
          label: { en: 'Sell Keep', ru: 'Sell Keep' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько уже стоящих sell-заявок бот оставил без изменений за минуту.',
            ru: 'Сколько уже стоящих sell-заявок бот оставил без изменений за минуту.',
          },
        }),
        metric('sell_replace', {
          label: { en: 'Sell Replace', ru: 'Sell Replace' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько уже стоящих sell-заявок бот переставил за минуту (репрайс по midpoint).',
            ru: 'Сколько уже стоящих sell-заявок бот переставил за минуту (репрайс по midpoint).',
          },
        }),
        metric('sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Sell Blocked' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз бот хотел поставить/поддержать sell-заявку, но не смог — причина в группе ниже.',
            ru: 'Сколько раз бот хотел поставить/поддержать sell-заявку, но не смог — причина в группе ниже.',
          },
        }),
        metric('sell_blocked_trading_halted', {
          label: { en: 'Sell Blocked: Trading Halted', ru: 'Sell Blocked: Trading Halted' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_blocked — глобальный стоп-гейт торговли активен.',
            ru: 'Из sell_blocked — глобальный стоп-гейт торговли активен.',
          },
        }),
        metric('sell_blocked_backoff', {
          label: { en: 'Sell Blocked: Backoff', ru: 'Sell Blocked: Backoff' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_blocked — рынок сейчас под backoff после недавней серии ошибок.',
            ru: 'Из sell_blocked — рынок сейчас под backoff после недавней серии ошибок.',
          },
        }),
        metric('sell_stop', {
          label: { en: 'Sell Stop', ru: 'Sell Stop' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько sell-заявок бот полностью отменил за минуту без переустановки — причина в группе ниже.',
            ru: 'Сколько sell-заявок бот полностью отменил за минуту без переустановки — причина в группе ниже.',
          },
        }),
        metric('sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Sell Stop: No Inventory' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_stop — продавать больше нечего, позиция уже распродана.',
            ru: 'Из sell_stop — продавать больше нечего, позиция уже распродана.',
          },
        }),
        metric('sell_stop_below_reward_min_waiting', {
          label: { en: 'Sell Stop: Below Reward Min (Waiting)', ru: 'Sell Stop: Below Reward Min (Waiting)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_stop — остаток позиции меньше REWARD_MIN, но рынок ещё в reward-окне, бот ждёт возможности собрать в один лот вместо мгновенной ликвидации.',
            ru: 'Из sell_stop — остаток позиции меньше REWARD_MIN, но рынок ещё в reward-окне, бот ждёт возможности собрать в один лот вместо мгновенной ликвидации.',
          },
        }),
        metric('sell_stop_below_reward_min_no_candidate', {
          label: { en: 'Sell Stop: Below Reward Min (No Candidate)', ru: 'Sell Stop: Below Reward Min (No Candidate)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_stop — остаток меньше REWARD_MIN и рынок больше не в reward-окне — ждать нет смысла, уйдёт через dust-sweep.',
            ru: 'Из sell_stop — остаток меньше REWARD_MIN и рынок больше не в reward-окне — ждать нет смысла, уйдёт через dust-sweep.',
          },
        }),
        metric('sell_stop_no_book', {
          label: { en: 'Sell Stop: No Book', ru: 'Sell Stop: No Book' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из sell_stop — нет доступного стакана для расчёта безопасной цены продажи.',
            ru: 'Из sell_stop — нет доступного стакана для расчёта безопасной цены продажи.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Process (Linux only)', ru: 'Process (Linux only)' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Process CPU: Avg', ru: 'Process CPU: Avg' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          unit: 'ratio',
          description: {
            en: 'Средняя загрузка CPU процессом за минуту (0..1). Только на Linux — на macOS/dev-машине не собирается (process_metrics_disabled).',
            ru: 'Средняя загрузка CPU процессом за минуту (0..1). Только на Linux — на macOS/dev-машине не собирается (process_metrics_disabled).',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Process CPU: Max', ru: 'Process CPU: Max' },
          color: MetricColor.Slate500,
          aggregation: 'max',
          unit: 'ratio',
          description: {
            en: 'Пиковая загрузка CPU процессом за минуту.',
            ru: 'Пиковая загрузка CPU процессом за минуту.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Process RSS', ru: 'Process RSS' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          unit: 'bytes',
          description: { en: 'Резидентная память процесса (RSS).', ru: 'Резидентная память процесса (RSS).' },
        }),
        metric('process_goroutines', {
          label: { en: 'Process Goroutines', ru: 'Process Goroutines' },
          color: MetricColor.Slate500,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Число активных горутин Go-процесса — устойчивый рост может указывать на утечку.',
            ru: 'Число активных горутин Go-процесса — устойчивый рост может указывать на утечку.',
          },
        }),
      ],
    },
  ],
};
