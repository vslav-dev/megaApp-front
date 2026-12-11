import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';
import {
  KALSHI_API_METRICS_GROUP,
  KALSHI_PROCESS_METRICS_GROUP,
  KALSHI_PULSE_METRICS,
} from '@app/shared/metrics-catalog-kalshi-api';

// Порт spread-capture-bot-v4 на Kalshi: имена и смысл как у v4 с префиксом kalshi_. Инструмент —
// сторона рынка (YES или NO) в роли покупки или продажи; объёмы — в контрактах. Переустановка
// заявки — один amend: успешный считается в *_place_confirmed и kalshi_trade_post, как replace v4.
export const SPREAD_CAPTURE_BOT_V4K_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'spread-capture-bot-v4k',
  groups: [
    {
      id: 'account-value',
      label: 'Account Value',
      metrics: [
        metric('kalshi_collateral_balance', {
          label: 'Collateral Balance',
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description:
            'Баланс счёта в USD по данным биржи — сумма балансов всех шардов. Управляет лестницей цены входа (kalshi_entry_price_ceiling_pts). Обновляется вместе с account-state; насколько устарел — kalshi_account_balance_age_s.',
        }),
        metric('kalshi_estimated_open_positions_value', {
          label: 'Estimated Open Positions Value',
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description:
            'Сколько USD дала бы продажа всех позиций по лучшему биду из стаканов последнего прохода, без собственных заявок бота. Позиции без стакана или без бидов оцениваются нулём (kalshi_open_positions_no_book_count, kalshi_open_positions_empty_bid_count).',
        }),
        metric('kalshi_estimated_account_value', {
          label: 'Estimated Account Value',
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description:
            'Оценка стоимости счёта в USD: kalshi_collateral_balance плюс kalshi_estimated_open_positions_value. Оценка «продать всё по бидам», а не рыночная цена.',
        }),
        metric('kalshi_open_positions', {
          label: 'Open Positions',
          color: MetricColor.Green600,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько рынков с ненулевой позицией по леджеру бота. Только у Kalshi.',
        }),
        metric('kalshi_open_positions_no_book_count', {
          label: 'Open Positions: No Book',
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько позиций не оценены за проход: стакан по рынку не загружен. В kalshi_estimated_open_positions_value дают 0.',
        }),
        metric('kalshi_open_positions_empty_bid_count', {
          label: 'Open Positions: Empty Bid',
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько позиций не оценены за проход: в стакане нет ни одного бида на их сторону — продать некому. В оценке дают 0.',
        }),
        metric('kalshi_entry_price_ceiling_pts', {
          label: 'Entry Price Ceiling (pts)',
          color: MetricColor.Lime600,
          aggregation: 'last',
          description:
            'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER по балансу шарда 0 (с гистерезисом на подъём). На нулевой ступени равен 0 — покупки заблокированы (kalshi_capital_preservation_active).',
        }),
        metric('kalshi_resting_buy_usd', {
          label: 'Resting Buy',
          color: MetricColor.Orange600,
          unit: 'money',
          aggregation: 'last',
          description:
            'Сколько USD стоят все висящие BUY-заявки бота (цена × остаток), сумма по шардам. Сравнивается с мягким лимитом kalshi_buy_limit_usd. Только у Kalshi.',
        }),
        metric('kalshi_buy_limit_usd', {
          label: 'Buy Limit',
          color: MetricColor.Orange600,
          unit: 'money',
          aggregation: 'last',
          description:
            'Мягкий лимит висящих BUY в USD (настройка BUY_LIMIT_USD). Новая или увеличенная BUY сверх него блокируется с причиной buy_limit. 0 — лимит выключен, висящие BUY не ограничены. Только у Kalshi.',
        }),
        metric('kalshi_resting_buy_to_balance_ratio', {
          label: 'Resting Buy / Balance',
          color: MetricColor.Orange600,
          aggregation: 'max',
          description:
            'Доля баланса, связанная висящими BUY: kalshi_resting_buy_usd / kalshi_collateral_balance. В часе и дне — пик. Близко к 1 и выше — биржа начнёт отклонять BUY с insufficient_balance. Только у Kalshi.',
        }),
      ],
    },
    {
      id: 'pulse',
      label: 'Pulse',
      metrics: [
        metric('kalshi_cycle_errors', {
          label: 'Cycle Errors',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько действий с ордерами за минуту закончились отказом биржи с причиной или неясным исходом. Разбивка — *_place_rejected, *_place_not_confirmed, *_cancel_not_confirmed групп Buy и Sell Actions. Ноль — все попытки прошли.',
        }),
        metric('kalshi_reconcile_failures_cycle_chunk', {
          label: 'Reconcile Failures: Cycle Chunk',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько пачек прохода за минуту сорвались: стаканы по пачке не прочитаны, решения по её рынкам в этом проходе не принимались.',
        }),
        metric('kalshi_trading_halted', {
          label: 'Trading Halted',
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description:
            '1, если биржа не торгует (по статусу биржи): проходы стоят до следующего чтения статуса. 0 в норме. В часе и дне — пик.',
        }),
        metric('kalshi_exchange_paused', {
          label: 'Exchange Paused',
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description:
            '1, пока действует пауза записи после 5 неясных ответов подряд (биржа недоступна): ордера не отправляются, действия считаются в *_place_refused / *_cancel_refused. Пауза 30 с, удваивается до 5 мин; первый ответ по существу её снимает. Только у Kalshi.',
        }),
        metric('kalshi_kill_switch_active', {
          label: 'Kill Switch Active',
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description:
            '1, если включён kill switch (файл KILL_SWITCH_FILE или автоматически: поток счёта лежит слишком долго вне окна обслуживания). Бот снимает все свои заявки и не торгует. 0 в норме. В часе и дне — пик.',
        }),
        metric('kalshi_dry_run', {
          label: 'Dry Run',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description:
            '1 — режим dry run: решения пишутся в лог и считаются в kalshi_buy_dry_run / kalshi_sell_dry_run, ордера не отправляются. 0 — боевой режим. Только у Kalshi.',
        }),
        metric('kalshi_ms_since_last_mutation', {
          label: 'Time Since Last Mutation (ms)',
          color: MetricColor.Amber600,
          aggregation: 'last',
          description:
            'Сколько миллисекунд прошло с последнего изменения ордера, подтверждённого биржей (постановка, amend, отмена). Публикуется в конце прохода. Устойчивый рост — бот давно ничего не меняет на бирже.',
        }),
        metric('kalshi_account_balance_age_s', {
          label: 'Account Balance Age (s)',
          color: MetricColor.Amber600,
          aggregation: 'max',
          description:
            'Сколько секунд прошло с последнего успешного чтения баланса. В норме не выше интервала обновления account-state; рост — лестница цены и лимит работают по старому балансу.',
        }),
        metric('kalshi_account_positions_age_s', {
          label: 'Account Positions Age (s)',
          color: MetricColor.Amber600,
          aggregation: 'max',
          description:
            'Сколько секунд прошло с последнего успешного чтения позиций. В норме не выше интервала обновления account-state; рост — инвентарь устарел.',
        }),
        ...KALSHI_PULSE_METRICS,
      ],
    },
    {
      id: 'performance',
      label: 'Performance',
      metrics: [
        metric('kalshi_cycle_duration_ms', {
          label: 'Cycle Duration (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description:
            'Длительность одного полного прохода по рабочему набору (кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией). Растёт с размером набора и числом действий, упирающихся в бюджет записи.',
        }),
        metric('kalshi_cycle_chunk_ms_avg', {
          label: 'Cycle Chunk Duration: Avg (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: 'Средняя обработка одной пачки прохода за минуту: чтение стаканов плюс решения и исполнение.',
        }),
        metric('kalshi_cycle_chunk_ms_max', {
          label: 'Cycle Chunk Duration: Max (ms)',
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: 'Самая долгая обработка одной пачки за минуту.',
        }),
        metric('kalshi_cycle_chunk_books_ms_avg', {
          label: 'Cycle Chunk Books Duration: Avg (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description:
            'Из kalshi_cycle_chunk_ms_avg — среднее чтение стаканов пачки. Вместе с kalshi_cycle_chunk_reconcile_ms_avg показывает, куда уходит время.',
        }),
        metric('kalshi_cycle_chunk_books_ms_max', {
          label: 'Cycle Chunk Books Duration: Max (ms)',
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: 'Самое долгое чтение стаканов пачки за минуту.',
        }),
        metric('kalshi_cycle_chunk_reconcile_ms_avg', {
          label: 'Cycle Chunk Reconcile Duration: Avg (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description:
            'Из kalshi_cycle_chunk_ms_avg — среднее время решений и исполнения по пачке без чтения стаканов. Растёт при ожидании бюджета записи.',
        }),
        metric('kalshi_cycle_chunk_reconcile_ms_max', {
          label: 'Cycle Chunk Reconcile Duration: Max (ms)',
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: 'Самое долгое исполнение решений по пачке за минуту.',
        }),
        metric('kalshi_decision_book_age_ms_avg', {
          label: 'Decision Book Age: Avg (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description:
            'Средний возраст стакана в момент решения: от чтения стакана до решения по рынку. Больше BOOK_MAX_AGE к отправке — действие блокируется как stale_book. Только у Kalshi.',
        }),
        metric('kalshi_decision_book_age_ms_max', {
          label: 'Decision Book Age: Max (ms)',
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: 'Самый старый стакан в момент решения за минуту. Только у Kalshi.',
        }),
        metric('kalshi_account_state_refresh_ms', {
          label: 'Account State Refresh Duration (ms)',
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: 'Длительность одного полного обновления account-state (баланс и позиции) с биржи.',
        }),
      ],
    },
    {
      id: 'event-layer',
      label: 'Event Layer Health',
      metrics: [
        metric('kalshi_reconcile_cycles', {
          label: 'Reconcile Cycles',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько полных проходов по рабочему набору бот завершил за минуту. Длительность прохода — kalshi_cycle_duration_ms.',
        }),
        metric('kalshi_cycle_chunks_total', {
          label: 'Cycle Chunks',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько пачек рынков (одно чтение стаканов на пачку) обработали проходы, завершённые за минуту.',
        }),
        metric('kalshi_cycle_chunk_size_avg', {
          label: 'Cycle Chunk Size: Avg',
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: 'Средний размер пачки за минуту, в рынках. Меньше максимума бывает у последней пачки прохода.',
        }),
        metric('kalshi_cycle_chunk_size_max', {
          label: 'Cycle Chunk Size: Max',
          color: MetricColor.Blue400,
          aggregation: 'max',
          description: 'Самая большая пачка за минуту, в рынках.',
        }),
        metric('kalshi_account_state_refresh_total', {
          label: 'Account State Refreshes',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту account-state (баланс и позиции) полностью обновлён с биржи. Поводы: сделка, событие позиции, подключение потока счёта, старт, потолок интервала.',
        }),
        metric('kalshi_account_state_pending_confirmation_total', {
          label: 'Account State Pending Confirmation',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту рынок встал на паузу из-за неясного исхода действия с ордером (обрыв, таймаут, 5xx, занятый id): бот не трогает рынок до события потока счёта или точечной проверки. Сейчас на паузе — kalshi_pending_confirmation_tokens.',
        }),
        metric('kalshi_pending_confirmation_tokens', {
          label: 'Markets Pending Confirmation',
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description:
            'Сколько рынков на паузе из-за неясного исхода ордера за последний проход. В норме 0 или единицы; рост без спада — паузы не снимаются. В часе и дне — пик.',
        }),
        metric('kalshi_pending_confirmation_resolved_by_check', {
          label: 'Pause Resolved By Check',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько пауз за минуту сняла точечная проверка на бирже, а не событие потока счёта. Стабильно ненулевое — события теряются.',
        }),
        metric('kalshi_pending_confirmation_check_failed', {
          label: 'Pause Check Failed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько точечных проверок рынка на паузе за минуту не получили ответа биржи. Пауза остаётся, проверка повторится.',
        }),
        metric('kalshi_order_events_total', {
          label: 'Order Events',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько событий по своим ордерам пришло из потока счёта (WebSocket) за минуту, включая битые. Этим потоком ведётся кэш открытых ордеров (kalshi_orders_total).',
        }),
        metric('kalshi_order_events_applied', {
          label: 'Order Events: Applied',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Из kalshi_order_events_total — сколько событий изменили кэш ордеров.',
        }),
        metric('kalshi_order_events_removed', {
          label: 'Order Events: Removed',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Из kalshi_order_events_applied — сколько убрали ордер из кэша: исполнен, отменён или остаток ноль.',
        }),
        metric('kalshi_order_events_parse_failed', {
          label: 'Order Events: Parse Failed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Из kalshi_order_events_total — сколько событий не разобрано. Норма — ноль; иначе изменился формат событий биржи.',
        }),
        metric('kalshi_ws_user_connected_total', {
          label: 'User WS Connected',
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту поток счёта подключился — первый коннект и переподключения. Каждое подключение запускает аудит ордеров и обновление account-state.',
        }),
        metric('kalshi_ws_user_dropped_total', {
          label: 'User WS Dropped',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту поток счёта оборвался. Пока он лежит, BUY, увеличивающие риск, блокируются (stream_down).',
        }),
        metric('kalshi_account_stream_down', {
          label: 'Account Stream Down',
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description:
            '1, если поток счёта не подключён на конец прохода. Долгий простой вне окна обслуживания включает kill switch. В часе и дне — пик. Только у Kalshi.',
        }),
        metric('kalshi_self_trade_cancels', {
          label: 'Self-Trade Cancels',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько своих ордеров за минуту отменила защита биржи от сделки с самим собой: другой ордер этого же аккаунта (бота или ручной) пересёк его. Норма — ноль. Только у Kalshi.',
        }),
        metric('kalshi_fills', {
          label: 'Fills',
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько исполнений своих ордеров пришло из потока счёта за минуту. Только у Kalshi.',
        }),
        metric('kalshi_fills_taker', {
          label: 'Fills: Taker',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Из kalshi_fills — исполнения, где бот был тейкером. Ожидается ноль, кроме ликвидации пыли. Только у Kalshi.',
        }),
        metric('kalshi_fill_contracts', {
          label: 'Fill Contracts',
          color: MetricColor.Green600,
          aggregation: 'sum',
          description: 'Сколько контрактов исполнено за минуту по всем kalshi_fills. Только у Kalshi.',
        }),
      ],
    },
    {
      id: 'candidate-feed',
      label: 'Candidate Feed',
      metrics: [
        metric('kalshi_candidate_feed_refresh_ms', {
          label: 'Candidate Feed Refresh (ms)',
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: 'Длительность последнего запроса кандидатов у kalshi-scanner: HTTP-запрос и разбор ответа.',
        }),
        metric('kalshi_candidate_feed_generation', {
          label: 'Candidate Feed Generation',
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: 'Номер обхода каталога kalshi-scanner, по которому собран текущий список кандидатов.',
        }),
        metric('kalshi_candidate_feed_age_ms', {
          label: 'Candidate Feed Age (ms)',
          color: MetricColor.Cyan700,
          aggregation: 'max',
          description:
            'Возраст текущего списка кандидатов: сколько прошло с конца обхода сканера, из которого он собран. Выше CANDIDATES_MAX_AGE — предупреждение в логе. В часе и дне — пик.',
        }),
        metric('kalshi_candidate_feed_tokens', {
          label: 'Candidate Feed Instruments',
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько пар «рынок + сторона YES/NO» в полученном списке кандидатов. Совпадает с kalshi_candidates_stage1_total.',
        }),
        metric('kalshi_candidate_feed_markets', {
          label: 'Candidate Feed Markets',
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько рынков со справочными данными (сетка цен, статус) пришло в ответе сканера. Только у Kalshi.',
        }),
        metric('kalshi_candidate_feed_unchanged', {
          label: 'Candidate Feed Unchanged',
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько запросов кандидатов за минуту вернули тот же обход, что и прошлый. У v4 это флаг, здесь счётчик. Долгий ряд без новых поколений — сканер не публикует обходы.',
        }),
        metric('kalshi_candidate_feed_errors', {
          label: 'Candidate Feed Errors',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько запросов кандидатов у kalshi-scanner за минуту закончились ошибкой. Бот торгует по последнему списку, он стареет — см. kalshi_candidate_feed_age_ms.',
        }),
      ],
    },
    {
      id: 'candidates',
      label: 'Candidates and Worklist',
      metrics: [
        metric('kalshi_candidates_stage1_total', {
          label: 'Candidates: Stage 1 Total',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько пар «рынок + сторона» прошли грубый фильтр уровня 1 у сканера (шард, цена, диапазон бида, спред, объём, сроки, возраст рынка). Причины отсева — группа Drop Reasons.',
        }),
        metric('kalshi_candidates_stage2_total', {
          label: 'Candidates: Stage 2 Total',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько кандидатов за последний проход прошли живую проверку эффективного спреда по стакану.',
        }),
        metric('kalshi_candidates_stage2_effective_spread_avg_pts', {
          label: 'Effective Spread: Avg (pts)',
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description:
            'Средний эффективный спред в пунктах по кандидатам за последний проход; кандидаты без измеримого спреда не входят. Диагностика, на решения не влияет.',
        }),
        metric('kalshi_candidates_stage2_effective_spread_min_pts', {
          label: 'Effective Spread: Min (pts)',
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: 'Минимальный эффективный спред в пунктах по кандидатам за последний проход.',
        }),
        metric('kalshi_worklist_total', {
          label: 'Worklist',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько рынков в рабочем наборе последнего прохода: кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией. Только у Kalshi.',
        }),
        metric('kalshi_legacy_positions', {
          label: 'Legacy Positions',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько позиций за проход стоят на инструментах вне кандидатов: новых покупок нет, продажа сопровождается. Норма.',
        }),
        metric('kalshi_books_missing', {
          label: 'Missing Books',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько рынков за последний проход остались без стакана — решение по ним пропущено. Внимания стоит резкий рост.',
        }),
        metric('kalshi_markets_no_info', {
          label: 'Markets Without Info',
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description:
            'Сколько рынков за проход пропущены без справочных данных (нет сетки цен) — оценить цену нельзя, запрос повторится. В часе и дне — пик. Только у Kalshi.',
        }),
        metric('kalshi_markets_closed', {
          label: 'Markets Closed',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько рынков рабочего набора закрыты за последний проход: бот их не трогает, биржа сама снимает заявки и рассчитывает позиции. Только у Kalshi.',
        }),
        metric('kalshi_sell_coverage_covered_shares', {
          label: 'Sell Coverage: Covered (contracts)',
          color: MetricColor.Cyan600,
          aggregation: 'last',
          description: 'Сколько контрактов в позициях за проход защищены живой SELL-заявкой.',
        }),
        metric('kalshi_sell_coverage_uncovered_shares', {
          label: 'Sell Coverage: Uncovered (contracts)',
          color: MetricColor.Amber600,
          aggregation: 'last',
          description:
            'Сколько контрактов в позициях за проход без SELL-заявки. Обычно кратко после покупки; устойчиво ненулевое стоит проверить.',
        }),
      ],
    },
    {
      id: 'drop-reasons',
      label: 'Drop Reasons',
      metrics: [
        metric('kalshi_candidates_stage1_dropped_shard', {
          label: 'Dropped: Shard',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько сторон рынков отброшено уровнем 1: рынок на шарде биржи вне TRADED_SHARDS. Только у Kalshi.',
        }),
        metric('kalshi_candidates_stage1_dropped_no_price', {
          label: 'Dropped: No Price',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: нет валидного бида или аска, либо бид выше аска.',
        }),
        metric('kalshi_candidates_stage1_dropped_bid_range', {
          label: 'Dropped: Bid Range',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: бид вне разрешённого диапазона входа.',
        }),
        metric('kalshi_candidates_stage1_dropped_spread', {
          label: 'Dropped: Spread',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: наивный спред топ-бид/топ-аск ниже порога.',
        }),
        metric('kalshi_candidates_stage1_dropped_volume', {
          label: 'Dropped: Volume',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: объём торгов ниже минимума.',
        }),
        metric('kalshi_candidates_stage1_dropped_missing_dates', {
          label: 'Dropped: Missing Dates',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: у рынка нет даты открытия или закрытия.',
        }),
        metric('kalshi_candidates_stage1_dropped_days_to_end', {
          label: 'Dropped: Days to End',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: до закрытия меньше минимума дней.',
        }),
        metric('kalshi_candidates_stage1_dropped_market_age', {
          label: 'Dropped: Market Age',
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: 'Сколько сторон рынков отброшено уровнем 1: рынок открыт слишком недавно.',
        }),
      ],
    },
    {
      id: 'orders',
      label: 'Orders and Trades',
      metrics: [
        metric('kalshi_orders_total', {
          label: 'Open Orders',
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько ордеров бот считает висящими на бирже по леджеру (поток счёта, ответы биржи, точечные проверки; аудит только сверяет). При kill switch — сколько осталось после массовой отмены.',
        }),
        metric('kalshi_orders_buy', {
          label: 'Buy Orders',
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: 'Из kalshi_orders_total — висящие BUY.',
        }),
        metric('kalshi_orders_sell', {
          label: 'Sell Orders',
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: 'Из kalshi_orders_total — висящие SELL. В часе и дне — пик.',
        }),
        metric('kalshi_orders_buy_shares', {
          label: 'Buy Orders: Contracts',
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: 'Остаток в контрактах по всем висящим BUY.',
        }),
        metric('kalshi_orders_sell_shares', {
          label: 'Sell Orders: Contracts',
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: 'Остаток в контрактах по всем висящим SELL.',
        }),
        metric('kalshi_trade_post', {
          label: 'Post Actions',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок и amend биржа подтвердила за минуту. По сторонам — kalshi_buy_place_confirmed, kalshi_sell_place_confirmed.',
        }),
        metric('kalshi_trade_cancel', {
          label: 'Cancel Actions',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отдельных отмен (решение stop) биржа подтвердила за минуту, без отмен дублей. По сторонам — kalshi_buy_cancel_confirmed, kalshi_sell_cancel_confirmed.',
        }),
        metric('kalshi_duplicate_orders_canceled', {
          label: 'Duplicate Orders Canceled',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько лишних ордеров (больше одного на инструмент) бот отменил за минуту. Ноль — дублей не было; дубли — признак гонки или сбоя.',
        }),
        metric('kalshi_duplicate_orders_already_gone', {
          label: 'Duplicate Orders Already Gone',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько «дублей» биржа назвала уже несуществующими — устаревшая запись в леджере, убирается.',
        }),
        metric('kalshi_duplicate_orders_not_confirmed', {
          label: 'Duplicate Orders Cancel Not Confirmed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен дублей за минуту закончились без ясного ответа биржи. Рынок встаёт на паузу до подтверждения.',
        }),
        metric('kalshi_duplicate_orders_cancel_refused', {
          label: 'Duplicate Orders Cancel Refused',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен дублей не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка процесса до отправки. Дубль снимется позже.',
        }),
        metric('kalshi_orders_audit_runs', {
          label: 'Orders Audit Runs',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько REST-сверок открытых ордеров с леджером прошло за минуту (по интервалу и после подключения потока счёта).',
        }),
        metric('kalshi_orders_audit_missing_in_cache', {
          label: 'Orders Audit: Missing In Cache',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько ордеров за минуту аудит нашёл на бирже, но не в леджере (добавлены). Норма — ноль. У v4 — гейдж итога аудита, здесь счётчик.',
        }),
        metric('kalshi_orders_audit_extra_in_cache', {
          label: 'Orders Audit: Extra In Cache',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько ордеров за минуту аудит нашёл в леджере, но не на бирже (убраны). Устойчиво ненулевое — теряются события потока счёта. У v4 — гейдж, здесь счётчик.',
        }),
      ],
    },
    {
      id: 'buy',
      label: 'Buy Actions',
      metrics: [
        metric('kalshi_buy_place', {
          label: 'Buy Place',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот решил поставить новую BUY на инструменте без BUY. Счётчик решений; выставленные — kalshi_buy_place_confirmed.',
        }),
        metric('kalshi_buy_keep', {
          label: 'Buy Keep',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот оставил висящую BUY без изменений. Считается при каждой проверке, масштаб — размер набора.',
        }),
        metric('kalshi_buy_replace', {
          label: 'Buy Replace',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот решил переставить BUY (amend) по новой цене или размеру. Причины — группа Buy: Reasons.',
        }),
        metric('kalshi_buy_blocked', {
          label: 'Buy Blocked',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот хотел поставить или поддержать BUY, но не смог. Причины — группа Buy: Reasons.',
        }),
        metric('kalshi_buy_stop', {
          label: 'Buy Stop',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот решил не покупать на инструменте и снять BUY, если она есть. Считает решения при каждой проверке. Причины — группа Buy: Reasons.',
        }),
        metric('kalshi_buy_place_confirmed', {
          label: 'Buy Place Confirmed',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько постановок и amend BUY биржа подтвердила за минуту.',
        }),
        metric('kalshi_buy_place_rejected', {
          label: 'Buy Place Rejected',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend BUY биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_buy_backoff_active); invalid_price и market_not_found — чёрный список; пауза торгов останавливает шард; insufficient_balance — без backoff (kalshi_buy_exchange_rejected_insufficient_balance).',
        }),
        metric('kalshi_buy_place_not_confirmed', {
          label: 'Buy Place Not Confirmed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend BUY за минуту остались без ясного ответа (обрыв, таймаут, 5xx, занятый id) — ордер мог встать. Рынок на паузе до подтверждения.',
        }),
        metric('kalshi_buy_place_refused', {
          label: 'Buy Place Refused',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend BUY не ушли с точным «нет»: 429 или пауза записи (kalshi_exchange_paused). Ничего не выставлено, повтор в следующем проходе.',
        }),
        metric('kalshi_buy_place_blocked_invalid_request', {
          label: 'Buy Place Blocked: Not Sent',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend BUY не отправлены вовсе: остановка процесса или таймаут до отправки.',
        }),
        metric('kalshi_buy_cancel_confirmed', {
          label: 'Buy Cancel Confirmed',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько отдельных отмен BUY (решение stop) биржа подтвердила за минуту.',
        }),
        metric('kalshi_buy_cancel_already_gone', {
          label: 'Buy Cancel Already Gone',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен или amend BUY нашли ордер уже исчезнувшим (исполнен или снят). Запись убирается из леджера.',
        }),
        metric('kalshi_buy_cancel_not_confirmed', {
          label: 'Buy Cancel Not Confirmed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен BUY за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
        }),
        metric('kalshi_buy_cancel_refused', {
          label: 'Buy Cancel Refused',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен BUY не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки. Ордер остался.',
        }),
        metric('kalshi_buy_dry_run', {
          label: 'Buy Dry Run',
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько действий с BUY за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
        }),
        metric('kalshi_buy_backoff_active', {
          label: 'Buy Backoff Active',
          color: MetricColor.Orange600,
          aggregation: 'max',
          integerValued: true,
          description:
            'Сколько инструментов на паузе BUY после отказов биржи. Пауза растёт по Фибоначчи в минутах до суток, успех сбрасывает. В часе и дне — пик.',
        }),
        metric('kalshi_blacklisted_entries', {
          label: 'Blacklisted Entries',
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description:
            'Сколько инструментов в чёрном списке до перезапуска: биржа ответила invalid_price (инструмент) или market_not_found (весь рынок).',
        }),
        metric('kalshi_capital_preservation_active', {
          label: 'Capital Preservation Active',
          color: MetricColor.Orange600,
          aggregation: 'max',
          integerValued: true,
          description:
            '1, если баланс хотя бы одного шарда на нулевой ступени лестницы цены — покупки там заблокированы. 0 в норме. В часе и дне — пик.',
        }),
      ],
    },
    {
      id: 'buy-reasons',
      label: 'Buy: Reasons',
      metrics: [
        metric('kalshi_buy_blocked_no_book', {
          label: 'Buy Blocked: No Book',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'BUY заблокирована: нет стакана по рынку.',
        }),
        metric('kalshi_buy_blocked_below_min', {
          label: 'Buy Blocked: Below Min',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'BUY заблокирована: нужный объём меньше минимального размера заявки.',
        }),
        metric('kalshi_buy_blocked_backoff', {
          label: 'Buy Blocked: Backoff',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'BUY заблокирована: инструмент на паузе после отказа биржи (kalshi_buy_backoff_active).',
        }),
        metric('kalshi_buy_blocked_trading_halted', {
          label: 'Buy Blocked: Trading Halted',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'BUY заблокирована: торги на шарде остановлены (ответ trading_is_paused / exchange_is_paused).',
        }),
        metric('kalshi_buy_blocked_stale_book', {
          label: 'Buy Blocked: Stale Book',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Действие с BUY заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки (ждал бюджет записи). Только у Kalshi.',
        }),
        metric('kalshi_buy_blocked_stream_down', {
          label: 'Buy Blocked: Stream Down',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'BUY, увеличивающая риск, заблокирована: поток счёта не подключён, исполнение может пройти незамеченным. Только у Kalshi.',
        }),
        metric('kalshi_buy_blocked_price_off_grid', {
          label: 'Buy Blocked: Price Off Grid',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'BUY заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль; событие unexpected_price_off_grid. Только у Kalshi.',
        }),
        metric('kalshi_buy_blocked_self_cross', {
          label: 'Buy Blocked: Self Cross',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'BUY заблокирована: пересекла бы собственный ордер на этом рынке (YES и NO — две стороны одной книги). Только у Kalshi.',
        }),
        metric('kalshi_buy_blocked_buy_limit', {
          label: 'Buy Blocked: Buy Limit',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'BUY заблокирована: висящие BUY шарда превысили бы мягкий лимит kalshi_buy_limit_usd. Только у Kalshi.',
        }),
        metric('kalshi_buy_exchange_rejected_insufficient_balance', {
          label: 'Buy Rejected: Insufficient Balance',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько BUY биржа отклонила с insufficient_balance — жёсткий предел баланса ниже мягкого лимита. Backoff не ставится: лимит нужно снизить.',
        }),
        metric('kalshi_buy_replace_reprice', {
          label: 'Buy Replace: Reprice',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Решение переставить BUY из-за цены при том же размере.',
        }),
        metric('kalshi_buy_replace_size_change', {
          label: 'Buy Replace: Size Change',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Решение переставить BUY из-за нужного объёма (частичное исполнение, изменился целевой размер).',
        }),
        metric('kalshi_buy_stop_no_deficit', {
          label: 'Buy Stop: No Deficit',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Покупка не нужна: целевой размер позиции набран.',
        }),
        metric('kalshi_buy_stop_market_dropped_out', {
          label: 'Buy Stop: Market Dropped Out',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'BUY снимается: инструмент с висящей BUY выпал из кандидатов. Позиция не трогается.',
        }),
        metric('kalshi_buy_stop_no_candidate', {
          label: 'Buy Stop: No Candidate',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Покупка не рассматривается: инструмент не кандидат и BUY нет (ведётся из-за позиции или ордера).',
        }),
        metric('kalshi_buy_stop_entry_blacklisted', {
          label: 'Buy Stop: Entry Blacklisted',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Покупка запрещена: инструмент в чёрном списке (kalshi_blacklisted_entries).',
        }),
        metric('kalshi_buy_stop_queue_too_deep', {
          label: 'Buy Stop: Queue Too Deep',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Покупка снята: очередь чужих бидов перед ценой глубже лимита в USD.',
        }),
        metric('kalshi_buy_stop_effective_spread_too_tight', {
          label: 'Buy Stop: Effective Spread Too Tight',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Покупка снята: эффективный спред по живому стакану ниже порога. Продажу не касается.',
        }),
        metric('kalshi_buy_stop_capital_preservation', {
          label: 'Buy Stop: Capital Preservation',
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Покупка снята: баланс шарда на нулевой ступени лестницы цены (kalshi_capital_preservation_active).',
        }),
      ],
    },
    {
      id: 'sell',
      label: 'Sell Actions',
      metrics: [
        metric('kalshi_sell_place', {
          label: 'Sell Place',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот решил поставить SELL по позиции без SELL (включая ликвидацию пыли). Счётчик решений; выставленные — kalshi_sell_place_confirmed.',
        }),
        metric('kalshi_sell_dust_liquidation_attempted_shares', {
          label: 'Sell Dust Liquidation Attempted (contracts)',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description:
            'Сколько контрактов за минуту бот решил продать как пыль — остаток меньше минимальной заявки, продаётся сразу (IOC). Решение входит в kalshi_sell_place.',
        }),
        metric('kalshi_sell_keep', {
          label: 'Sell Keep',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот оставил висящую SELL без изменений (в том числе за глубокой очередью).',
        }),
        metric('kalshi_sell_replace', {
          label: 'Sell Replace',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько раз за минуту бот решил переставить SELL (amend). Причины — группа Sell: Reasons.',
        }),
        metric('kalshi_sell_blocked', {
          label: 'Sell Blocked',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот хотел поставить или поддержать SELL, но не смог. Причины — группа Sell: Reasons.',
        }),
        metric('kalshi_sell_stop', {
          label: 'Sell Stop',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько раз за минуту бот решил не продавать: позиции нет или инструмент в чёрном списке; висящая SELL снимается. Считается при каждой проверке.',
        }),
        metric('kalshi_sell_place_confirmed', {
          label: 'Sell Place Confirmed',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько постановок и amend SELL биржа подтвердила за минуту.',
        }),
        metric('kalshi_sell_place_rejected', {
          label: 'Sell Place Rejected',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend SELL биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_sell_backoff_active); invalid_price и market_not_found — чёрный список.',
        }),
        metric('kalshi_sell_place_not_confirmed', {
          label: 'Sell Place Not Confirmed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend SELL за минуту остались без ясного ответа — ордер мог встать. Рынок на паузе до подтверждения.',
        }),
        metric('kalshi_sell_place_refused', {
          label: 'Sell Place Refused',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend SELL не ушли с точным «нет»: 429 или пауза записи. Повтор в следующем проходе.',
        }),
        metric('kalshi_sell_place_blocked_invalid_request', {
          label: 'Sell Place Blocked: Not Sent',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько постановок или amend SELL не отправлены вовсе: остановка процесса или таймаут до отправки.',
        }),
        metric('kalshi_sell_cancel_confirmed', {
          label: 'Sell Cancel Confirmed',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько отдельных отмен SELL (решение stop) биржа подтвердила за минуту.',
        }),
        metric('kalshi_sell_cancel_already_gone', {
          label: 'Sell Cancel Already Gone',
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен или amend SELL нашли ордер уже исчезнувшим (исполнен или снят при закрытии рынка).',
        }),
        metric('kalshi_sell_cancel_not_confirmed', {
          label: 'Sell Cancel Not Confirmed',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен SELL за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
        }),
        metric('kalshi_sell_cancel_refused', {
          label: 'Sell Cancel Refused',
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'Сколько отмен SELL не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки.',
        }),
        metric('kalshi_sell_dry_run', {
          label: 'Sell Dry Run',
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько действий с SELL за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
        }),
        metric('kalshi_sell_backoff_active', {
          label: 'Sell Backoff Active',
          color: MetricColor.Pink600,
          aggregation: 'max',
          integerValued: true,
          description: 'Сколько инструментов на паузе SELL после отказов биржи. В часе и дне — пик.',
        }),
      ],
    },
    {
      id: 'sell-reasons',
      label: 'Sell: Reasons',
      metrics: [
        metric('kalshi_sell_blocked_no_book', {
          label: 'Sell Blocked: No Book',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'SELL заблокирована: нет стакана по рынку.',
        }),
        metric('kalshi_sell_blocked_below_min', {
          label: 'Sell Blocked: Below Min',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'SELL заблокирована: объём меньше минимального размера заявки.',
        }),
        metric('kalshi_sell_blocked_queue_too_deep', {
          label: 'Sell Blocked: Queue Too Deep',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Новая SELL не ставится: очередь чужих заявок перед ценой глубже лимита в USD.',
        }),
        metric('kalshi_sell_blocked_backoff', {
          label: 'Sell Blocked: Backoff',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'SELL заблокирована: инструмент на паузе после отказа биржи (kalshi_sell_backoff_active).',
        }),
        metric('kalshi_sell_blocked_trading_halted', {
          label: 'Sell Blocked: Trading Halted',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'SELL заблокирована: торги на шарде остановлены.',
        }),
        metric('kalshi_sell_blocked_stale_book', {
          label: 'Sell Blocked: Stale Book',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Действие с SELL заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки. Только у Kalshi.',
        }),
        metric('kalshi_sell_blocked_price_off_grid', {
          label: 'Sell Blocked: Price Off Grid',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: 'SELL заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль. Только у Kalshi.',
        }),
        metric('kalshi_sell_blocked_sell_exceeds_position', {
          label: 'Sell Blocked: Exceeds Position',
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description:
            'SELL заблокирована: объём больше позиции по леджеру. Норма — ноль; событие unexpected_sell_exceeds_position. Только у Kalshi.',
        }),
        metric('kalshi_sell_blocked_self_cross', {
          label: 'Sell Blocked: Self Cross',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'SELL заблокирована: пересекла бы собственный ордер на этом рынке. Только у Kalshi.',
        }),
        metric('kalshi_sell_exchange_rejected_insufficient_balance', {
          label: 'Sell Rejected: Insufficient Balance',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Сколько SELL биржа отклонила с insufficient_balance. Редко, стоит разбора по логам.',
        }),
        metric('kalshi_sell_replace_reprice', {
          label: 'Sell Replace: Reprice',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Решение переставить SELL из-за цены при том же размере.',
        }),
        metric('kalshi_sell_replace_expand', {
          label: 'Sell Replace: Expand',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Решение переставить SELL с увеличением размера: позиция выросла.',
        }),
        metric('kalshi_sell_replace_reduce', {
          label: 'Sell Replace: Reduce',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Решение переставить SELL с уменьшением размера: часть позиции уже продана.',
        }),
        metric('kalshi_sell_stop_no_inventory', {
          label: 'Sell Stop: No Inventory',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Продавать нечего: позиции нет. Считается при каждой проверке, значение большое и ожидаемое.',
        }),
        metric('kalshi_sell_stop_entry_blacklisted', {
          label: 'Sell Stop: Entry Blacklisted',
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: 'Продажа запрещена: инструмент в чёрном списке. У v4 входит в sell_stop без отдельной метрики.',
        }),
      ],
    },
    KALSHI_API_METRICS_GROUP,
    KALSHI_PROCESS_METRICS_GROUP,
  ],
};
