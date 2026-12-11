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
      label: { en: 'Account Value', ru: 'Account Value' },
      metrics: [
        metric('kalshi_collateral_balance', {
          label: { en: 'Collateral Balance', ru: 'Collateral Balance' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Баланс счёта в USD по данным биржи — сумма балансов всех шардов. Управляет лестницей цены входа (kalshi_entry_price_ceiling_pts). Обновляется вместе с account-state; насколько устарел — kalshi_account_balance_age_s.',
            ru: 'Баланс счёта в USD по данным биржи — сумма балансов всех шардов. Управляет лестницей цены входа (kalshi_entry_price_ceiling_pts). Обновляется вместе с account-state; насколько устарел — kalshi_account_balance_age_s.',
          },
        }),
        metric('kalshi_estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Estimated Open Positions Value' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Сколько USD дала бы продажа всех позиций по лучшему биду из стаканов последнего прохода, без собственных заявок бота. Позиции без стакана или без бидов оцениваются нулём (kalshi_open_positions_no_book_count, kalshi_open_positions_empty_bid_count).',
            ru: 'Сколько USD дала бы продажа всех позиций по лучшему биду из стаканов последнего прохода, без собственных заявок бота. Позиции без стакана или без бидов оцениваются нулём (kalshi_open_positions_no_book_count, kalshi_open_positions_empty_bid_count).',
          },
        }),
        metric('kalshi_estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Estimated Account Value' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Оценка стоимости счёта в USD: kalshi_collateral_balance плюс kalshi_estimated_open_positions_value. Оценка «продать всё по бидам», а не рыночная цена.',
            ru: 'Оценка стоимости счёта в USD: kalshi_collateral_balance плюс kalshi_estimated_open_positions_value. Оценка «продать всё по бидам», а не рыночная цена.',
          },
        }),
        metric('kalshi_open_positions', {
          label: { en: 'Open Positions', ru: 'Open Positions' },
          color: MetricColor.Green600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков с ненулевой позицией по леджеру бота. Только у Kalshi.',
            ru: 'Сколько рынков с ненулевой позицией по леджеру бота. Только у Kalshi.',
          },
        }),
        metric('kalshi_open_positions_no_book_count', {
          label: { en: 'Open Positions: No Book', ru: 'Open Positions: No Book' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций не оценены за проход: стакан по рынку не загружен. В kalshi_estimated_open_positions_value дают 0.',
            ru: 'Сколько позиций не оценены за проход: стакан по рынку не загружен. В kalshi_estimated_open_positions_value дают 0.',
          },
        }),
        metric('kalshi_open_positions_empty_bid_count', {
          label: { en: 'Open Positions: Empty Bid', ru: 'Open Positions: Empty Bid' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций не оценены за проход: в стакане нет ни одного бида на их сторону — продать некому. В оценке дают 0.',
            ru: 'Сколько позиций не оценены за проход: в стакане нет ни одного бида на их сторону — продать некому. В оценке дают 0.',
          },
        }),
        metric('kalshi_entry_price_ceiling_pts', {
          label: { en: 'Entry Price Ceiling (pts)', ru: 'Entry Price Ceiling (pts)' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          description: {
            en: 'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER по балансу шарда 0 (с гистерезисом на подъём). На нулевой ступени равен 0 — покупки заблокированы (kalshi_capital_preservation_active).',
            ru: 'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER по балансу шарда 0 (с гистерезисом на подъём). На нулевой ступени равен 0 — покупки заблокированы (kalshi_capital_preservation_active).',
          },
        }),
        metric('kalshi_resting_buy_usd', {
          label: { en: 'Resting Buy', ru: 'Resting Buy' },
          color: MetricColor.Orange600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Сколько USD стоят все висящие BUY-заявки бота (цена × остаток), сумма по шардам. Сравнивается с мягким лимитом kalshi_buy_limit_usd. Только у Kalshi.',
            ru: 'Сколько USD стоят все висящие BUY-заявки бота (цена × остаток), сумма по шардам. Сравнивается с мягким лимитом kalshi_buy_limit_usd. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_limit_usd', {
          label: { en: 'Buy Limit', ru: 'Buy Limit' },
          color: MetricColor.Orange600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Мягкий лимит висящих BUY в USD (настройка BUY_LIMIT_USD). Новая или увеличенная BUY сверх него блокируется с причиной buy_limit. 0 — лимит выключен, висящие BUY не ограничены. Только у Kalshi.',
            ru: 'Мягкий лимит висящих BUY в USD (настройка BUY_LIMIT_USD). Новая или увеличенная BUY сверх него блокируется с причиной buy_limit. 0 — лимит выключен, висящие BUY не ограничены. Только у Kalshi.',
          },
        }),
        metric('kalshi_resting_buy_to_balance_ratio', {
          label: { en: 'Resting Buy / Balance', ru: 'Resting Buy / Balance' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          description: {
            en: 'Доля баланса, связанная висящими BUY: kalshi_resting_buy_usd / kalshi_collateral_balance. В часе и дне — пик. Близко к 1 и выше — биржа начнёт отклонять BUY с insufficient_balance. Только у Kalshi.',
            ru: 'Доля баланса, связанная висящими BUY: kalshi_resting_buy_usd / kalshi_collateral_balance. В часе и дне — пик. Близко к 1 и выше — биржа начнёт отклонять BUY с insufficient_balance. Только у Kalshi.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Pulse' },
      metrics: [
        metric('kalshi_cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Cycle Errors' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько действий с ордерами за минуту закончились отказом биржи с причиной или неясным исходом. Разбивка — *_place_rejected, *_place_not_confirmed, *_cancel_not_confirmed групп Buy и Sell Actions. Ноль — все попытки прошли.',
            ru: 'Сколько действий с ордерами за минуту закончились отказом биржи с причиной или неясным исходом. Разбивка — *_place_rejected, *_place_not_confirmed, *_cancel_not_confirmed групп Buy и Sell Actions. Ноль — все попытки прошли.',
          },
        }),
        metric('kalshi_reconcile_failures_cycle_chunk', {
          label: { en: 'Reconcile Failures: Cycle Chunk', ru: 'Reconcile Failures: Cycle Chunk' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько пачек прохода за минуту сорвались: стаканы по пачке не прочитаны, решения по её рынкам в этом проходе не принимались.',
            ru: 'Сколько пачек прохода за минуту сорвались: стаканы по пачке не прочитаны, решения по её рынкам в этом проходе не принимались.',
          },
        }),
        metric('kalshi_trading_halted', {
          label: { en: 'Trading Halted', ru: 'Trading Halted' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1, если биржа не торгует (по статусу биржи): проходы стоят до следующего чтения статуса. 0 в норме. В часе и дне — пик.',
            ru: '1, если биржа не торгует (по статусу биржи): проходы стоят до следующего чтения статуса. 0 в норме. В часе и дне — пик.',
          },
        }),
        metric('kalshi_exchange_paused', {
          label: { en: 'Exchange Paused', ru: 'Exchange Paused' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1, пока действует пауза записи после 5 неясных ответов подряд (биржа недоступна): ордера не отправляются, действия считаются в *_place_refused / *_cancel_refused. Пауза 30 с, удваивается до 5 мин; первый ответ по существу её снимает. Только у Kalshi.',
            ru: '1, пока действует пауза записи после 5 неясных ответов подряд (биржа недоступна): ордера не отправляются, действия считаются в *_place_refused / *_cancel_refused. Пауза 30 с, удваивается до 5 мин; первый ответ по существу её снимает. Только у Kalshi.',
          },
        }),
        metric('kalshi_kill_switch_active', {
          label: { en: 'Kill Switch Active', ru: 'Kill Switch Active' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1, если включён kill switch (файл KILL_SWITCH_FILE или автоматически: поток счёта лежит слишком долго вне окна обслуживания). Бот снимает все свои заявки и не торгует. 0 в норме. В часе и дне — пик.',
            ru: '1, если включён kill switch (файл KILL_SWITCH_FILE или автоматически: поток счёта лежит слишком долго вне окна обслуживания). Бот снимает все свои заявки и не торгует. 0 в норме. В часе и дне — пик.',
          },
        }),
        metric('kalshi_dry_run', {
          label: { en: 'Dry Run', ru: 'Dry Run' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: '1 — режим dry run: решения пишутся в лог и считаются в kalshi_buy_dry_run / kalshi_sell_dry_run, ордера не отправляются. 0 — боевой режим. Только у Kalshi.',
            ru: '1 — режим dry run: решения пишутся в лог и считаются в kalshi_buy_dry_run / kalshi_sell_dry_run, ордера не отправляются. 0 — боевой режим. Только у Kalshi.',
          },
        }),
        metric('kalshi_ms_since_last_mutation', {
          label: { en: 'Time Since Last Mutation (ms)', ru: 'Time Since Last Mutation (ms)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Сколько миллисекунд прошло с последнего изменения ордера, подтверждённого биржей (постановка, amend, отмена). Публикуется в конце прохода. Устойчивый рост — бот давно ничего не меняет на бирже.',
            ru: 'Сколько миллисекунд прошло с последнего изменения ордера, подтверждённого биржей (постановка, amend, отмена). Публикуется в конце прохода. Устойчивый рост — бот давно ничего не меняет на бирже.',
          },
        }),
        metric('kalshi_account_balance_age_s', {
          label: { en: 'Account Balance Age (s)', ru: 'Account Balance Age (s)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'Сколько секунд прошло с последнего успешного чтения баланса. В норме не выше интервала обновления account-state; рост — лестница цены и лимит работают по старому балансу.',
            ru: 'Сколько секунд прошло с последнего успешного чтения баланса. В норме не выше интервала обновления account-state; рост — лестница цены и лимит работают по старому балансу.',
          },
        }),
        metric('kalshi_account_positions_age_s', {
          label: { en: 'Account Positions Age (s)', ru: 'Account Positions Age (s)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'Сколько секунд прошло с последнего успешного чтения позиций. В норме не выше интервала обновления account-state; рост — инвентарь устарел.',
            ru: 'Сколько секунд прошло с последнего успешного чтения позиций. В норме не выше интервала обновления account-state; рост — инвентарь устарел.',
          },
        }),
        ...KALSHI_PULSE_METRICS,
      ],
    },
    {
      id: 'performance',
      label: { en: 'Performance', ru: 'Performance' },
      metrics: [
        metric('kalshi_cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Cycle Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Длительность одного полного прохода по рабочему набору (кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией). Растёт с размером набора и числом действий, упирающихся в бюджет записи.',
            ru: 'Длительность одного полного прохода по рабочему набору (кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией). Растёт с размером набора и числом действий, упирающихся в бюджет записи.',
          },
        }),
        metric('kalshi_cycle_chunk_ms_avg', {
          label: { en: 'Cycle Chunk Duration: Avg (ms)', ru: 'Cycle Chunk Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Средняя обработка одной пачки прохода за минуту: чтение стаканов плюс решения и исполнение.',
            ru: 'Средняя обработка одной пачки прохода за минуту: чтение стаканов плюс решения и исполнение.',
          },
        }),
        metric('kalshi_cycle_chunk_ms_max', {
          label: { en: 'Cycle Chunk Duration: Max (ms)', ru: 'Cycle Chunk Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самая долгая обработка одной пачки за минуту.',
            ru: 'Самая долгая обработка одной пачки за минуту.',
          },
        }),
        metric('kalshi_cycle_chunk_books_ms_avg', {
          label: { en: 'Cycle Chunk Books Duration: Avg (ms)', ru: 'Cycle Chunk Books Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Из kalshi_cycle_chunk_ms_avg — среднее чтение стаканов пачки. Вместе с kalshi_cycle_chunk_reconcile_ms_avg показывает, куда уходит время.',
            ru: 'Из kalshi_cycle_chunk_ms_avg — среднее чтение стаканов пачки. Вместе с kalshi_cycle_chunk_reconcile_ms_avg показывает, куда уходит время.',
          },
        }),
        metric('kalshi_cycle_chunk_books_ms_max', {
          label: { en: 'Cycle Chunk Books Duration: Max (ms)', ru: 'Cycle Chunk Books Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самое долгое чтение стаканов пачки за минуту.',
            ru: 'Самое долгое чтение стаканов пачки за минуту.',
          },
        }),
        metric('kalshi_cycle_chunk_reconcile_ms_avg', {
          label: { en: 'Cycle Chunk Reconcile Duration: Avg (ms)', ru: 'Cycle Chunk Reconcile Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Из kalshi_cycle_chunk_ms_avg — среднее время решений и исполнения по пачке без чтения стаканов. Растёт при ожидании бюджета записи.',
            ru: 'Из kalshi_cycle_chunk_ms_avg — среднее время решений и исполнения по пачке без чтения стаканов. Растёт при ожидании бюджета записи.',
          },
        }),
        metric('kalshi_cycle_chunk_reconcile_ms_max', {
          label: { en: 'Cycle Chunk Reconcile Duration: Max (ms)', ru: 'Cycle Chunk Reconcile Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самое долгое исполнение решений по пачке за минуту.',
            ru: 'Самое долгое исполнение решений по пачке за минуту.',
          },
        }),
        metric('kalshi_decision_book_age_ms_avg', {
          label: { en: 'Decision Book Age: Avg (ms)', ru: 'Decision Book Age: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Средний возраст стакана в момент решения: от чтения стакана до решения по рынку. Больше BOOK_MAX_AGE к отправке — действие блокируется как stale_book. Только у Kalshi.',
            ru: 'Средний возраст стакана в момент решения: от чтения стакана до решения по рынку. Больше BOOK_MAX_AGE к отправке — действие блокируется как stale_book. Только у Kalshi.',
          },
        }),
        metric('kalshi_decision_book_age_ms_max', {
          label: { en: 'Decision Book Age: Max (ms)', ru: 'Decision Book Age: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самый старый стакан в момент решения за минуту. Только у Kalshi.',
            ru: 'Самый старый стакан в момент решения за минуту. Только у Kalshi.',
          },
        }),
        metric('kalshi_account_state_refresh_ms', {
          label: { en: 'Account State Refresh Duration (ms)', ru: 'Account State Refresh Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Длительность одного полного обновления account-state (баланс и позиции) с биржи.',
            ru: 'Длительность одного полного обновления account-state (баланс и позиции) с биржи.',
          },
        }),
      ],
    },
    {
      id: 'event-layer',
      label: { en: 'Event Layer Health', ru: 'Event Layer Health' },
      metrics: [
        metric('kalshi_reconcile_cycles', {
          label: { en: 'Reconcile Cycles', ru: 'Reconcile Cycles' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько полных проходов по рабочему набору бот завершил за минуту. Длительность прохода — kalshi_cycle_duration_ms.',
            ru: 'Сколько полных проходов по рабочему набору бот завершил за минуту. Длительность прохода — kalshi_cycle_duration_ms.',
          },
        }),
        metric('kalshi_cycle_chunks_total', {
          label: { en: 'Cycle Chunks', ru: 'Cycle Chunks' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько пачек рынков (одно чтение стаканов на пачку) обработали проходы, завершённые за минуту.',
            ru: 'Сколько пачек рынков (одно чтение стаканов на пачку) обработали проходы, завершённые за минуту.',
          },
        }),
        metric('kalshi_cycle_chunk_size_avg', {
          label: { en: 'Cycle Chunk Size: Avg', ru: 'Cycle Chunk Size: Avg' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Средний размер пачки за минуту, в рынках. Меньше максимума бывает у последней пачки прохода.',
            ru: 'Средний размер пачки за минуту, в рынках. Меньше максимума бывает у последней пачки прохода.',
          },
        }),
        metric('kalshi_cycle_chunk_size_max', {
          label: { en: 'Cycle Chunk Size: Max', ru: 'Cycle Chunk Size: Max' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          description: {
            en: 'Самая большая пачка за минуту, в рынках.',
            ru: 'Самая большая пачка за минуту, в рынках.',
          },
        }),
        metric('kalshi_account_state_refresh_total', {
          label: { en: 'Account State Refreshes', ru: 'Account State Refreshes' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту account-state (баланс и позиции) полностью обновлён с биржи. Поводы: сделка, событие позиции, подключение потока счёта, старт, потолок интервала.',
            ru: 'Сколько раз за минуту account-state (баланс и позиции) полностью обновлён с биржи. Поводы: сделка, событие позиции, подключение потока счёта, старт, потолок интервала.',
          },
        }),
        metric('kalshi_account_state_pending_confirmation_total', {
          label: { en: 'Account State Pending Confirmation', ru: 'Account State Pending Confirmation' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту рынок встал на паузу из-за неясного исхода действия с ордером (обрыв, таймаут, 5xx, занятый id): бот не трогает рынок до события потока счёта или точечной проверки. Сейчас на паузе — kalshi_pending_confirmation_tokens.',
            ru: 'Сколько раз за минуту рынок встал на паузу из-за неясного исхода действия с ордером (обрыв, таймаут, 5xx, занятый id): бот не трогает рынок до события потока счёта или точечной проверки. Сейчас на паузе — kalshi_pending_confirmation_tokens.',
          },
        }),
        metric('kalshi_pending_confirmation_tokens', {
          label: { en: 'Markets Pending Confirmation', ru: 'Markets Pending Confirmation' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько рынков на паузе из-за неясного исхода ордера за последний проход. В норме 0 или единицы; рост без спада — паузы не снимаются. В часе и дне — пик.',
            ru: 'Сколько рынков на паузе из-за неясного исхода ордера за последний проход. В норме 0 или единицы; рост без спада — паузы не снимаются. В часе и дне — пик.',
          },
        }),
        metric('kalshi_pending_confirmation_resolved_by_check', {
          label: { en: 'Pause Resolved By Check', ru: 'Pause Resolved By Check' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько пауз за минуту сняла точечная проверка на бирже, а не событие потока счёта. Стабильно ненулевое — события теряются.',
            ru: 'Сколько пауз за минуту сняла точечная проверка на бирже, а не событие потока счёта. Стабильно ненулевое — события теряются.',
          },
        }),
        metric('kalshi_pending_confirmation_check_failed', {
          label: { en: 'Pause Check Failed', ru: 'Pause Check Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько точечных проверок рынка на паузе за минуту не получили ответа биржи. Пауза остаётся, проверка повторится.',
            ru: 'Сколько точечных проверок рынка на паузе за минуту не получили ответа биржи. Пауза остаётся, проверка повторится.',
          },
        }),
        metric('kalshi_order_events_total', {
          label: { en: 'Order Events', ru: 'Order Events' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько событий по своим ордерам пришло из потока счёта (WebSocket) за минуту, включая битые. Этим потоком ведётся кэш открытых ордеров (kalshi_orders_total).',
            ru: 'Сколько событий по своим ордерам пришло из потока счёта (WebSocket) за минуту, включая битые. Этим потоком ведётся кэш открытых ордеров (kalshi_orders_total).',
          },
        }),
        metric('kalshi_order_events_applied', {
          label: { en: 'Order Events: Applied', ru: 'Order Events: Applied' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из kalshi_order_events_total — сколько событий изменили кэш ордеров.',
            ru: 'Из kalshi_order_events_total — сколько событий изменили кэш ордеров.',
          },
        }),
        metric('kalshi_order_events_removed', {
          label: { en: 'Order Events: Removed', ru: 'Order Events: Removed' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из kalshi_order_events_applied — сколько убрали ордер из кэша: исполнен, отменён или остаток ноль.',
            ru: 'Из kalshi_order_events_applied — сколько убрали ордер из кэша: исполнен, отменён или остаток ноль.',
          },
        }),
        metric('kalshi_order_events_parse_failed', {
          label: { en: 'Order Events: Parse Failed', ru: 'Order Events: Parse Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из kalshi_order_events_total — сколько событий не разобрано. Норма — ноль; иначе изменился формат событий биржи.',
            ru: 'Из kalshi_order_events_total — сколько событий не разобрано. Норма — ноль; иначе изменился формат событий биржи.',
          },
        }),
        metric('kalshi_ws_user_connected_total', {
          label: { en: 'User WS Connected', ru: 'User WS Connected' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту поток счёта подключился — первый коннект и переподключения. Каждое подключение запускает аудит ордеров и обновление account-state.',
            ru: 'Сколько раз за минуту поток счёта подключился — первый коннект и переподключения. Каждое подключение запускает аудит ордеров и обновление account-state.',
          },
        }),
        metric('kalshi_ws_user_dropped_total', {
          label: { en: 'User WS Dropped', ru: 'User WS Dropped' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту поток счёта оборвался. Пока он лежит, BUY, увеличивающие риск, блокируются (stream_down).',
            ru: 'Сколько раз за минуту поток счёта оборвался. Пока он лежит, BUY, увеличивающие риск, блокируются (stream_down).',
          },
        }),
        metric('kalshi_account_stream_down', {
          label: { en: 'Account Stream Down', ru: 'Account Stream Down' },
          color: MetricColor.Red600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1, если поток счёта не подключён на конец прохода. Долгий простой вне окна обслуживания включает kill switch. В часе и дне — пик. Только у Kalshi.',
            ru: '1, если поток счёта не подключён на конец прохода. Долгий простой вне окна обслуживания включает kill switch. В часе и дне — пик. Только у Kalshi.',
          },
        }),
        metric('kalshi_self_trade_cancels', {
          label: { en: 'Self-Trade Cancels', ru: 'Self-Trade Cancels' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько своих ордеров за минуту отменила защита биржи от сделки с самим собой: другой ордер этого же аккаунта (бота или ручной) пересёк его. Норма — ноль. Только у Kalshi.',
            ru: 'Сколько своих ордеров за минуту отменила защита биржи от сделки с самим собой: другой ордер этого же аккаунта (бота или ручной) пересёк его. Норма — ноль. Только у Kalshi.',
          },
        }),
        metric('kalshi_fills', {
          label: { en: 'Fills', ru: 'Fills' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько исполнений своих ордеров пришло из потока счёта за минуту. Только у Kalshi.',
            ru: 'Сколько исполнений своих ордеров пришло из потока счёта за минуту. Только у Kalshi.',
          },
        }),
        metric('kalshi_fills_taker', {
          label: { en: 'Fills: Taker', ru: 'Fills: Taker' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из kalshi_fills — исполнения, где бот был тейкером. Ожидается ноль, кроме ликвидации пыли. Только у Kalshi.',
            ru: 'Из kalshi_fills — исполнения, где бот был тейкером. Ожидается ноль, кроме ликвидации пыли. Только у Kalshi.',
          },
        }),
        metric('kalshi_fill_contracts', {
          label: { en: 'Fill Contracts', ru: 'Fill Contracts' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          description: {
            en: 'Сколько контрактов исполнено за минуту по всем kalshi_fills. Только у Kalshi.',
            ru: 'Сколько контрактов исполнено за минуту по всем kalshi_fills. Только у Kalshi.',
          },
        }),
      ],
    },
    {
      id: 'candidate-feed',
      label: { en: 'Candidate Feed', ru: 'Candidate Feed' },
      metrics: [
        metric('kalshi_candidate_feed_refresh_ms', {
          label: { en: 'Candidate Feed Refresh (ms)', ru: 'Candidate Feed Refresh (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Длительность последнего запроса кандидатов у kalshi-scanner: HTTP-запрос и разбор ответа.',
            ru: 'Длительность последнего запроса кандидатов у kalshi-scanner: HTTP-запрос и разбор ответа.',
          },
        }),
        metric('kalshi_candidate_feed_generation', {
          label: { en: 'Candidate Feed Generation', ru: 'Candidate Feed Generation' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Номер обхода каталога kalshi-scanner, по которому собран текущий список кандидатов.',
            ru: 'Номер обхода каталога kalshi-scanner, по которому собран текущий список кандидатов.',
          },
        }),
        metric('kalshi_candidate_feed_age_ms', {
          label: { en: 'Candidate Feed Age (ms)', ru: 'Candidate Feed Age (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'max',
          description: {
            en: 'Возраст текущего списка кандидатов: сколько прошло с конца обхода сканера, из которого он собран. Выше CANDIDATES_MAX_AGE — предупреждение в логе. В часе и дне — пик.',
            ru: 'Возраст текущего списка кандидатов: сколько прошло с конца обхода сканера, из которого он собран. Выше CANDIDATES_MAX_AGE — предупреждение в логе. В часе и дне — пик.',
          },
        }),
        metric('kalshi_candidate_feed_tokens', {
          label: { en: 'Candidate Feed Instruments', ru: 'Candidate Feed Instruments' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько пар «рынок + сторона YES/NO» в полученном списке кандидатов. Совпадает с kalshi_candidates_stage1_total.',
            ru: 'Сколько пар «рынок + сторона YES/NO» в полученном списке кандидатов. Совпадает с kalshi_candidates_stage1_total.',
          },
        }),
        metric('kalshi_candidate_feed_markets', {
          label: { en: 'Candidate Feed Markets', ru: 'Candidate Feed Markets' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков со справочными данными (сетка цен, статус) пришло в ответе сканера. Только у Kalshi.',
            ru: 'Сколько рынков со справочными данными (сетка цен, статус) пришло в ответе сканера. Только у Kalshi.',
          },
        }),
        metric('kalshi_candidate_feed_unchanged', {
          label: { en: 'Candidate Feed Unchanged', ru: 'Candidate Feed Unchanged' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько запросов кандидатов за минуту вернули тот же обход, что и прошлый. У v4 это флаг, здесь счётчик. Долгий ряд без новых поколений — сканер не публикует обходы.',
            ru: 'Сколько запросов кандидатов за минуту вернули тот же обход, что и прошлый. У v4 это флаг, здесь счётчик. Долгий ряд без новых поколений — сканер не публикует обходы.',
          },
        }),
        metric('kalshi_candidate_feed_errors', {
          label: { en: 'Candidate Feed Errors', ru: 'Candidate Feed Errors' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько запросов кандидатов у kalshi-scanner за минуту закончились ошибкой. Бот торгует по последнему списку, он стареет — см. kalshi_candidate_feed_age_ms.',
            ru: 'Сколько запросов кандидатов у kalshi-scanner за минуту закончились ошибкой. Бот торгует по последнему списку, он стареет — см. kalshi_candidate_feed_age_ms.',
          },
        }),
      ],
    },
    {
      id: 'candidates',
      label: { en: 'Candidates and Worklist', ru: 'Candidates and Worklist' },
      metrics: [
        metric('kalshi_candidates_stage1_total', {
          label: { en: 'Candidates: Stage 1 Total', ru: 'Candidates: Stage 1 Total' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько пар «рынок + сторона» прошли грубый фильтр уровня 1 у сканера (шард, цена, диапазон бида, спред, объём, сроки, возраст рынка). Причины отсева — группа Drop Reasons.',
            ru: 'Сколько пар «рынок + сторона» прошли грубый фильтр уровня 1 у сканера (шард, цена, диапазон бида, спред, объём, сроки, возраст рынка). Причины отсева — группа Drop Reasons.',
          },
        }),
        metric('kalshi_candidates_stage2_total', {
          label: { en: 'Candidates: Stage 2 Total', ru: 'Candidates: Stage 2 Total' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько кандидатов за последний проход прошли живую проверку эффективного спреда по стакану.',
            ru: 'Сколько кандидатов за последний проход прошли живую проверку эффективного спреда по стакану.',
          },
        }),
        metric('kalshi_candidates_stage2_effective_spread_avg_pts', {
          label: { en: 'Effective Spread: Avg (pts)', ru: 'Effective Spread: Avg (pts)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Средний эффективный спред в пунктах по кандидатам за последний проход; кандидаты без измеримого спреда не входят. Диагностика, на решения не влияет.',
            ru: 'Средний эффективный спред в пунктах по кандидатам за последний проход; кандидаты без измеримого спреда не входят. Диагностика, на решения не влияет.',
          },
        }),
        metric('kalshi_candidates_stage2_effective_spread_min_pts', {
          label: { en: 'Effective Spread: Min (pts)', ru: 'Effective Spread: Min (pts)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Минимальный эффективный спред в пунктах по кандидатам за последний проход.',
            ru: 'Минимальный эффективный спред в пунктах по кандидатам за последний проход.',
          },
        }),
        metric('kalshi_worklist_total', {
          label: { en: 'Worklist', ru: 'Worklist' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков в рабочем наборе последнего прохода: кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией. Только у Kalshi.',
            ru: 'Сколько рынков в рабочем наборе последнего прохода: кандидаты ∪ рынки со своими ордерами ∪ рынки с позицией. Только у Kalshi.',
          },
        }),
        metric('kalshi_legacy_positions', {
          label: { en: 'Legacy Positions', ru: 'Legacy Positions' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций за проход стоят на инструментах вне кандидатов: новых покупок нет, продажа сопровождается. Норма.',
            ru: 'Сколько позиций за проход стоят на инструментах вне кандидатов: новых покупок нет, продажа сопровождается. Норма.',
          },
        }),
        metric('kalshi_books_missing', {
          label: { en: 'Missing Books', ru: 'Missing Books' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков за последний проход остались без стакана — решение по ним пропущено. Внимания стоит резкий рост.',
            ru: 'Сколько рынков за последний проход остались без стакана — решение по ним пропущено. Внимания стоит резкий рост.',
          },
        }),
        metric('kalshi_markets_no_info', {
          label: { en: 'Markets Without Info', ru: 'Markets Without Info' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько рынков за проход пропущены без справочных данных (нет сетки цен) — оценить цену нельзя, запрос повторится. В часе и дне — пик. Только у Kalshi.',
            ru: 'Сколько рынков за проход пропущены без справочных данных (нет сетки цен) — оценить цену нельзя, запрос повторится. В часе и дне — пик. Только у Kalshi.',
          },
        }),
        metric('kalshi_markets_closed', {
          label: { en: 'Markets Closed', ru: 'Markets Closed' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков рабочего набора закрыты за последний проход: бот их не трогает, биржа сама снимает заявки и рассчитывает позиции. Только у Kalshi.',
            ru: 'Сколько рынков рабочего набора закрыты за последний проход: бот их не трогает, биржа сама снимает заявки и рассчитывает позиции. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_coverage_covered_shares', {
          label: { en: 'Sell Coverage: Covered (contracts)', ru: 'Sell Coverage: Covered (contracts)' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          description: {
            en: 'Сколько контрактов в позициях за проход защищены живой SELL-заявкой.',
            ru: 'Сколько контрактов в позициях за проход защищены живой SELL-заявкой.',
          },
        }),
        metric('kalshi_sell_coverage_uncovered_shares', {
          label: { en: 'Sell Coverage: Uncovered (contracts)', ru: 'Sell Coverage: Uncovered (contracts)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Сколько контрактов в позициях за проход без SELL-заявки. Обычно кратко после покупки; устойчиво ненулевое стоит проверить.',
            ru: 'Сколько контрактов в позициях за проход без SELL-заявки. Обычно кратко после покупки; устойчиво ненулевое стоит проверить.',
          },
        }),
      ],
    },
    {
      id: 'drop-reasons',
      label: { en: 'Drop Reasons', ru: 'Drop Reasons' },
      metrics: [
        metric('kalshi_candidates_stage1_dropped_shard', {
          label: { en: 'Dropped: Shard', ru: 'Dropped: Shard' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: рынок на шарде биржи вне TRADED_SHARDS. Только у Kalshi.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: рынок на шарде биржи вне TRADED_SHARDS. Только у Kalshi.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_no_price', {
          label: { en: 'Dropped: No Price', ru: 'Dropped: No Price' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: нет валидного бида или аска, либо бид выше аска.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: нет валидного бида или аска, либо бид выше аска.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_bid_range', {
          label: { en: 'Dropped: Bid Range', ru: 'Dropped: Bid Range' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: бид вне разрешённого диапазона входа.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: бид вне разрешённого диапазона входа.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_spread', {
          label: { en: 'Dropped: Spread', ru: 'Dropped: Spread' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: наивный спред топ-бид/топ-аск ниже порога.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: наивный спред топ-бид/топ-аск ниже порога.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_volume', {
          label: { en: 'Dropped: Volume', ru: 'Dropped: Volume' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: объём торгов ниже минимума.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: объём торгов ниже минимума.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_missing_dates', {
          label: { en: 'Dropped: Missing Dates', ru: 'Dropped: Missing Dates' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: у рынка нет даты открытия или закрытия.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: у рынка нет даты открытия или закрытия.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_days_to_end', {
          label: { en: 'Dropped: Days to End', ru: 'Dropped: Days to End' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: до закрытия меньше минимума дней.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: до закрытия меньше минимума дней.',
          },
        }),
        metric('kalshi_candidates_stage1_dropped_market_age', {
          label: { en: 'Dropped: Market Age', ru: 'Dropped: Market Age' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынков отброшено уровнем 1: рынок открыт слишком недавно.',
            ru: 'Сколько сторон рынков отброшено уровнем 1: рынок открыт слишком недавно.',
          },
        }),
      ],
    },
    {
      id: 'orders',
      label: { en: 'Orders and Trades', ru: 'Orders and Trades' },
      metrics: [
        metric('kalshi_orders_total', {
          label: { en: 'Open Orders', ru: 'Open Orders' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько ордеров бот считает висящими на бирже по леджеру (поток счёта, ответы биржи, точечные проверки; аудит только сверяет). При kill switch — сколько осталось после массовой отмены.',
            ru: 'Сколько ордеров бот считает висящими на бирже по леджеру (поток счёта, ответы биржи, точечные проверки; аудит только сверяет). При kill switch — сколько осталось после массовой отмены.',
          },
        }),
        metric('kalshi_orders_buy', {
          label: { en: 'Buy Orders', ru: 'Buy Orders' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: { en: 'Из kalshi_orders_total — висящие BUY.', ru: 'Из kalshi_orders_total — висящие BUY.' },
        }),
        metric('kalshi_orders_sell', {
          label: { en: 'Sell Orders', ru: 'Sell Orders' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Из kalshi_orders_total — висящие SELL. В часе и дне — пик.',
            ru: 'Из kalshi_orders_total — висящие SELL. В часе и дне — пик.',
          },
        }),
        metric('kalshi_orders_buy_shares', {
          label: { en: 'Buy Orders: Contracts', ru: 'Buy Orders: Contracts' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Остаток в контрактах по всем висящим BUY.',
            ru: 'Остаток в контрактах по всем висящим BUY.',
          },
        }),
        metric('kalshi_orders_sell_shares', {
          label: { en: 'Sell Orders: Contracts', ru: 'Sell Orders: Contracts' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Остаток в контрактах по всем висящим SELL.',
            ru: 'Остаток в контрактах по всем висящим SELL.',
          },
        }),
        metric('kalshi_trade_post', {
          label: { en: 'Post Actions', ru: 'Post Actions' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок и amend биржа подтвердила за минуту. По сторонам — kalshi_buy_place_confirmed, kalshi_sell_place_confirmed.',
            ru: 'Сколько постановок и amend биржа подтвердила за минуту. По сторонам — kalshi_buy_place_confirmed, kalshi_sell_place_confirmed.',
          },
        }),
        metric('kalshi_trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Cancel Actions' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отдельных отмен (решение stop) биржа подтвердила за минуту, без отмен дублей. По сторонам — kalshi_buy_cancel_confirmed, kalshi_sell_cancel_confirmed.',
            ru: 'Сколько отдельных отмен (решение stop) биржа подтвердила за минуту, без отмен дублей. По сторонам — kalshi_buy_cancel_confirmed, kalshi_sell_cancel_confirmed.',
          },
        }),
        metric('kalshi_duplicate_orders_canceled', {
          label: { en: 'Duplicate Orders Canceled', ru: 'Duplicate Orders Canceled' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько лишних ордеров (больше одного на инструмент) бот отменил за минуту. Ноль — дублей не было; дубли — признак гонки или сбоя.',
            ru: 'Сколько лишних ордеров (больше одного на инструмент) бот отменил за минуту. Ноль — дублей не было; дубли — признак гонки или сбоя.',
          },
        }),
        metric('kalshi_duplicate_orders_already_gone', {
          label: { en: 'Duplicate Orders Already Gone', ru: 'Duplicate Orders Already Gone' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько «дублей» биржа назвала уже несуществующими — устаревшая запись в леджере, убирается.',
            ru: 'Сколько «дублей» биржа назвала уже несуществующими — устаревшая запись в леджере, убирается.',
          },
        }),
        metric('kalshi_duplicate_orders_not_confirmed', {
          label: { en: 'Duplicate Orders Cancel Not Confirmed', ru: 'Duplicate Orders Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен дублей за минуту закончились без ясного ответа биржи. Рынок встаёт на паузу до подтверждения.',
            ru: 'Сколько отмен дублей за минуту закончились без ясного ответа биржи. Рынок встаёт на паузу до подтверждения.',
          },
        }),
        metric('kalshi_duplicate_orders_cancel_refused', {
          label: { en: 'Duplicate Orders Cancel Refused', ru: 'Duplicate Orders Cancel Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен дублей не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка процесса до отправки. Дубль снимется позже.',
            ru: 'Сколько отмен дублей не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка процесса до отправки. Дубль снимется позже.',
          },
        }),
        metric('kalshi_orders_audit_runs', {
          label: { en: 'Orders Audit Runs', ru: 'Orders Audit Runs' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько REST-сверок открытых ордеров с леджером прошло за минуту (по интервалу и после подключения потока счёта).',
            ru: 'Сколько REST-сверок открытых ордеров с леджером прошло за минуту (по интервалу и после подключения потока счёта).',
          },
        }),
        metric('kalshi_orders_audit_missing_in_cache', {
          label: { en: 'Orders Audit: Missing In Cache', ru: 'Orders Audit: Missing In Cache' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько ордеров за минуту аудит нашёл на бирже, но не в леджере (добавлены). Норма — ноль. У v4 — гейдж итога аудита, здесь счётчик.',
            ru: 'Сколько ордеров за минуту аудит нашёл на бирже, но не в леджере (добавлены). Норма — ноль. У v4 — гейдж итога аудита, здесь счётчик.',
          },
        }),
        metric('kalshi_orders_audit_extra_in_cache', {
          label: { en: 'Orders Audit: Extra In Cache', ru: 'Orders Audit: Extra In Cache' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько ордеров за минуту аудит нашёл в леджере, но не на бирже (убраны). Устойчиво ненулевое — теряются события потока счёта. У v4 — гейдж, здесь счётчик.',
            ru: 'Сколько ордеров за минуту аудит нашёл в леджере, но не на бирже (убраны). Устойчиво ненулевое — теряются события потока счёта. У v4 — гейдж, здесь счётчик.',
          },
        }),
      ],
    },
    {
      id: 'buy',
      label: { en: 'Buy Actions', ru: 'Buy Actions' },
      metrics: [
        metric('kalshi_buy_place', {
          label: { en: 'Buy Place', ru: 'Buy Place' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот решил поставить новую BUY на инструменте без BUY. Счётчик решений; выставленные — kalshi_buy_place_confirmed.',
            ru: 'Сколько раз за минуту бот решил поставить новую BUY на инструменте без BUY. Счётчик решений; выставленные — kalshi_buy_place_confirmed.',
          },
        }),
        metric('kalshi_buy_keep', {
          label: { en: 'Buy Keep', ru: 'Buy Keep' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот оставил висящую BUY без изменений. Считается при каждой проверке, масштаб — размер набора.',
            ru: 'Сколько раз за минуту бот оставил висящую BUY без изменений. Считается при каждой проверке, масштаб — размер набора.',
          },
        }),
        metric('kalshi_buy_replace', {
          label: { en: 'Buy Replace', ru: 'Buy Replace' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот решил переставить BUY (amend) по новой цене или размеру. Причины — группа Buy: Reasons.',
            ru: 'Сколько раз за минуту бот решил переставить BUY (amend) по новой цене или размеру. Причины — группа Buy: Reasons.',
          },
        }),
        metric('kalshi_buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Buy Blocked' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот хотел поставить или поддержать BUY, но не смог. Причины — группа Buy: Reasons.',
            ru: 'Сколько раз за минуту бот хотел поставить или поддержать BUY, но не смог. Причины — группа Buy: Reasons.',
          },
        }),
        metric('kalshi_buy_stop', {
          label: { en: 'Buy Stop', ru: 'Buy Stop' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот решил не покупать на инструменте и снять BUY, если она есть. Считает решения при каждой проверке. Причины — группа Buy: Reasons.',
            ru: 'Сколько раз за минуту бот решил не покупать на инструменте и снять BUY, если она есть. Считает решения при каждой проверке. Причины — группа Buy: Reasons.',
          },
        }),
        metric('kalshi_buy_place_confirmed', {
          label: { en: 'Buy Place Confirmed', ru: 'Buy Place Confirmed' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок и amend BUY биржа подтвердила за минуту.',
            ru: 'Сколько постановок и amend BUY биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_buy_place_rejected', {
          label: { en: 'Buy Place Rejected', ru: 'Buy Place Rejected' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend BUY биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_buy_backoff_active); invalid_price и market_not_found — чёрный список; пауза торгов останавливает шард; insufficient_balance — без backoff (kalshi_buy_exchange_rejected_insufficient_balance).',
            ru: 'Сколько постановок или amend BUY биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_buy_backoff_active); invalid_price и market_not_found — чёрный список; пауза торгов останавливает шард; insufficient_balance — без backoff (kalshi_buy_exchange_rejected_insufficient_balance).',
          },
        }),
        metric('kalshi_buy_place_not_confirmed', {
          label: { en: 'Buy Place Not Confirmed', ru: 'Buy Place Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend BUY за минуту остались без ясного ответа (обрыв, таймаут, 5xx, занятый id) — ордер мог встать. Рынок на паузе до подтверждения.',
            ru: 'Сколько постановок или amend BUY за минуту остались без ясного ответа (обрыв, таймаут, 5xx, занятый id) — ордер мог встать. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_buy_place_refused', {
          label: { en: 'Buy Place Refused', ru: 'Buy Place Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend BUY не ушли с точным «нет»: 429 или пауза записи (kalshi_exchange_paused). Ничего не выставлено, повтор в следующем проходе.',
            ru: 'Сколько постановок или amend BUY не ушли с точным «нет»: 429 или пауза записи (kalshi_exchange_paused). Ничего не выставлено, повтор в следующем проходе.',
          },
        }),
        metric('kalshi_buy_place_blocked_invalid_request', {
          label: { en: 'Buy Place Blocked: Not Sent', ru: 'Buy Place Blocked: Not Sent' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend BUY не отправлены вовсе: остановка процесса или таймаут до отправки.',
            ru: 'Сколько постановок или amend BUY не отправлены вовсе: остановка процесса или таймаут до отправки.',
          },
        }),
        metric('kalshi_buy_cancel_confirmed', {
          label: { en: 'Buy Cancel Confirmed', ru: 'Buy Cancel Confirmed' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отдельных отмен BUY (решение stop) биржа подтвердила за минуту.',
            ru: 'Сколько отдельных отмен BUY (решение stop) биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_buy_cancel_already_gone', {
          label: { en: 'Buy Cancel Already Gone', ru: 'Buy Cancel Already Gone' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен или amend BUY нашли ордер уже исчезнувшим (исполнен или снят). Запись убирается из леджера.',
            ru: 'Сколько отмен или amend BUY нашли ордер уже исчезнувшим (исполнен или снят). Запись убирается из леджера.',
          },
        }),
        metric('kalshi_buy_cancel_not_confirmed', {
          label: { en: 'Buy Cancel Not Confirmed', ru: 'Buy Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен BUY за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
            ru: 'Сколько отмен BUY за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_buy_cancel_refused', {
          label: { en: 'Buy Cancel Refused', ru: 'Buy Cancel Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен BUY не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки. Ордер остался.',
            ru: 'Сколько отмен BUY не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки. Ордер остался.',
          },
        }),
        metric('kalshi_buy_dry_run', {
          label: { en: 'Buy Dry Run', ru: 'Buy Dry Run' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько действий с BUY за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
            ru: 'Сколько действий с BUY за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_backoff_active', {
          label: { en: 'Buy Backoff Active', ru: 'Buy Backoff Active' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько инструментов на паузе BUY после отказов биржи. Пауза растёт по Фибоначчи в минутах до суток, успех сбрасывает. В часе и дне — пик.',
            ru: 'Сколько инструментов на паузе BUY после отказов биржи. Пауза растёт по Фибоначчи в минутах до суток, успех сбрасывает. В часе и дне — пик.',
          },
        }),
        metric('kalshi_blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Blacklisted Entries' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько инструментов в чёрном списке до перезапуска: биржа ответила invalid_price (инструмент) или market_not_found (весь рынок).',
            ru: 'Сколько инструментов в чёрном списке до перезапуска: биржа ответила invalid_price (инструмент) или market_not_found (весь рынок).',
          },
        }),
        metric('kalshi_capital_preservation_active', {
          label: { en: 'Capital Preservation Active', ru: 'Capital Preservation Active' },
          color: MetricColor.Orange600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: '1, если баланс хотя бы одного шарда на нулевой ступени лестницы цены — покупки там заблокированы. 0 в норме. В часе и дне — пик.',
            ru: '1, если баланс хотя бы одного шарда на нулевой ступени лестницы цены — покупки там заблокированы. 0 в норме. В часе и дне — пик.',
          },
        }),
      ],
    },
    {
      id: 'buy-reasons',
      label: { en: 'Buy: Reasons', ru: 'Buy: Reasons' },
      metrics: [
        metric('kalshi_buy_blocked_no_book', {
          label: { en: 'Buy Blocked: No Book', ru: 'Buy Blocked: No Book' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: нет стакана по рынку.',
            ru: 'BUY заблокирована: нет стакана по рынку.',
          },
        }),
        metric('kalshi_buy_blocked_below_min', {
          label: { en: 'Buy Blocked: Below Min', ru: 'Buy Blocked: Below Min' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: нужный объём меньше минимального размера заявки.',
            ru: 'BUY заблокирована: нужный объём меньше минимального размера заявки.',
          },
        }),
        metric('kalshi_buy_blocked_backoff', {
          label: { en: 'Buy Blocked: Backoff', ru: 'Buy Blocked: Backoff' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: инструмент на паузе после отказа биржи (kalshi_buy_backoff_active).',
            ru: 'BUY заблокирована: инструмент на паузе после отказа биржи (kalshi_buy_backoff_active).',
          },
        }),
        metric('kalshi_buy_blocked_trading_halted', {
          label: { en: 'Buy Blocked: Trading Halted', ru: 'Buy Blocked: Trading Halted' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: торги на шарде остановлены (ответ trading_is_paused / exchange_is_paused).',
            ru: 'BUY заблокирована: торги на шарде остановлены (ответ trading_is_paused / exchange_is_paused).',
          },
        }),
        metric('kalshi_buy_blocked_stale_book', {
          label: { en: 'Buy Blocked: Stale Book', ru: 'Buy Blocked: Stale Book' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Действие с BUY заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки (ждал бюджет записи). Только у Kalshi.',
            ru: 'Действие с BUY заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки (ждал бюджет записи). Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_stream_down', {
          label: { en: 'Buy Blocked: Stream Down', ru: 'Buy Blocked: Stream Down' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY, увеличивающая риск, заблокирована: поток счёта не подключён, исполнение может пройти незамеченным. Только у Kalshi.',
            ru: 'BUY, увеличивающая риск, заблокирована: поток счёта не подключён, исполнение может пройти незамеченным. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_price_off_grid', {
          label: { en: 'Buy Blocked: Price Off Grid', ru: 'Buy Blocked: Price Off Grid' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль; событие unexpected_price_off_grid. Только у Kalshi.',
            ru: 'BUY заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль; событие unexpected_price_off_grid. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_self_cross', {
          label: { en: 'Buy Blocked: Self Cross', ru: 'Buy Blocked: Self Cross' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: пересекла бы собственный ордер на этом рынке (YES и NO — две стороны одной книги). Только у Kalshi.',
            ru: 'BUY заблокирована: пересекла бы собственный ордер на этом рынке (YES и NO — две стороны одной книги). Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_blocked_buy_limit', {
          label: { en: 'Buy Blocked: Buy Limit', ru: 'Buy Blocked: Buy Limit' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY заблокирована: висящие BUY шарда превысили бы мягкий лимит kalshi_buy_limit_usd. Только у Kalshi.',
            ru: 'BUY заблокирована: висящие BUY шарда превысили бы мягкий лимит kalshi_buy_limit_usd. Только у Kalshi.',
          },
        }),
        metric('kalshi_buy_exchange_rejected_insufficient_balance', {
          label: { en: 'Buy Rejected: Insufficient Balance', ru: 'Buy Rejected: Insufficient Balance' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько BUY биржа отклонила с insufficient_balance — жёсткий предел баланса ниже мягкого лимита. Backoff не ставится: лимит нужно снизить.',
            ru: 'Сколько BUY биржа отклонила с insufficient_balance — жёсткий предел баланса ниже мягкого лимита. Backoff не ставится: лимит нужно снизить.',
          },
        }),
        metric('kalshi_buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Buy Replace: Reprice' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Решение переставить BUY из-за цены при том же размере.',
            ru: 'Решение переставить BUY из-за цены при том же размере.',
          },
        }),
        metric('kalshi_buy_replace_size_change', {
          label: { en: 'Buy Replace: Size Change', ru: 'Buy Replace: Size Change' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Решение переставить BUY из-за нужного объёма (частичное исполнение, изменился целевой размер).',
            ru: 'Решение переставить BUY из-за нужного объёма (частичное исполнение, изменился целевой размер).',
          },
        }),
        metric('kalshi_buy_stop_no_deficit', {
          label: { en: 'Buy Stop: No Deficit', ru: 'Buy Stop: No Deficit' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Покупка не нужна: целевой размер позиции набран.',
            ru: 'Покупка не нужна: целевой размер позиции набран.',
          },
        }),
        metric('kalshi_buy_stop_market_dropped_out', {
          label: { en: 'Buy Stop: Market Dropped Out', ru: 'Buy Stop: Market Dropped Out' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'BUY снимается: инструмент с висящей BUY выпал из кандидатов. Позиция не трогается.',
            ru: 'BUY снимается: инструмент с висящей BUY выпал из кандидатов. Позиция не трогается.',
          },
        }),
        metric('kalshi_buy_stop_no_candidate', {
          label: { en: 'Buy Stop: No Candidate', ru: 'Buy Stop: No Candidate' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Покупка не рассматривается: инструмент не кандидат и BUY нет (ведётся из-за позиции или ордера).',
            ru: 'Покупка не рассматривается: инструмент не кандидат и BUY нет (ведётся из-за позиции или ордера).',
          },
        }),
        metric('kalshi_buy_stop_entry_blacklisted', {
          label: { en: 'Buy Stop: Entry Blacklisted', ru: 'Buy Stop: Entry Blacklisted' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Покупка запрещена: инструмент в чёрном списке (kalshi_blacklisted_entries).',
            ru: 'Покупка запрещена: инструмент в чёрном списке (kalshi_blacklisted_entries).',
          },
        }),
        metric('kalshi_buy_stop_queue_too_deep', {
          label: { en: 'Buy Stop: Queue Too Deep', ru: 'Buy Stop: Queue Too Deep' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Покупка снята: очередь чужих бидов перед ценой глубже лимита в USD.',
            ru: 'Покупка снята: очередь чужих бидов перед ценой глубже лимита в USD.',
          },
        }),
        metric('kalshi_buy_stop_effective_spread_too_tight', {
          label: { en: 'Buy Stop: Effective Spread Too Tight', ru: 'Buy Stop: Effective Spread Too Tight' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Покупка снята: эффективный спред по живому стакану ниже порога. Продажу не касается.',
            ru: 'Покупка снята: эффективный спред по живому стакану ниже порога. Продажу не касается.',
          },
        }),
        metric('kalshi_buy_stop_capital_preservation', {
          label: { en: 'Buy Stop: Capital Preservation', ru: 'Buy Stop: Capital Preservation' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Покупка снята: баланс шарда на нулевой ступени лестницы цены (kalshi_capital_preservation_active).',
            ru: 'Покупка снята: баланс шарда на нулевой ступени лестницы цены (kalshi_capital_preservation_active).',
          },
        }),
      ],
    },
    {
      id: 'sell',
      label: { en: 'Sell Actions', ru: 'Sell Actions' },
      metrics: [
        metric('kalshi_sell_place', {
          label: { en: 'Sell Place', ru: 'Sell Place' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот решил поставить SELL по позиции без SELL (включая ликвидацию пыли). Счётчик решений; выставленные — kalshi_sell_place_confirmed.',
            ru: 'Сколько раз за минуту бот решил поставить SELL по позиции без SELL (включая ликвидацию пыли). Счётчик решений; выставленные — kalshi_sell_place_confirmed.',
          },
        }),
        metric('kalshi_sell_dust_liquidation_attempted_shares', {
          label: {
            en: 'Sell Dust Liquidation Attempted (contracts)',
            ru: 'Sell Dust Liquidation Attempted (contracts)',
          },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Сколько контрактов за минуту бот решил продать как пыль — остаток меньше минимальной заявки, продаётся сразу (IOC). Решение входит в kalshi_sell_place.',
            ru: 'Сколько контрактов за минуту бот решил продать как пыль — остаток меньше минимальной заявки, продаётся сразу (IOC). Решение входит в kalshi_sell_place.',
          },
        }),
        metric('kalshi_sell_keep', {
          label: { en: 'Sell Keep', ru: 'Sell Keep' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот оставил висящую SELL без изменений (в том числе за глубокой очередью).',
            ru: 'Сколько раз за минуту бот оставил висящую SELL без изменений (в том числе за глубокой очередью).',
          },
        }),
        metric('kalshi_sell_replace', {
          label: { en: 'Sell Replace', ru: 'Sell Replace' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот решил переставить SELL (amend). Причины — группа Sell: Reasons.',
            ru: 'Сколько раз за минуту бот решил переставить SELL (amend). Причины — группа Sell: Reasons.',
          },
        }),
        metric('kalshi_sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Sell Blocked' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот хотел поставить или поддержать SELL, но не смог. Причины — группа Sell: Reasons.',
            ru: 'Сколько раз за минуту бот хотел поставить или поддержать SELL, но не смог. Причины — группа Sell: Reasons.',
          },
        }),
        metric('kalshi_sell_stop', {
          label: { en: 'Sell Stop', ru: 'Sell Stop' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту бот решил не продавать: позиции нет или инструмент в чёрном списке; висящая SELL снимается. Считается при каждой проверке.',
            ru: 'Сколько раз за минуту бот решил не продавать: позиции нет или инструмент в чёрном списке; висящая SELL снимается. Считается при каждой проверке.',
          },
        }),
        metric('kalshi_sell_place_confirmed', {
          label: { en: 'Sell Place Confirmed', ru: 'Sell Place Confirmed' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок и amend SELL биржа подтвердила за минуту.',
            ru: 'Сколько постановок и amend SELL биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_sell_place_rejected', {
          label: { en: 'Sell Place Rejected', ru: 'Sell Place Rejected' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend SELL биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_sell_backoff_active); invalid_price и market_not_found — чёрный список.',
            ru: 'Сколько постановок или amend SELL биржа отклонила с причиной. Обычная причина запускает backoff (kalshi_sell_backoff_active); invalid_price и market_not_found — чёрный список.',
          },
        }),
        metric('kalshi_sell_place_not_confirmed', {
          label: { en: 'Sell Place Not Confirmed', ru: 'Sell Place Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend SELL за минуту остались без ясного ответа — ордер мог встать. Рынок на паузе до подтверждения.',
            ru: 'Сколько постановок или amend SELL за минуту остались без ясного ответа — ордер мог встать. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_sell_place_refused', {
          label: { en: 'Sell Place Refused', ru: 'Sell Place Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend SELL не ушли с точным «нет»: 429 или пауза записи. Повтор в следующем проходе.',
            ru: 'Сколько постановок или amend SELL не ушли с точным «нет»: 429 или пауза записи. Повтор в следующем проходе.',
          },
        }),
        metric('kalshi_sell_place_blocked_invalid_request', {
          label: { en: 'Sell Place Blocked: Not Sent', ru: 'Sell Place Blocked: Not Sent' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько постановок или amend SELL не отправлены вовсе: остановка процесса или таймаут до отправки.',
            ru: 'Сколько постановок или amend SELL не отправлены вовсе: остановка процесса или таймаут до отправки.',
          },
        }),
        metric('kalshi_sell_cancel_confirmed', {
          label: { en: 'Sell Cancel Confirmed', ru: 'Sell Cancel Confirmed' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отдельных отмен SELL (решение stop) биржа подтвердила за минуту.',
            ru: 'Сколько отдельных отмен SELL (решение stop) биржа подтвердила за минуту.',
          },
        }),
        metric('kalshi_sell_cancel_already_gone', {
          label: { en: 'Sell Cancel Already Gone', ru: 'Sell Cancel Already Gone' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен или amend SELL нашли ордер уже исчезнувшим (исполнен или снят при закрытии рынка).',
            ru: 'Сколько отмен или amend SELL нашли ордер уже исчезнувшим (исполнен или снят при закрытии рынка).',
          },
        }),
        metric('kalshi_sell_cancel_not_confirmed', {
          label: { en: 'Sell Cancel Not Confirmed', ru: 'Sell Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен SELL за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
            ru: 'Сколько отмен SELL за минуту остались без ясного ответа — ордер мог остаться. Рынок на паузе до подтверждения.',
          },
        }),
        metric('kalshi_sell_cancel_refused', {
          label: { en: 'Sell Cancel Refused', ru: 'Sell Cancel Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько отмен SELL не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки.',
            ru: 'Сколько отмен SELL не прошли с точным «нет»: отказ биржи, 429, пауза записи или остановка до отправки.',
          },
        }),
        metric('kalshi_sell_dry_run', {
          label: { en: 'Sell Dry Run', ru: 'Sell Dry Run' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько действий с SELL за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
            ru: 'Сколько действий с SELL за минуту записаны в лог в dry run вместо отправки. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_backoff_active', {
          label: { en: 'Sell Backoff Active', ru: 'Sell Backoff Active' },
          color: MetricColor.Pink600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько инструментов на паузе SELL после отказов биржи. В часе и дне — пик.',
            ru: 'Сколько инструментов на паузе SELL после отказов биржи. В часе и дне — пик.',
          },
        }),
      ],
    },
    {
      id: 'sell-reasons',
      label: { en: 'Sell: Reasons', ru: 'Sell: Reasons' },
      metrics: [
        metric('kalshi_sell_blocked_no_book', {
          label: { en: 'Sell Blocked: No Book', ru: 'Sell Blocked: No Book' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: нет стакана по рынку.',
            ru: 'SELL заблокирована: нет стакана по рынку.',
          },
        }),
        metric('kalshi_sell_blocked_below_min', {
          label: { en: 'Sell Blocked: Below Min', ru: 'Sell Blocked: Below Min' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: объём меньше минимального размера заявки.',
            ru: 'SELL заблокирована: объём меньше минимального размера заявки.',
          },
        }),
        metric('kalshi_sell_blocked_queue_too_deep', {
          label: { en: 'Sell Blocked: Queue Too Deep', ru: 'Sell Blocked: Queue Too Deep' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Новая SELL не ставится: очередь чужих заявок перед ценой глубже лимита в USD.',
            ru: 'Новая SELL не ставится: очередь чужих заявок перед ценой глубже лимита в USD.',
          },
        }),
        metric('kalshi_sell_blocked_backoff', {
          label: { en: 'Sell Blocked: Backoff', ru: 'Sell Blocked: Backoff' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: инструмент на паузе после отказа биржи (kalshi_sell_backoff_active).',
            ru: 'SELL заблокирована: инструмент на паузе после отказа биржи (kalshi_sell_backoff_active).',
          },
        }),
        metric('kalshi_sell_blocked_trading_halted', {
          label: { en: 'Sell Blocked: Trading Halted', ru: 'Sell Blocked: Trading Halted' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: торги на шарде остановлены.',
            ru: 'SELL заблокирована: торги на шарде остановлены.',
          },
        }),
        metric('kalshi_sell_blocked_stale_book', {
          label: { en: 'Sell Blocked: Stale Book', ru: 'Sell Blocked: Stale Book' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Действие с SELL заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки. Только у Kalshi.',
            ru: 'Действие с SELL заблокировано: стакан старше BOOK_MAX_AGE к моменту отправки. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_blocked_price_off_grid', {
          label: { en: 'Sell Blocked: Price Off Grid', ru: 'Sell Blocked: Price Off Grid' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль. Только у Kalshi.',
            ru: 'SELL заблокирована: цена не на сетке цен рынка. Баг расчёта, норма — ноль. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_blocked_sell_exceeds_position', {
          label: { en: 'Sell Blocked: Exceeds Position', ru: 'Sell Blocked: Exceeds Position' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: объём больше позиции по леджеру. Норма — ноль; событие unexpected_sell_exceeds_position. Только у Kalshi.',
            ru: 'SELL заблокирована: объём больше позиции по леджеру. Норма — ноль; событие unexpected_sell_exceeds_position. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_blocked_self_cross', {
          label: { en: 'Sell Blocked: Self Cross', ru: 'Sell Blocked: Self Cross' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'SELL заблокирована: пересекла бы собственный ордер на этом рынке. Только у Kalshi.',
            ru: 'SELL заблокирована: пересекла бы собственный ордер на этом рынке. Только у Kalshi.',
          },
        }),
        metric('kalshi_sell_exchange_rejected_insufficient_balance', {
          label: { en: 'Sell Rejected: Insufficient Balance', ru: 'Sell Rejected: Insufficient Balance' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько SELL биржа отклонила с insufficient_balance. Редко, стоит разбора по логам.',
            ru: 'Сколько SELL биржа отклонила с insufficient_balance. Редко, стоит разбора по логам.',
          },
        }),
        metric('kalshi_sell_replace_reprice', {
          label: { en: 'Sell Replace: Reprice', ru: 'Sell Replace: Reprice' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Решение переставить SELL из-за цены при том же размере.',
            ru: 'Решение переставить SELL из-за цены при том же размере.',
          },
        }),
        metric('kalshi_sell_replace_expand', {
          label: { en: 'Sell Replace: Expand', ru: 'Sell Replace: Expand' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Решение переставить SELL с увеличением размера: позиция выросла.',
            ru: 'Решение переставить SELL с увеличением размера: позиция выросла.',
          },
        }),
        metric('kalshi_sell_replace_reduce', {
          label: { en: 'Sell Replace: Reduce', ru: 'Sell Replace: Reduce' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Решение переставить SELL с уменьшением размера: часть позиции уже продана.',
            ru: 'Решение переставить SELL с уменьшением размера: часть позиции уже продана.',
          },
        }),
        metric('kalshi_sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Sell Stop: No Inventory' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Продавать нечего: позиции нет. Считается при каждой проверке, значение большое и ожидаемое.',
            ru: 'Продавать нечего: позиции нет. Считается при каждой проверке, значение большое и ожидаемое.',
          },
        }),
        metric('kalshi_sell_stop_entry_blacklisted', {
          label: { en: 'Sell Stop: Entry Blacklisted', ru: 'Sell Stop: Entry Blacklisted' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Продажа запрещена: инструмент в чёрном списке. У v4 входит в sell_stop без отдельной метрики.',
            ru: 'Продажа запрещена: инструмент в чёрном списке. У v4 входит в sell_stop без отдельной метрики.',
          },
        }),
      ],
    },
    KALSHI_API_METRICS_GROUP,
    KALSHI_PROCESS_METRICS_GROUP,
  ],
};
