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
      label: { en: 'Account Value', ru: 'Стоимость счёта' },
      metrics: [
        metric('kalshi_collateral_balance', {
          label: { en: 'Collateral Balance', ru: 'Баланс обеспечения' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Account balance in USD per the exchange: the sum of the balances of all shards. Drives the entry price ladder (kalshi_entry_price_ceiling_pts). Updated together with the account state; how stale it is shows in kalshi_account_balance_age_s.',
            ru: 'Баланс счёта в USD по данным биржи — сумма балансов всех шардов. Управляет лестницей цены входа (kalshi_entry_price_ceiling_pts). Обновляется вместе с account-state; насколько устарел — kalshi_account_balance_age_s.',
          },
        }),
        metric('kalshi_estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Оценка стоимости открытых позиций' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: "How many USD selling all positions at the best bid of the last pass's books would give, excluding the bot's own orders. Positions without a book or without bids are valued at zero (kalshi_open_positions_no_book_count, kalshi_open_positions_empty_bid_count).",
            ru: 'Сколько USD дала бы продажа всех позиций по лучшему биду из стаканов последнего прохода, без собственных заявок бота. Позиции без стакана или без бидов оцениваются нулём (kalshi_open_positions_no_book_count, kalshi_open_positions_empty_bid_count).',
          },
        }),
        metric('kalshi_estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Оценка стоимости счёта' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Estimated account value in USD: kalshi_collateral_balance plus kalshi_estimated_open_positions_value. A "sell everything at the bids" estimate, not the market price.',
            ru: 'Оценка стоимости счёта в USD: kalshi_collateral_balance плюс kalshi_estimated_open_positions_value. Оценка «продать всё по бидам», а не рыночная цена.',
          },
        }),
        metric('kalshi_open_positions', {
          label: { en: 'Open Positions', ru: 'Открытые позиции' },
          color: MetricColor.Green600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many markets have a nonzero position per the bot's ledger. Kalshi only.",
            ru: 'Сколько рынков с ненулевой позицией по леджеру бота. Только у Kalshi.',
          },
        }),
        metric('kalshi_open_positions_no_book_count', {
          label: { en: 'Open Positions: No Book', ru: 'Открытые позиции: нет стакана' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many positions were not valued in the pass: the market's book was not loaded. They contribute 0 to kalshi_estimated_open_positions_value.",
            ru: 'Сколько позиций не оценены за проход: стакан по рынку не загружен. В kalshi_estimated_open_positions_value дают 0.',
          },
        }),
        metric('kalshi_open_positions_empty_bid_count', {
          label: { en: 'Open Positions: Empty Bid', ru: 'Открытые позиции: пустой бид' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many positions were not valued in the pass: the book has not a single bid on their side, so there is no one to sell to. They contribute 0 to the estimate.',
            ru: 'Сколько позиций не оценены за проход: в стакане нет ни одного бида на их сторону — продать некому. В оценке дают 0.',
          },
        }),
        metric('kalshi_entry_price_ceiling_pts', {
          label: { en: 'Entry Price Ceiling (pts)', ru: 'Потолок цены входа (п.)' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          description: {
            en: "The current entry price ceiling in points: the CASH_PRICE_LADDER rung chosen by shard 0's balance (with hysteresis on the way up). At the zero rung it equals 0, and buys are blocked (kalshi_capital_preservation_active).",
            ru: 'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER по балансу шарда 0 (с гистерезисом на подъём). На нулевой ступени равен 0 — покупки заблокированы (kalshi_capital_preservation_active).',
          },
        }),
        metric('kalshi_resting_buy_usd', {
          label: { en: 'Resting Buy', ru: 'Висящие покупки' },
          color: MetricColor.Orange600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: "How many USD all the bot's resting BUY orders are worth (price × remaining size), summed over shards. Compared with the soft limit kalshi_buy_limit_usd. Kalshi only.",
            ru: 'Сколько USD стоят все висящие BUY-заявки бота (цена × остаток), сумма по шардам. Сравнивается с мягким лимитом kalshi_buy_limit_usd. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_limit_usd', {
          label: { en: 'Buy Limit', ru: 'Лимит покупок' },
          color: MetricColor.Orange600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Soft limit on resting BUY orders in USD (the BUY_LIMIT_USD setting). A new or enlarged BUY above it is blocked with the buy_limit reason. 0 means the limit is off and resting BUY orders are unlimited. Kalshi only.',
            ru: 'Мягкий лимит висящих BUY в USD (настройка BUY_LIMIT_USD). Новая или увеличенная BUY сверх него блокируется с причиной buy_limit. 0 — лимит выключен, висящие BUY не ограничены. Только у Kalshi.',
          },
        }),
        metric('kalshi_resting_buy_to_balance_ratio', {
          label: { en: 'Resting Buy / Balance', ru: 'Висящие покупки / баланс' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          description: {
            en: 'Share of the balance tied up in resting BUY orders: kalshi_resting_buy_usd / kalshi_collateral_balance. Hour and day views show the peak. Near 1 and above, the exchange starts rejecting BUY orders with insufficient_balance. Kalshi only.',
            ru: 'Доля баланса, связанная висящими BUY: kalshi_resting_buy_usd / kalshi_collateral_balance. В часе и дне — пик. Близко к 1 и выше — биржа начнёт отклонять BUY с insufficient_balance. Только у Kalshi.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [
        metric('kalshi_cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Ошибки цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many order actions per minute ended with an exchange refusal with a reason or an unclear outcome. The breakdown is in the *_place_rejected, *_place_not_confirmed, *_cancel_not_confirmed metrics of the Buy and Sell Actions groups. Zero means all attempts went through.',
            ru: 'Сколько действий с ордерами за минуту закончились отказом биржи с причиной или неясным исходом. Разбивка — *_place_rejected, *_place_not_confirmed, *_cancel_not_confirmed групп Buy и Sell Actions. Ноль — все попытки прошли.',
          },
        }),
        metric('kalshi_reconcile_failures_cycle_chunk', {
          label: { en: 'Reconcile Failures: Cycle Chunk', ru: 'Сбои сверки: чанк цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many pass batches failed per minute: the batch's books were not read, and no decisions were made for its markets in this pass.",
            ru: 'Сколько пачек прохода за минуту сорвались: стаканы по пачке не прочитаны, решения по её рынкам в этом проходе не принимались.',
          },
        }),
        metric('kalshi_trading_halted', {
          label: { en: 'Trading Halted', ru: 'Торговля остановлена' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1 if the exchange is not trading (per the exchange status): passes stop until the next status read. 0 normally. Hour and day views show the peak.',
            ru: '1, если биржа не торгует (по статусу биржи): проходы стоят до следующего чтения статуса. 0 в норме. В часе и дне — пик.',
          },
        }),
        metric('kalshi_exchange_paused', {
          label: { en: 'Exchange Paused', ru: 'Биржа на паузе' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1 while the write pause after 5 unclear responses in a row (exchange unavailable) is in effect: orders are not sent, and actions count in *_place_refused / *_cancel_refused. The pause is 30 s, doubling up to 5 min; the first substantive response lifts it. Kalshi only.',
            ru: '1, пока действует пауза записи после 5 неясных ответов подряд (биржа недоступна): ордера не отправляются, действия считаются в *_place_refused / *_cancel_refused. Пауза 30 с, удваивается до 5 мин; первый ответ по существу её снимает. Только у Kalshi.',
          },
        }),
        metric('kalshi_kill_switch_active', {
          label: { en: 'Kill Switch Active', ru: 'Kill switch активен' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1 if the kill switch is on (the KILL_SWITCH_FILE file, or automatically: the account stream has been down too long outside the maintenance window). The bot removes all its orders and does not trade. 0 normally. Hour and day views show the peak.',
            ru: '1, если включён kill switch (файл KILL_SWITCH_FILE или автоматически: поток счёта лежит слишком долго вне окна обслуживания). Бот снимает все свои заявки и не торгует. 0 в норме. В часе и дне — пик.',
          },
        }),
        metric('kalshi_dry_run', {
          label: { en: 'Dry Run', ru: 'Dry run' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: '1 means dry run mode: decisions are logged and counted in kalshi_buy_dry_run / kalshi_sell_dry_run, and orders are not sent. 0 means live mode. Kalshi only.',
            ru: '1 — режим dry run: решения пишутся в лог и считаются в kalshi_buy_dry_run / kalshi_sell_dry_run, ордера не отправляются. 0 — боевой режим. Только у Kalshi.',
          },
        }),
        metric('kalshi_ms_since_last_mutation', {
          label: { en: 'Time Since Last Mutation (ms)', ru: 'Время с последней мутации (мс)' },
          color: MetricColor.Amber600,
          unit: 'durationMs',
          aggregation: 'last',
          description: {
            en: 'How many milliseconds have passed since the last order change confirmed by the exchange (placement, amend, cancel). Published at the end of a pass. Steady growth means the bot has not changed anything on the exchange for a long time.',
            ru: 'Сколько миллисекунд прошло с последнего изменения ордера, подтверждённого биржей (постановка, amend, отмена). Публикуется в конце прохода. Устойчивый рост — бот давно ничего не меняет на бирже.',
          },
        }),
        metric('kalshi_account_balance_age_s', {
          label: { en: 'Account Balance Age (s)', ru: 'Возраст баланса счёта (с)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'How many seconds have passed since the last successful balance read. Normally no higher than the account-state refresh interval; growth means the price ladder and the limit work from an old balance.',
            ru: 'Сколько секунд прошло с последнего успешного чтения баланса. В норме не выше интервала обновления account-state; рост — лестница цены и лимит работают по старому балансу.',
          },
        }),
        metric('kalshi_account_positions_age_s', {
          label: { en: 'Account Positions Age (s)', ru: 'Возраст позиций счёта (с)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'How many seconds have passed since the last successful positions read. Normally no higher than the account-state refresh interval; growth means the inventory is stale.',
            ru: 'Сколько секунд прошло с последнего успешного чтения позиций. В норме не выше интервала обновления account-state; рост — инвентарь устарел.',
          },
        }),
        ...KALSHI_PULSE_METRICS,
      ],
    },
    {
      id: 'performance',
      label: { en: 'Performance', ru: 'Производительность' },
      metrics: [
        metric('kalshi_cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Длительность цикла (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Duration of one full pass over the working set (candidates ∪ markets with own orders ∪ markets with a position). Grows with the set size and the number of actions that hit the write budget.',
            ru: 'Длительность одного полного прохода по рабочему набору (кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией). Растёт с размером набора и числом действий, упирающихся в бюджет записи.',
          },
        }),
        metric('kalshi_cycle_chunk_ms_avg', {
          label: { en: 'Cycle Chunk Duration: Avg (ms)', ru: 'Длительность чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Average processing of one pass batch per minute: reading books plus decisions and execution.',
            ru: 'Средняя обработка одной пачки прохода за минуту: чтение стаканов плюс решения и исполнение.',
          },
        }),
        metric('kalshi_cycle_chunk_ms_max', {
          label: { en: 'Cycle Chunk Duration: Max (ms)', ru: 'Длительность чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'The longest processing of one batch per minute.',
            ru: 'Самая долгая обработка одной пачки за минуту.',
          },
        }),
        metric('kalshi_cycle_chunk_books_ms_avg', {
          label: { en: 'Cycle Chunk Books Duration: Avg (ms)', ru: 'Длительность стаканов чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Part of kalshi_cycle_chunk_ms_avg: the average book read of a batch. Together with kalshi_cycle_chunk_reconcile_ms_avg it shows where the time goes.',
            ru: 'Из kalshi_cycle_chunk_ms_avg — среднее чтение стаканов пачки. Вместе с kalshi_cycle_chunk_reconcile_ms_avg показывает, куда уходит время.',
          },
        }),
        metric('kalshi_cycle_chunk_books_ms_max', {
          label: { en: 'Cycle Chunk Books Duration: Max (ms)', ru: 'Длительность стаканов чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'The longest book read of a batch per minute.',
            ru: 'Самое долгое чтение стаканов пачки за минуту.',
          },
        }),
        metric('kalshi_cycle_chunk_reconcile_ms_avg', {
          label: { en: 'Cycle Chunk Reconcile Duration: Avg (ms)', ru: 'Длительность сверки чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Part of kalshi_cycle_chunk_ms_avg: the average time of decisions and execution for a batch, excluding the book read. Grows while waiting for the write budget.',
            ru: 'Из kalshi_cycle_chunk_ms_avg — среднее время решений и исполнения по пачке без чтения стаканов. Растёт при ожидании бюджета записи.',
          },
        }),
        metric('kalshi_cycle_chunk_reconcile_ms_max', {
          label: { en: 'Cycle Chunk Reconcile Duration: Max (ms)', ru: 'Длительность сверки чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'The longest decision execution for a batch per minute.',
            ru: 'Самое долгое исполнение решений по пачке за минуту.',
          },
        }),
        metric('kalshi_decision_book_age_ms_avg', {
          label: { en: 'Decision Book Age: Avg (ms)', ru: 'Возраст стакана при решении: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Average book age at decision time: from reading the book to the decision for the market. Above BOOK_MAX_AGE at sending time, the action is blocked as stale_book. Kalshi only.',
            ru: 'Средний возраст стакана в момент решения: от чтения стакана до решения по рынку. Больше BOOK_MAX_AGE к отправке — действие блокируется как stale_book. Только у Kalshi.',
          },
        }),
        metric('kalshi_decision_book_age_ms_max', {
          label: { en: 'Decision Book Age: Max (ms)', ru: 'Возраст стакана при решении: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'The oldest book at decision time per minute. Kalshi only.',
            ru: 'Самый старый стакан в момент решения за минуту. Только у Kalshi.',
          },
        }),
        metric('kalshi_account_state_refresh_ms', {
          label: { en: 'Account State Refresh Duration (ms)', ru: 'Длительность обновления состояния счёта (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Duration of one full account-state refresh (balance and positions) from the exchange.',
            ru: 'Длительность одного полного обновления account-state (баланс и позиции) с биржи.',
          },
        }),
      ],
    },
    {
      id: 'event-layer',
      label: { en: 'Event Layer Health', ru: 'Здоровье слоя событий' },
      metrics: [
        metric('kalshi_reconcile_cycles', {
          label: { en: 'Reconcile Cycles', ru: 'Циклы сверки' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many full passes over the working set the bot completed per minute. The pass duration is kalshi_cycle_duration_ms.',
            ru: 'Сколько полных проходов по рабочему набору бот завершил за минуту. Длительность прохода — kalshi_cycle_duration_ms.',
          },
        }),
        metric('kalshi_cycle_chunks_total', {
          label: { en: 'Cycle Chunks', ru: 'Чанки цикла' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many market batches (one book read per batch) the passes completed this minute processed.',
            ru: 'Сколько пачек рынков (одно чтение стаканов на пачку) обработали проходы, завершённые за минуту.',
          },
        }),
        metric('kalshi_cycle_chunk_size_avg', {
          label: { en: 'Cycle Chunk Size: Avg', ru: 'Размер чанка цикла: средн.' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Average batch size per minute, in markets. The last batch of a pass may be smaller than the maximum.',
            ru: 'Средний размер пачки за минуту, в рынках. Меньше максимума бывает у последней пачки прохода.',
          },
        }),
        metric('kalshi_cycle_chunk_size_max', {
          label: { en: 'Cycle Chunk Size: Max', ru: 'Размер чанка цикла: макс.' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          description: {
            en: 'The largest batch per minute, in markets.',
            ru: 'Самая большая пачка за минуту, в рынках.',
          },
        }),
        metric('kalshi_account_state_refresh_total', {
          label: { en: 'Account State Refreshes', ru: 'Обновления состояния счёта' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the account state (balance and positions) was fully refreshed from the exchange. Triggers: a trade, a position event, the account stream connecting, start, the interval ceiling.',
            ru: 'Сколько раз за минуту account-state (баланс и позиции) полностью обновлён с биржи. Поводы: сделка, событие позиции, подключение потока счёта, старт, потолок интервала.',
          },
        }),
        metric('kalshi_account_state_pending_confirmation_total', {
          label: { en: 'Account State Pending Confirmation', ru: 'Состояние счёта: ждёт подтверждения' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute a market was paused because of an unclear order action outcome (a disconnect, a timeout, 5xx, an id already taken): the bot does not touch the market until an account stream event or a targeted check. Currently paused: kalshi_pending_confirmation_tokens.',
            ru: 'Сколько раз за минуту рынок встал на паузу из-за неясного исхода действия с ордером (обрыв, таймаут, 5xx, занятый id): бот не трогает рынок до события потока счёта или точечной проверки. Сейчас на паузе — kalshi_pending_confirmation_tokens.',
          },
        }),
        metric('kalshi_pending_confirmation_tokens', {
          label: { en: 'Markets Pending Confirmation', ru: 'Рынки ждут подтверждения' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many markets are paused because of an unclear order outcome as of the last pass. Normally 0 or a few; growth without a decline means the pauses are not being lifted. Hour and day views show the peak.',
            ru: 'Сколько рынков на паузе из-за неясного исхода ордера за последний проход. В норме 0 или единицы; рост без спада — паузы не снимаются. В часе и дне — пик.',
          },
        }),
        metric('kalshi_pending_confirmation_resolved_by_check', {
          label: { en: 'Pause Resolved By Check', ru: 'Пауза снята проверкой' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many pauses per minute were lifted by a targeted check on the exchange rather than an account stream event. Steadily nonzero means events are getting lost.',
            ru: 'Сколько пауз за минуту сняла точечная проверка на бирже, а не событие потока счёта. Стабильно ненулевое — события теряются.',
          },
        }),
        metric('kalshi_pending_confirmation_check_failed', {
          label: { en: 'Pause Check Failed', ru: 'Сбой проверки паузы' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many targeted checks of a paused market got no exchange response per minute. The pause stays, and the check will repeat.',
            ru: 'Сколько точечных проверок рынка на паузе за минуту не получили ответа биржи. Пауза остаётся, проверка повторится.',
          },
        }),
        metric('kalshi_order_events_total', {
          label: { en: 'Order Events', ru: 'События ордеров' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many events about own orders arrived from the account stream (WebSocket) per minute, including broken ones. This stream maintains the open order cache (kalshi_orders_total).',
            ru: 'Сколько событий по своим ордерам пришло из потока счёта (WebSocket) за минуту, включая битые. Этим потоком ведётся кэш открытых ордеров (kalshi_orders_total).',
          },
        }),
        metric('kalshi_order_events_applied', {
          label: { en: 'Order Events: Applied', ru: 'События ордеров: применены' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of kalshi_order_events_total: how many events changed the order cache.',
            ru: 'Из kalshi_order_events_total — сколько событий изменили кэш ордеров.',
          },
        }),
        metric('kalshi_order_events_removed', {
          label: { en: 'Order Events: Removed', ru: 'События ордеров: удалены' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of kalshi_order_events_applied: how many removed an order from the cache: filled, canceled, or zero remaining.',
            ru: 'Из kalshi_order_events_applied — сколько убрали ордер из кэша: исполнен, отменён или остаток ноль.',
          },
        }),
        metric('kalshi_order_events_parse_failed', {
          label: { en: 'Order Events: Parse Failed', ru: 'События ордеров: ошибка разбора' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of kalshi_order_events_total: how many events were not parsed. Normally zero; otherwise the exchange event format has changed.',
            ru: 'Из kalshi_order_events_total — сколько событий не разобрано. Норма — ноль; иначе изменился формат событий биржи.',
          },
        }),
        metric('kalshi_ws_user_connected_total', {
          label: { en: 'User WS Connected', ru: 'User WS подключён' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the account stream connected: the first connection and reconnects. Each connection starts an order audit and an account-state refresh.',
            ru: 'Сколько раз за минуту поток счёта подключился — первый коннект и переподключения. Каждое подключение запускает аудит ордеров и обновление account-state.',
          },
        }),
        metric('kalshi_ws_user_dropped_total', {
          label: { en: 'User WS Dropped', ru: 'User WS отвалился' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the account stream dropped. While it is down, BUY orders that increase risk are blocked (stream_down).',
            ru: 'Сколько раз за минуту поток счёта оборвался. Пока он лежит, BUY, увеличивающие риск, блокируются (stream_down).',
          },
        }),
        metric('kalshi_account_stream_down', {
          label: { en: 'Account Stream Down', ru: 'Поток счёта недоступен' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1 if the account stream is not connected at the end of the pass. A long outage outside the maintenance window turns on the kill switch. Hour and day views show the peak. Kalshi only.',
            ru: '1, если поток счёта не подключён на конец прохода. Долгий простой вне окна обслуживания включает kill switch. В часе и дне — пик. Только у Kalshi.',
          },
        }),
        metric('kalshi_self_trade_cancels', {
          label: { en: 'Self-Trade Cancels', ru: 'Отмены из-за самосделки' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many own orders per minute were canceled by the exchange's self-trade protection: another order of the same account (the bot's or a manual one) crossed it. Normally zero. Kalshi only.",
            ru: 'Сколько своих ордеров за минуту отменила защита биржи от сделки с самим собой: другой ордер этого же аккаунта (бота или ручной) пересёк его. Норма — ноль. Только у Kalshi.',
          },
        }),
        metric('kalshi_fills', {
          label: { en: 'Fills', ru: 'Исполнения' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many fills of own orders arrived from the account stream per minute. Kalshi only.',
            ru: 'Сколько исполнений своих ордеров пришло из потока счёта за минуту. Только у Kalshi.',
          },
        }),
        metric('kalshi_fills_taker', {
          label: { en: 'Fills: Taker', ru: 'Исполнения: тейкер' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of kalshi_fills: fills where the bot was the taker. Expected to be zero, except for dust liquidation. Kalshi only.',
            ru: 'Из kalshi_fills — исполнения, где бот был тейкером. Ожидается ноль, кроме ликвидации пыли. Только у Kalshi.',
          },
        }),
        metric('kalshi_fill_contracts', {
          label: { en: 'Fill Contracts', ru: 'Контракты в исполнениях' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          description: {
            en: 'How many contracts were filled per minute across all kalshi_fills. Kalshi only.',
            ru: 'Сколько контрактов исполнено за минуту по всем kalshi_fills. Только у Kalshi.',
          },
        }),
      ],
    },
    {
      id: 'candidate-feed',
      label: { en: 'Candidate Feed', ru: 'Лента кандидатов' },
      metrics: [
        metric('kalshi_candidate_feed_refresh_ms', {
          label: { en: 'Candidate Feed Refresh (ms)', ru: 'Обновление ленты кандидатов (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Duration of the last candidate request to kalshi-scanner: the HTTP request and parsing the response.',
            ru: 'Длительность последнего запроса кандидатов у kalshi-scanner: HTTP-запрос и разбор ответа.',
          },
        }),
        metric('kalshi_candidate_feed_generation', {
          label: { en: 'Candidate Feed Generation', ru: 'Поколение ленты кандидатов' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'The kalshi-scanner catalog sweep number the current candidate list was built from.',
            ru: 'Номер обхода каталога kalshi-scanner, по которому собран текущий список кандидатов.',
          },
        }),
        metric('kalshi_candidate_feed_age_ms', {
          label: { en: 'Candidate Feed Age (ms)', ru: 'Возраст ленты кандидатов (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'max',
          description: {
            en: 'Age of the current candidate list: how long since the end of the scanner sweep it was built from. Above CANDIDATES_MAX_AGE, a warning goes to the log. Hour and day views show the peak.',
            ru: 'Возраст текущего списка кандидатов: сколько прошло с конца обхода сканера, из которого он собран. Выше CANDIDATES_MAX_AGE — предупреждение в логе. В часе и дне — пик.',
          },
        }),
        metric('kalshi_candidate_feed_tokens', {
          label: { en: 'Candidate Feed Instruments', ru: 'Инструменты ленты кандидатов' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many "market + YES/NO side" pairs are in the received candidate list. Matches kalshi_candidates_stage1_total.',
            ru: 'Сколько пар «рынок + сторона YES/NO» в полученном списке кандидатов. Совпадает с kalshi_candidates_stage1_total.',
          },
        }),
        metric('kalshi_candidate_feed_markets', {
          label: { en: 'Candidate Feed Markets', ru: 'Рынки ленты кандидатов' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets with reference data (price grid, status) came in the scanner response. Kalshi only.',
            ru: 'Сколько рынков со справочными данными (сетка цен, статус) пришло в ответе сканера. Только у Kalshi.',
          },
        }),
        metric('kalshi_candidate_feed_unchanged', {
          label: { en: 'Candidate Feed Unchanged', ru: 'Лента кандидатов без изменений' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many candidate requests per minute returned the same sweep as the previous one. In v4 it is a flag, here it is a counter. A long run without new generations means the scanner is not publishing sweeps.',
            ru: 'Сколько запросов кандидатов за минуту вернули тот же обход, что и прошлый. У v4 это флаг, здесь счётчик. Долгий ряд без новых поколений — сканер не публикует обходы.',
          },
        }),
        metric('kalshi_candidate_feed_errors', {
          label: { en: 'Candidate Feed Errors', ru: 'Ошибки ленты кандидатов' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many candidate requests to kalshi-scanner per minute ended with an error. The bot trades on the last list, which grows stale; see kalshi_candidate_feed_age_ms.',
            ru: 'Сколько запросов кандидатов у kalshi-scanner за минуту закончились ошибкой. Бот торгует по последнему списку, он стареет — см. kalshi_candidate_feed_age_ms.',
          },
        }),
      ],
    },
    {
      id: 'candidates',
      label: { en: 'Candidates and Worklist', ru: 'Кандидаты и рабочий список' },
      metrics: [
        metric('kalshi_candidates_stage1_total', {
          label: { en: 'Candidates: Stage 1 Total', ru: 'Кандидаты: всего на этапе 1' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many "market + side" pairs passed the scanner\'s rough stage 1 filter (shard, price, bid range, spread, volume, dates, market age). Drop reasons are in the Drop Reasons group.',
            ru: 'Сколько пар «рынок + сторона» прошли грубый фильтр уровня 1 у сканера (шард, цена, диапазон бида, спред, объём, сроки, возраст рынка). Причины отсева — группа Drop Reasons.',
          },
        }),
        metric('kalshi_candidates_stage2_total', {
          label: { en: 'Candidates: Stage 2 Total', ru: 'Кандидаты: всего на этапе 2' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many candidates in the last pass passed the live effective spread check against the book.',
            ru: 'Сколько кандидатов за последний проход прошли живую проверку эффективного спреда по стакану.',
          },
        }),
        metric('kalshi_candidates_stage2_effective_spread_avg_pts', {
          label: { en: 'Effective Spread: Avg (pts)', ru: 'Эффективный спред: средн. (п.)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Average effective spread in points across candidates in the last pass; candidates without a measurable spread are not included. Diagnostics, does not affect decisions.',
            ru: 'Средний эффективный спред в пунктах по кандидатам за последний проход; кандидаты без измеримого спреда не входят. Диагностика, на решения не влияет.',
          },
        }),
        metric('kalshi_candidates_stage2_effective_spread_min_pts', {
          label: { en: 'Effective Spread: Min (pts)', ru: 'Эффективный спред: мин. (п.)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Minimum effective spread in points across candidates in the last pass.',
            ru: 'Минимальный эффективный спред в пунктах по кандидатам за последний проход.',
          },
        }),
        metric('kalshi_worklist_total', {
          label: { en: 'Worklist', ru: 'Рабочий список' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets are in the working set of the last pass: candidates ∪ markets with own orders ∪ markets with a position. Kalshi only.',
            ru: 'Сколько рынков в рабочем наборе последнего прохода: кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией. Только у Kalshi.',
          },
        }),
        metric('kalshi_legacy_positions', {
          label: { en: 'Legacy Positions', ru: 'Унаследованные позиции' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many positions in the pass are on instruments outside the candidates: no new buys, but selling is handled. Normal.',
            ru: 'Сколько позиций за проход стоят на инструментах вне кандидатов: новых покупок нет, продажа сопровождается. Норма.',
          },
        }),
        metric('kalshi_books_missing', {
          label: { en: 'Missing Books', ru: 'Нет стаканов' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets in the last pass were left without a book; the decision for them was skipped. A sharp rise deserves attention.',
            ru: 'Сколько рынков за последний проход остались без стакана — решение по ним пропущено. Внимания стоит резкий рост.',
          },
        }),
        metric('kalshi_markets_no_info', {
          label: { en: 'Markets Without Info', ru: 'Рынки без информации' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many markets in the pass were skipped for lack of reference data (no price grid): the price cannot be assessed, and the request will repeat. Hour and day views show the peak. Kalshi only.',
            ru: 'Сколько рынков за проход пропущены без справочных данных (нет сетки цен) — оценить цену нельзя, запрос повторится. В часе и дне — пик. Только у Kalshi.',
          },
        }),
        metric('kalshi_markets_closed', {
          label: { en: 'Markets Closed', ru: 'Закрытые рынки' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets of the working set were closed in the last pass: the bot does not touch them, the exchange itself removes orders and settles positions. Kalshi only.',
            ru: 'Сколько рынков рабочего набора закрыты за последний проход: бот их не трогает, биржа сама снимает заявки и рассчитывает позиции. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_coverage_covered_shares', {
          label: { en: 'Sell Coverage: Covered (contracts)', ru: 'Покрытие продажами: покрыто (контр.)' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          description: {
            en: 'How many contracts in positions in the pass are protected by a live SELL order.',
            ru: 'Сколько контрактов в позициях за проход защищены живой SELL-заявкой.',
          },
        }),
        metric('kalshi_sell_coverage_uncovered_shares', {
          label: { en: 'Sell Coverage: Uncovered (contracts)', ru: 'Покрытие продажами: не покрыто (контр.)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'How many contracts in positions in the pass have no SELL order. Usually briefly after a buy; a steadily nonzero value is worth checking.',
            ru: 'Сколько контрактов в позициях за проход без SELL-заявки. Обычно кратко после покупки; устойчиво ненулевое стоит проверить.',
          },
        }),
      ],
    },
    {
      id: 'drop-reasons',
      label: { en: 'Drop Reasons', ru: 'Причины отсева' },
      metrics: [
        metric('kalshi_candidates_stage1_dropped_shard', {
          label: { en: 'Dropped: Shard', ru: 'Отсеяно: шард' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: the market is on an exchange shard outside TRADED_SHARDS. Kalshi only.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: рынок на шарде биржи вне TRADED_SHARDS. Только у Kalshi.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_no_price', {
          label: { en: 'Dropped: No Price', ru: 'Отсеяно: нет цены' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: no valid bid or ask, or the bid is above the ask.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: нет валидного бида или аска, либо бид выше аска.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_bid_range', {
          label: { en: 'Dropped: Bid Range', ru: 'Отсеяно: диапазон бида' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: the bid is outside the allowed entry range.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: бид вне разрешённого диапазона входа.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_spread', {
          label: { en: 'Dropped: Spread', ru: 'Отсеяно: спред' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: the naive top bid/top ask spread is below the threshold.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: наивный спред топ-бид/топ-аск ниже порога.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_volume', {
          label: { en: 'Dropped: Volume', ru: 'Отсеяно: объём' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: the trading volume is below the minimum.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: объём торгов ниже минимума.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_missing_dates', {
          label: { en: 'Dropped: Missing Dates', ru: 'Отсеяно: нет дат' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: the market has no open or close date.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: у рынка нет даты открытия или закрытия.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_days_to_end', {
          label: { en: 'Dropped: Days to End', ru: 'Отсеяно: дней до конца' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: fewer than the minimum days remain until close.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: до закрытия меньше минимума дней.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_market_age', {
          label: { en: 'Dropped: Market Age', ru: 'Отсеяно: возраст рынка' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped at stage 1: the market opened too recently.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: рынок открыт слишком недавно.',
          },
        }),
      ],
    },
    {
      id: 'orders',
      label: { en: 'Orders and Trades', ru: 'Ордера и сделки' },
      metrics: [
        metric('kalshi_orders_total', {
          label: { en: 'Open Orders', ru: 'Открытые ордера' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many orders the bot considers resting on the exchange per its ledger (account stream, exchange responses, targeted checks; the audit only reconciles). With the kill switch on, how many remained after the mass cancel.',
            ru: 'Сколько ордеров бот считает висящими на бирже по леджеру (поток счёта, ответы биржи, точечные проверки; аудит только сверяет). При kill switch — сколько осталось после массовой отмены.',
          },
        }),
        metric('kalshi_orders_buy', {
          label: { en: 'Buy Orders', ru: 'Ордера на покупку' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Part of kalshi_orders_total: resting BUY orders.',
            ru: 'Из kalshi_orders_total — висящие BUY.',
          },
        }),
        metric('kalshi_orders_sell', {
          label: { en: 'Sell Orders', ru: 'Ордера на продажу' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Part of kalshi_orders_total: resting SELL orders. Hour and day views show the peak.',
            ru: 'Из kalshi_orders_total — висящие SELL. В часе и дне — пик.',
          },
        }),
        metric('kalshi_orders_buy_shares', {
          label: { en: 'Buy Orders: Contracts', ru: 'Ордера на покупку: контракты' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Remaining size in contracts across all resting BUY orders.',
            ru: 'Остаток в контрактах по всем висящим BUY.',
          },
        }),
        metric('kalshi_orders_sell_shares', {
          label: { en: 'Sell Orders: Contracts', ru: 'Ордера на продажу: контракты' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Remaining size in contracts across all resting SELL orders.',
            ru: 'Остаток в контрактах по всем висящим SELL.',
          },
        }),
        metric('kalshi_trade_post', {
          label: { en: 'Post Actions', ru: 'Действия выставления' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many placements and amends the exchange confirmed per minute. Per side: kalshi_buy_place_confirmed, kalshi_sell_place_confirmed.',
            ru: 'Сколько постановок и amend биржа подтвердила за минуту. По сторонам — kalshi_buy_place_confirmed, kalshi_sell_place_confirmed.',
          },
        }),
        metric('kalshi_trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Действия отмены' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many separate cancels (a stop decision) the exchange confirmed per minute, excluding duplicate cancels. Per side: kalshi_buy_cancel_confirmed, kalshi_sell_cancel_confirmed.',
            ru: 'Сколько отдельных отмен (решение stop) биржа подтвердила за минуту, без отмен дублей. По сторонам — kalshi_buy_cancel_confirmed, kalshi_sell_cancel_confirmed.',
          },
        }),
        metric('kalshi_duplicate_orders_canceled', {
          label: { en: 'Duplicate Orders Canceled', ru: 'Дубликаты ордеров отменены' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many extra orders (more than one per instrument) the bot canceled per minute. Zero means there were no duplicates; duplicates are a sign of a race or a failure.',
            ru: 'Сколько лишних ордеров (больше одного на инструмент) бот отменил за минуту. Ноль — дублей не было; дубли — признак гонки или сбоя.',
          },
        }),
        metric('kalshi_duplicate_orders_already_gone', {
          label: { en: 'Duplicate Orders Already Gone', ru: 'Дубликаты уже исчезли' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many "duplicates" the exchange reported as already gone: a stale ledger entry, which is removed.',
            ru: 'Сколько «дублей» биржа назвала уже несуществующими — устаревшая запись в леджере, убирается.',
          },
        }),
        metric('kalshi_duplicate_orders_not_confirmed', {
          label: { en: 'Duplicate Orders Cancel Not Confirmed', ru: 'Отмена дубликатов не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many duplicate cancels per minute ended without a clear exchange response. The market is paused until confirmation.',
            ru: 'Сколько отмен дублей за минуту закончились без ясного ответа биржи. Рынок встаёт на паузу до подтверждения.',
          },
        }),
        metric('kalshi_duplicate_orders_cancel_refused', {
          label: { en: 'Duplicate Orders Cancel Refused', ru: 'Отмена дубликатов отклонена' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many duplicate cancels failed with a definite "no": an exchange refusal, 429, the write pause, or the process stopping before sending. The duplicate will be removed later.',
            ru: 'Сколько отмен дублей не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка процесса до отправки. Дубль снимется позже.',
          },
        }),
        metric('kalshi_orders_audit_runs', {
          label: { en: 'Orders Audit Runs', ru: 'Запуски аудита ордеров' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many REST reconciliations of open orders against the ledger ran per minute (by interval and after the account stream connects).',
            ru: 'Сколько REST-сверок открытых ордеров с леджером прошло за минуту (по интервалу и после подключения потока счёта).',
          },
        }),
        metric('kalshi_orders_audit_missing_in_cache', {
          label: { en: 'Orders Audit: Missing In Cache', ru: 'Аудит ордеров: нет в кэше' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many orders per minute the audit found on the exchange but not in the ledger (added). Normally zero. In v4 it is a gauge of the audit result, here it is a counter.',
            ru: 'Сколько ордеров за минуту аудит нашёл на бирже, но не в леджере (добавлены). Норма — ноль. У v4 — гейдж итога аудита, здесь счётчик.',
          },
        }),
        metric('kalshi_orders_audit_extra_in_cache', {
          label: { en: 'Orders Audit: Extra In Cache', ru: 'Аудит ордеров: лишние в кэше' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many orders per minute the audit found in the ledger but not on the exchange (removed). Steadily nonzero means account stream events are getting lost. In v4 it is a gauge, here it is a counter.',
            ru: 'Сколько ордеров за минуту аудит нашёл в леджере, но не на бирже (убраны). Устойчиво ненулевое — теряются события потока счёта. У v4 — гейдж, здесь счётчик.',
          },
        }),
      ],
    },
    {
      id: 'buy',
      label: { en: 'Buy Actions', ru: 'Действия покупки' },
      metrics: [
        metric('kalshi_buy_place', {
          label: { en: 'Buy Place', ru: 'Покупка: выставить' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot decided to place a new BUY on an instrument with no BUY. A decision counter; placed ones are kalshi_buy_place_confirmed.',
            ru: 'Сколько раз за минуту бот решил поставить новую BUY на инструменте без BUY. Счётчик решений; выставленные — kalshi_buy_place_confirmed.',
          },
        }),
        metric('kalshi_buy_keep', {
          label: { en: 'Buy Keep', ru: 'Покупка: оставить' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot left a resting BUY unchanged. Counted on every check; the scale is the set size.',
            ru: 'Сколько раз за минуту бот оставил висящую BUY без изменений. Считается при каждой проверке, масштаб — размер набора.',
          },
        }),
        metric('kalshi_buy_replace', {
          label: { en: 'Buy Replace', ru: 'Покупка: заменить' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot decided to re-place a BUY (amend) at a new price or size. Reasons are in the Buy: Reasons group.',
            ru: 'Сколько раз за минуту бот решил переставить BUY (amend) по новой цене или размеру. Причины — группа Buy: Reasons.',
          },
        }),
        metric('kalshi_buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Покупка заблокирована' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot wanted to place or keep a BUY but could not. Reasons are in the Buy: Reasons group.',
            ru: 'Сколько раз за минуту бот хотел поставить или поддержать BUY, но не смог. Причины — группа Buy: Reasons.',
          },
        }),
        metric('kalshi_buy_stop', {
          label: { en: 'Buy Stop', ru: 'Покупка: стоп' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot decided not to buy on an instrument and to remove its BUY, if any. Counts decisions on every check. Reasons are in the Buy: Reasons group.',
            ru: 'Сколько раз за минуту бот решил не покупать на инструменте и снять BUY, если она есть. Считает решения при каждой проверке. Причины — группа Buy: Reasons.',
          },
        }),
        metric('kalshi_buy_place_confirmed', {
          label: { en: 'Buy Place Confirmed', ru: 'Покупка: выставление подтверждено' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY placements and amends the exchange confirmed per minute.',
            ru: 'Сколько постановок и amend BUY биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_buy_place_rejected', {
          label: { en: 'Buy Place Rejected', ru: 'Покупка: выставление отклонено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY placements or amends the exchange rejected with a reason. A regular reason starts a backoff (kalshi_buy_backoff_active); invalid_price and market_not_found mean the blacklist; a trading pause stops the shard; insufficient_balance gives no backoff (kalshi_buy_exchange_rejected_insufficient_balance).',
            ru: 'Сколько постановок или amend BUY биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_buy_backoff_active); invalid_price и market_not_found — чёрный список; пауза торгов останавливает шард; insufficient_balance — без backoff (kalshi_buy_exchange_rejected_insufficient_balance).',
          },
        }),
        metric('kalshi_buy_place_not_confirmed', {
          label: { en: 'Buy Place Not Confirmed', ru: 'Покупка: выставление не подтверждено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY placements or amends per minute were left without a clear response (a disconnect, a timeout, 5xx, an id already taken); the order may have been placed. The market is paused until confirmation.',
            ru: 'Сколько постановок или amend BUY за минуту остались без ясного ответа (обрыв, таймаут, 5xx, занятый id) — ордер мог встать. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_buy_place_refused', {
          label: { en: 'Buy Place Refused', ru: 'Покупка: выставление отклонено биржей' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY placements or amends did not go through with a definite "no": 429 or the write pause (kalshi_exchange_paused). Nothing was placed; retried in the next pass.',
            ru: 'Сколько постановок или amend BUY не ушли с точным «нет»: 429 или пауза записи (kalshi_exchange_paused). Ничего не выставлено, повтор в следующем проходе.',
          },
        }),
        metric('kalshi_buy_place_blocked_invalid_request', {
          label: { en: 'Buy Place Blocked: Not Sent', ru: 'Покупка: выставление заблокировано — не отправлено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY placements or amends were not sent at all: the process stopping or a timeout before sending.',
            ru: 'Сколько постановок или amend BUY не отправлены вовсе: остановка процесса или таймаут до отправки.',
          },
        }),
        metric('kalshi_buy_cancel_confirmed', {
          label: { en: 'Buy Cancel Confirmed', ru: 'Покупка: отмена подтверждена' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many separate BUY cancels (a stop decision) the exchange confirmed per minute.',
            ru: 'Сколько отдельных отмен BUY (решение stop) биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_buy_cancel_already_gone', {
          label: { en: 'Buy Cancel Already Gone', ru: 'Покупка: ордер уже исчез' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY cancels or amends found the order already gone (filled or removed). The entry is removed from the ledger.',
            ru: 'Сколько отмен или amend BUY нашли ордер уже исчезнувшим (исполнен или снят). Запись убирается из леджера.',
          },
        }),
        metric('kalshi_buy_cancel_not_confirmed', {
          label: { en: 'Buy Cancel Not Confirmed', ru: 'Покупка: отмена не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY cancels per minute were left without a clear response; the order may have stayed. The market is paused until confirmation.',
            ru: 'Сколько отмен BUY за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_buy_cancel_refused', {
          label: { en: 'Buy Cancel Refused', ru: 'Покупка: отмена отклонена' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY cancels failed with a definite "no": an exchange refusal, 429, the write pause, or a stop before sending. The order stayed.',
            ru: 'Сколько отмен BUY не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки. Ордер остался.',
          },
        }),
        metric('kalshi_buy_dry_run', {
          label: { en: 'Buy Dry Run', ru: 'Покупка: dry run' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY actions per minute were written to the log in dry run instead of being sent. Kalshi only.',
            ru: 'Сколько действий с BUY за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_backoff_active', {
          label: { en: 'Buy Backoff Active', ru: 'Бэкофф покупки активен' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many instruments are on a BUY pause after exchange rejections. The pause grows along the Fibonacci sequence in minutes up to a day; a success resets it. Hour and day views show the peak.',
            ru: 'Сколько инструментов на паузе BUY после отказов биржи. Пауза растёт по Фибоначчи в минутах до суток, успех сбрасывает. В часе и дне — пик.',
          },
        }),
        metric('kalshi_blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Записи в блэклисте' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many instruments are blacklisted until restart: the exchange answered invalid_price (the instrument) or market_not_found (the whole market).',
            ru: 'Сколько инструментов в чёрном списке до перезапуска: биржа ответила invalid_price (инструмент) или market_not_found (весь рынок).',
          },
        }),
        metric('kalshi_capital_preservation_active', {
          label: { en: 'Capital Preservation Active', ru: 'Сохранение капитала активно' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1 if the balance of at least one shard is at the zero rung of the price ladder: buys there are blocked. 0 normally. Hour and day views show the peak.',
            ru: '1, если баланс хотя бы одного шарда на нулевой ступени лестницы цены — покупки там заблокированы. 0 в норме. В часе и дне — пик.',
          },
        }),
      ],
    },
    {
      id: 'buy-reasons',
      label: { en: 'Buy: Reasons', ru: 'Покупка: причины' },
      metrics: [
        metric('kalshi_buy_blocked_no_book', {
          label: { en: 'Buy Blocked: No Book', ru: 'Покупка заблокирована: нет стакана' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY blocked: no book for the market.',
            ru: 'BUY заблокирована: нет стакана по рынку.',
          },
        }),
        metric('kalshi_buy_blocked_below_min', {
          label: { en: 'Buy Blocked: Below Min', ru: 'Покупка заблокирована: ниже минимума' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY blocked: the needed size is below the minimum order size.',
            ru: 'BUY заблокирована: нужный объём меньше минимального размера заявки.',
          },
        }),
        metric('kalshi_buy_blocked_backoff', {
          label: { en: 'Buy Blocked: Backoff', ru: 'Покупка заблокирована: бэкофф' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY blocked: the instrument is paused after an exchange rejection (kalshi_buy_backoff_active).',
            ru: 'BUY заблокирована: инструмент на паузе после отказа биржи (kalshi_buy_backoff_active).',
          },
        }),
        metric('kalshi_buy_blocked_trading_halted', {
          label: { en: 'Buy Blocked: Trading Halted', ru: 'Покупка заблокирована: торговля остановлена' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY blocked: trading on the shard is halted (a trading_is_paused / exchange_is_paused response).',
            ru: 'BUY заблокирована: торги на шарде остановлены (ответ trading_is_paused / exchange_is_paused).',
          },
        }),
        metric('kalshi_buy_blocked_stale_book', {
          label: { en: 'Buy Blocked: Stale Book', ru: 'Покупка заблокирована: устаревший стакан' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY action blocked: the book is older than BOOK_MAX_AGE at sending time (it waited for the write budget). Kalshi only.',
            ru: 'Действие с BUY заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки (ждал бюджет записи). Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_stream_down', {
          label: { en: 'Buy Blocked: Stream Down', ru: 'Покупка заблокирована: поток недоступен' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'A risk-increasing BUY blocked: the account stream is not connected, so a fill could go unnoticed. Kalshi only.',
            ru: 'BUY, увеличивающая риск, заблокирована: поток счёта не подключён, исполнение может пройти незамеченным. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_price_off_grid', {
          label: { en: 'Buy Blocked: Price Off Grid', ru: 'Покупка заблокирована: цена вне сетки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "BUY blocked: the price is not on the market's price grid. A calculation bug, normally zero; the unexpected_price_off_grid event. Kalshi only.",
            ru: 'BUY заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль; событие unexpected_price_off_grid. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_self_cross', {
          label: { en: 'Buy Blocked: Self Cross', ru: 'Покупка заблокирована: самопересечение' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "BUY blocked: it would cross the bot's own order in this market (YES and NO are two sides of one book). Kalshi only.",
            ru: 'BUY заблокирована: пересекла бы собственный ордер на этом рынке (YES и NO — две стороны одной книги). Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_buy_limit', {
          label: { en: 'Buy Blocked: Buy Limit', ru: 'Покупка заблокирована: лимит покупок' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "BUY blocked: the shard's resting BUY orders would exceed the soft limit kalshi_buy_limit_usd. Kalshi only.",
            ru: 'BUY заблокирована: висящие BUY шарда превысили бы мягкий лимит kalshi_buy_limit_usd. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_exchange_rejected_insufficient_balance', {
          label: { en: 'Buy Rejected: Insufficient Balance', ru: 'Покупка отклонена: мало средств' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many BUY orders the exchange rejected with insufficient_balance: the hard balance limit is below the soft limit. No backoff is set; the limit should be lowered.',
            ru: 'Сколько BUY биржа отклонила с insufficient_balance — жёсткий предел баланса ниже мягкого лимита. Backoff не ставится: лимит нужно снизить.',
          },
        }),
        metric('kalshi_buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Покупка: замена — переоценка' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Decision to re-place a BUY because of the price, with the same size.',
            ru: 'Решение переставить BUY из-за цены при том же размере.',
          },
        }),
        metric('kalshi_buy_replace_size_change', {
          label: { en: 'Buy Replace: Size Change', ru: 'Покупка: замена — смена размера' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Decision to re-place a BUY because of the needed size (a partial fill, a changed target size).',
            ru: 'Решение переставить BUY из-за нужного объёма (частичное исполнение, изменился целевой размер).',
          },
        }),
        metric('kalshi_buy_stop_no_deficit', {
          label: { en: 'Buy Stop: No Deficit', ru: 'Покупка: стоп — нет дефицита' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'No buying needed: the target position size is built.',
            ru: 'Покупка не нужна: целевой размер позиции набран.',
          },
        }),
        metric('kalshi_buy_stop_market_dropped_out', {
          label: { en: 'Buy Stop: Market Dropped Out', ru: 'Покупка: стоп — рынок выпал' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY removed: the instrument with a resting BUY dropped out of the candidates. The position is left alone.',
            ru: 'BUY снимается: инструмент с висящей BUY выпал из кандидатов. Позиция не трогается.',
          },
        }),
        metric('kalshi_buy_stop_no_candidate', {
          label: { en: 'Buy Stop: No Candidate', ru: 'Покупка: стоп — нет кандидата' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Buying not considered: the instrument is not a candidate and has no BUY (handled because of a position or an order).',
            ru: 'Покупка не рассматривается: инструмент не кандидат и BUY нет (ведётся из-за позиции или ордера).',
          },
        }),
        metric('kalshi_buy_stop_entry_blacklisted', {
          label: { en: 'Buy Stop: Entry Blacklisted', ru: 'Покупка: стоп — вход в блэклисте' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Buying forbidden: the instrument is blacklisted (kalshi_blacklisted_entries).',
            ru: 'Покупка запрещена: инструмент в чёрном списке (kalshi_blacklisted_entries).',
          },
        }),
        metric('kalshi_buy_stop_queue_too_deep', {
          label: { en: 'Buy Stop: Queue Too Deep', ru: 'Покупка: стоп — очередь слишком глубокая' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "Buying removed: the queue of other participants' bids ahead of the price is deeper than the USD limit.",
            ru: 'Покупка снята: очередь чужих бидов перед ценой глубже лимита в USD.',
          },
        }),
        metric('kalshi_buy_stop_effective_spread_too_tight', {
          label: { en: 'Buy Stop: Effective Spread Too Tight', ru: 'Покупка: стоп — эффективный спред слишком узкий' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Buying removed: the effective spread on the live book is below the threshold. Does not affect selling.',
            ru: 'Покупка снята: эффективный спред по живому стакану ниже порога. Продажу не касается.',
          },
        }),
        metric('kalshi_buy_stop_capital_preservation', {
          label: { en: 'Buy Stop: Capital Preservation', ru: 'Покупка: стоп — сохранение капитала' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "Buying removed: the shard's balance is at the zero rung of the price ladder (kalshi_capital_preservation_active).",
            ru: 'Покупка снята: баланс шарда на нулевой ступени лестницы цены (kalshi_capital_preservation_active).',
          },
        }),
      ],
    },
    {
      id: 'sell',
      label: { en: 'Sell Actions', ru: 'Действия продажи' },
      metrics: [
        metric('kalshi_sell_place', {
          label: { en: 'Sell Place', ru: 'Продажа: выставить' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot decided to place a SELL for a position without a SELL (including dust liquidation). A decision counter; placed ones are kalshi_sell_place_confirmed.',
            ru: 'Сколько раз за минуту бот решил поставить SELL по позиции без SELL (включая ликвидацию пыли). Счётчик решений; выставленные — kalshi_sell_place_confirmed.',
          },
        }),
        metric('kalshi_sell_dust_liquidation_attempted_shares', {
          label: {
            en: 'Sell Dust Liquidation Attempted (contracts)',
            ru: 'Продажа: попытка ликвидации пыли (контр.)',
          },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'How many contracts per minute the bot decided to sell as dust: a remainder below the minimum order, sold right away (IOC). The decision is included in kalshi_sell_place.',
            ru: 'Сколько контрактов за минуту бот решил продать как пыль — остаток меньше минимальной заявки, продаётся сразу (IOC). Решение входит в kalshi_sell_place.',
          },
        }),
        metric('kalshi_sell_keep', {
          label: { en: 'Sell Keep', ru: 'Продажа: оставить' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot left a resting SELL unchanged (including behind a deep queue).',
            ru: 'Сколько раз за минуту бот оставил висящую SELL без изменений (в том числе за глубокой очередью).',
          },
        }),
        metric('kalshi_sell_replace', {
          label: { en: 'Sell Replace', ru: 'Продажа: заменить' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot decided to re-place a SELL (amend). Reasons are in the Sell: Reasons group.',
            ru: 'Сколько раз за минуту бот решил переставить SELL (amend). Причины — группа Sell: Reasons.',
          },
        }),
        metric('kalshi_sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Продажа заблокирована' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot wanted to place or keep a SELL but could not. Reasons are in the Sell: Reasons group.',
            ru: 'Сколько раз за минуту бот хотел поставить или поддержать SELL, но не смог. Причины — группа Sell: Reasons.',
          },
        }),
        metric('kalshi_sell_stop', {
          label: { en: 'Sell Stop', ru: 'Продажа: стоп' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute the bot decided not to sell: there is no position or the instrument is blacklisted; a resting SELL is removed. Counted on every check.',
            ru: 'Сколько раз за минуту бот решил не продавать: позиции нет или инструмент в чёрном списке; висящая SELL снимается. Считается при каждой проверке.',
          },
        }),
        metric('kalshi_sell_place_confirmed', {
          label: { en: 'Sell Place Confirmed', ru: 'Продажа: выставление подтверждено' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL placements and amends the exchange confirmed per minute.',
            ru: 'Сколько постановок и amend SELL биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_sell_place_rejected', {
          label: { en: 'Sell Place Rejected', ru: 'Продажа: выставление отклонено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL placements or amends the exchange rejected with a reason. A regular reason starts a backoff (kalshi_sell_backoff_active); invalid_price and market_not_found mean the blacklist.',
            ru: 'Сколько постановок или amend SELL биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_sell_backoff_active); invalid_price и market_not_found — чёрный список.',
          },
        }),
        metric('kalshi_sell_place_not_confirmed', {
          label: { en: 'Sell Place Not Confirmed', ru: 'Продажа: выставление не подтверждено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL placements or amends per minute were left without a clear response; the order may have been placed. The market is paused until confirmation.',
            ru: 'Сколько постановок или amend SELL за минуту остались без ясного ответа — ордер мог встать. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_sell_place_refused', {
          label: { en: 'Sell Place Refused', ru: 'Продажа: выставление отклонено биржей' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL placements or amends did not go through with a definite "no": 429 or the write pause. Retried in the next pass.',
            ru: 'Сколько постановок или amend SELL не ушли с точным «нет»: 429 или пауза записи. Повтор в следующем проходе.',
          },
        }),
        metric('kalshi_sell_place_blocked_invalid_request', {
          label: { en: 'Sell Place Blocked: Not Sent', ru: 'Продажа: выставление заблокировано — не отправлено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL placements or amends were not sent at all: the process stopping or a timeout before sending.',
            ru: 'Сколько постановок или amend SELL не отправлены вовсе: остановка процесса или таймаут до отправки.',
          },
        }),
        metric('kalshi_sell_cancel_confirmed', {
          label: { en: 'Sell Cancel Confirmed', ru: 'Продажа: отмена подтверждена' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many separate SELL cancels (a stop decision) the exchange confirmed per minute.',
            ru: 'Сколько отдельных отмен SELL (решение stop) биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_sell_cancel_already_gone', {
          label: { en: 'Sell Cancel Already Gone', ru: 'Продажа: ордер уже исчез' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL cancels or amends found the order already gone (filled or removed when the market closed).',
            ru: 'Сколько отмен или amend SELL нашли ордер уже исчезнувшим (исполнен или снят при закрытии рынка).',
          },
        }),
        metric('kalshi_sell_cancel_not_confirmed', {
          label: { en: 'Sell Cancel Not Confirmed', ru: 'Продажа: отмена не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL cancels per minute were left without a clear response; the order may have stayed. The market is paused until confirmation.',
            ru: 'Сколько отмен SELL за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_sell_cancel_refused', {
          label: { en: 'Sell Cancel Refused', ru: 'Продажа: отмена отклонена' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL cancels failed with a definite "no": an exchange refusal, 429, the write pause, or a stop before sending.',
            ru: 'Сколько отмен SELL не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки.',
          },
        }),
        metric('kalshi_sell_dry_run', {
          label: { en: 'Sell Dry Run', ru: 'Продажа: dry run' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL actions per minute were written to the log in dry run instead of being sent. Kalshi only.',
            ru: 'Сколько действий с SELL за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_backoff_active', {
          label: { en: 'Sell Backoff Active', ru: 'Бэкофф продажи активен' },
          color: MetricColor.Pink600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many instruments are on a SELL pause after exchange rejections. Hour and day views show the peak.',
            ru: 'Сколько инструментов на паузе SELL после отказов биржи. В часе и дне — пик.',
          },
        }),
      ],
    },
    {
      id: 'sell-reasons',
      label: { en: 'Sell: Reasons', ru: 'Продажа: причины' },
      metrics: [
        metric('kalshi_sell_blocked_no_book', {
          label: { en: 'Sell Blocked: No Book', ru: 'Продажа заблокирована: нет стакана' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL blocked: no book for the market.',
            ru: 'SELL заблокирована: нет стакана по рынку.',
          },
        }),
        metric('kalshi_sell_blocked_below_min', {
          label: { en: 'Sell Blocked: Below Min', ru: 'Продажа заблокирована: ниже минимума' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL blocked: the size is below the minimum order size.',
            ru: 'SELL заблокирована: объём меньше минимального размера заявки.',
          },
        }),
        metric('kalshi_sell_blocked_queue_too_deep', {
          label: { en: 'Sell Blocked: Queue Too Deep', ru: 'Продажа заблокирована: очередь слишком глубокая' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "No new SELL placed: the queue of other participants' orders ahead of the price is deeper than the USD limit.",
            ru: 'Новая SELL не ставится: очередь чужих заявок перед ценой глубже лимита в USD.',
          },
        }),
        metric('kalshi_sell_blocked_backoff', {
          label: { en: 'Sell Blocked: Backoff', ru: 'Продажа заблокирована: бэкофф' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL blocked: the instrument is paused after an exchange rejection (kalshi_sell_backoff_active).',
            ru: 'SELL заблокирована: инструмент на паузе после отказа биржи (kalshi_sell_backoff_active).',
          },
        }),
        metric('kalshi_sell_blocked_trading_halted', {
          label: { en: 'Sell Blocked: Trading Halted', ru: 'Продажа заблокирована: торговля остановлена' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL blocked: trading on the shard is halted.',
            ru: 'SELL заблокирована: торги на шарде остановлены.',
          },
        }),
        metric('kalshi_sell_blocked_stale_book', {
          label: { en: 'Sell Blocked: Stale Book', ru: 'Продажа заблокирована: устаревший стакан' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL action blocked: the book is older than BOOK_MAX_AGE at sending time. Kalshi only.',
            ru: 'Действие с SELL заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_blocked_price_off_grid', {
          label: { en: 'Sell Blocked: Price Off Grid', ru: 'Продажа заблокирована: цена вне сетки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "SELL blocked: the price is not on the market's price grid. A calculation bug, normally zero. Kalshi only.",
            ru: 'SELL заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_blocked_sell_exceeds_position', {
          label: { en: 'Sell Blocked: Exceeds Position', ru: 'Продажа заблокирована: больше позиции' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL blocked: the size exceeds the position per the ledger. Normally zero; the unexpected_sell_exceeds_position event. Kalshi only.',
            ru: 'SELL заблокирована: объём больше позиции по леджеру. Норма — ноль; событие unexpected_sell_exceeds_position. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_blocked_self_cross', {
          label: { en: 'Sell Blocked: Self Cross', ru: 'Продажа заблокирована: самопересечение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "SELL blocked: it would cross the bot's own order in this market. Kalshi only.",
            ru: 'SELL заблокирована: пересекла бы собственный ордер на этом рынке. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_exchange_rejected_insufficient_balance', {
          label: { en: 'Sell Rejected: Insufficient Balance', ru: 'Продажа отклонена: мало средств' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many SELL orders the exchange rejected with insufficient_balance. Rare, worth checking in the logs.',
            ru: 'Сколько SELL биржа отклонила с insufficient_balance. Редко, стоит разбора по логам.',
          },
        }),
        metric('kalshi_sell_replace_reprice', {
          label: { en: 'Sell Replace: Reprice', ru: 'Продажа: замена — переоценка' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Decision to re-place a SELL because of the price, with the same size.',
            ru: 'Решение переставить SELL из-за цены при том же размере.',
          },
        }),
        metric('kalshi_sell_replace_expand', {
          label: { en: 'Sell Replace: Expand', ru: 'Продажа: замена — расширение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Decision to re-place a SELL with a larger size: the position grew.',
            ru: 'Решение переставить SELL с увеличением размера: позиция выросла.',
          },
        }),
        metric('kalshi_sell_replace_reduce', {
          label: { en: 'Sell Replace: Reduce', ru: 'Продажа: замена — сокращение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Decision to re-place a SELL with a smaller size: part of the position is already sold.',
            ru: 'Решение переставить SELL с уменьшением размера: часть позиции уже продана.',
          },
        }),
        metric('kalshi_sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Продажа: стоп — нет инвентаря' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Nothing to sell: there is no position. Counted on every check; the value is large and expected.',
            ru: 'Продавать нечего: позиции нет. Считается при каждой проверке, значение большое и ожидаемое.',
          },
        }),
        metric('kalshi_sell_stop_entry_blacklisted', {
          label: { en: 'Sell Stop: Entry Blacklisted', ru: 'Продажа: стоп — вход в блэклисте' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Selling forbidden: the instrument is blacklisted. In v4 it is part of sell_stop with no separate metric.',
            ru: 'Продажа запрещена: инструмент в чёрном списке. У v4 входит в sell_stop без отдельной метрики.',
          },
        }),
      ],
    },
    KALSHI_API_METRICS_GROUP,
    KALSHI_PROCESS_METRICS_GROUP,
  ],
};
