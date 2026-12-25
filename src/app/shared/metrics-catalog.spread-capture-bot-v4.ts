import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const SPREAD_CAPTURE_BOT_V4_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'spread-capture-bot-v4',
  groups: [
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
            en: "How many USD the bot can spend on buys: the USDC balance in the account, capped by the allowance (the smaller of the two). Buy orders are not subtracted from this amount by the bot. Updated together with the account state (on a trade, a private WS channel reconnect, at start or hourly), not continuously. The balance is read independently of positions (the bot's plans/50): a Data API failure does not freeze it. If the line freezes, check account_balance_age_s: with working reads it does not grow above the interval between updates. Grows when the bot sells positions and falls when it buys new ones.",
            ru: 'Сколько USD бот может потратить на покупки: баланс USDC на счёте, ограниченный allowance (берётся меньшее из двух). Заявки на покупку из этой суммы ботом не вычитаются. Обновляется вместе с account-state (по сделке, реконнекту приватного WS-канала, при старте или раз в час), а не непрерывно. Баланс читается независимо от позиций (plans/50 бота): сбой Data API его не замораживает. Если линия застыла — смотри account_balance_age_s: при исправном чтении он не растёт выше интервала между обновлениями. Растёт, когда бот продаёт позиции, и падает, когда покупает новые.',
          },
        }),
        metric('estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Оценка стоимости открытых позиций' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: "How many USD the bot would get if it sold all open positions right now at the bids of the last loaded books (going deeper into the book while there is size). Computed once a minute entirely from memory, without exchange requests: books come from the cache filled by the round-robin and dust-sweep passes (plans/34). The bot's own buy order is subtracted from the bids so its own demand is not mistaken for someone else's. Positions without a book or without bids are valued at zero; their share is visible in open_positions_uncovered_shares.",
            ru: 'Сколько USD получил бы бот, если бы прямо сейчас продал все открытые позиции по бидам из последних загруженных стаканов (идём вглубь стакана, пока хватает объёма). Считается раз в минуту целиком из памяти, без запросов к бирже: стаканы берутся из кэша, который пополняется при обходе round-robin и dust-sweep (plans/34). Собственная buy-заявка бота из бидов вычитается, чтобы не принимать свой спрос за чужой. Позиции без стакана или без бидов оцениваются нулём — их доля видна в open_positions_uncovered_shares.',
          },
        }),
        metric('estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Оценка стоимости счёта' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Estimated total account value in USD: free_cash plus estimated_open_positions_value. Published only once the balance is known (after the first successful account-state refresh). It is an "if everything were sold at the bids" estimate, not the market price of the positions, so it moves with the book depth.',
            ru: 'Оценка полной стоимости счёта в USD: free_cash плюс estimated_open_positions_value. Публикуется, только когда баланс уже известен (после первого успешного обновления account-state). Это оценка «если продать всё по бидам», а не рыночная цена позиций, поэтому двигается вместе с глубиной стаканов.',
          },
        }),
        metric('open_positions_no_book_count', {
          label: { en: 'Open Positions: No Book', ru: 'Открытые позиции: нет стакана' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many positions with a nonzero remainder are not valued because the cache holds no book for their token at all (usually right after start, or for a token that dropped out of the pass). Such a position contributes 0 to estimated_open_positions_value. On the stream a "no book" frame removes the cached book, so closed markets count here.',
            ru: 'Сколько позиций с ненулевым остатком не оценены, потому что в кэше нет ни одного стакана по их токену (обычно сразу после старта или у токена, выпавшего из обхода). В estimated_open_positions_value такая позиция даёт 0. В режиме потока кадр «стакана нет» удаляет стакан из кэша, закрытые рынки считаются здесь.',
          },
        }),
        metric('open_positions_empty_bid_count', {
          label: { en: 'Open Positions: Empty Bid', ru: 'Открытые позиции: пустой бид' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many positions are not valued because the cached book has no buy orders at all (after subtracting the bot's own): there is no one to sell to. Such a position contributes 0 to estimated_open_positions_value.",
            ru: 'Сколько позиций не оценены, потому что в кэшированном стакане нет ни одной заявки на покупку (с учётом вычета собственной) — продать некому. В estimated_open_positions_value такая позиция даёт 0.',
          },
        }),
        metric('open_positions_partial_depth_count', {
          label: { en: 'Open Positions: Partial Depth', ru: 'Открытые позиции: неполная глубина' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many positions are valued only partially: the bids in the book covered only part of the position size. The undervalued remainder is included in open_positions_uncovered_shares.',
            ru: 'Сколько позиций оценены только частично: бидов в стакане хватило на часть объёма позиции. Недооценённый остаток входит в open_positions_uncovered_shares.',
          },
        }),
        metric('open_positions_uncovered_shares', {
          label: { en: 'Open Positions: Uncovered Shares', ru: 'Открытые позиции: непокрытые шеры' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Total size in contracts that found no bids in the books and is valued at zero: positions without a book, with empty bids, and uncovered tails at partial depth. The larger it is, the more estimated_open_positions_value is understated.',
            ru: 'Суммарный объём в контрактах, который не нашёл бидов в стаканах и оценён нулём: позиции без стакана, с пустыми бидами и непокрытые хвосты при частичной глубине. Чем больше, тем сильнее занижена estimated_open_positions_value.',
          },
        }),
        metric('open_positions_top_level_only_value', {
          label: {
            en: 'Open Positions: Top-Level-Only Value',
            ru: 'Открытые позиции: стоимость только по верхнему уровню',
          },
          color: MetricColor.Amber600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'By how many USD estimated_open_positions_value would drop if the best buy order were removed from each position\'s book. The closer it is to the estimate itself, the more the estimate rests on one order per token and the more easily it "jumps" (the bot\'s plans/48).',
            ru: 'На сколько USD упала бы estimated_open_positions_value, если убрать лучшую заявку на покупку в стакане каждой позиции. Чем ближе к самой оценке, тем сильнее она держится на одной заявке на токен и тем легче «прыгает» (plans/48 бота).',
          },
        }),
        metric('open_positions_own_excluded_usd', {
          label: { en: 'Open Positions: Own Orders Excluded', ru: 'Открытые позиции: свои ордера исключены' },
          color: MetricColor.Amber600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: "By how many USD the estimate would be higher if the bot's own buy orders were not subtracted from the books. An upper bound on how much the bot's own order activity moves estimated_open_positions_value.",
            ru: 'На сколько USD оценка была бы выше, если бы собственные buy-заявки бота не вычитались из стаканов. Верхняя граница того, насколько сама работа бота с ордерами двигает estimated_open_positions_value.',
          },
        }),
        metric('book_ts_regress_total', {
          label: { en: 'Book Timestamp Regressions', ru: 'Откаты времени стакана' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many times per minute the exchange returned a token book with a timestamp older than the one already in the cache: a sign of a lagging exchange replica (the book went back in time). Diagnostics for jumps in estimated_open_positions_value (the bot's plans/48).",
            ru: 'Сколько раз за минуту биржа отдала стакан токена с временной меткой старше той, что уже лежала в кэше, — признак отставшей реплики биржи (стакан откатился назад). Диагностика скачков estimated_open_positions_value (plans/48 бота).',
          },
        }),
        metric('book_hash_flipflop_total', {
          label: { en: 'Book Hash Flip-Flops', ru: 'Метания хеша стакана' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times per minute a token book returned to the state it had before the previous update (A→B→A): either real quote flicker or switching between exchange replicas. If book_ts_regress_total grows at the same time, replicas are more likely.',
            ru: 'Сколько раз за минуту стакан токена вернулся к состоянию, которое был до предыдущего обновления (A→B→A): либо реальное мерцание котировок, либо переключение между репликами биржи. Если одновременно растёт book_ts_regress_total — вероятнее реплики.',
          },
        }),
        metric('collateral_balance', {
          label: { en: 'Collateral Balance', ru: 'Баланс обеспечения' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: "The USDC balance in the account as the exchange reports it, without the allowance cap (free_cash is the smaller of balance and allowance). This is what drives the CASH_PRICE_LADDER, see entry_price_ceiling_pts. Updated together with the account state, independently of reading positions (the bot's plans/50).",
            ru: 'Баланс USDC на счёте так, как его отдаёт биржа, без ограничения по allowance (free_cash — меньшее из balance и allowance). Именно он управляет лестницей CASH_PRICE_LADDER, см. entry_price_ceiling_pts. Обновляется вместе с account-state, независимо от чтения позиций (plans/50 бота).',
          },
        }),
        metric('entry_price_ceiling_pts', {
          label: { en: 'Entry Price Ceiling (pts)', ru: 'Потолок цены входа (п.)' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          description: {
            en: 'The current entry price ceiling in points: the CASH_PRICE_LADDER rung chosen by collateral_balance (moving one rung up uses the CASH_LADDER_RESUME_BUFFER_USD hysteresis). The less money, the lower the ceiling; at the zero rung it equals 0 and buys are fully blocked (see capital_preservation_active). If the ladder is not configured, it equals the flat MAX_ENTRY_BID_PTS.',
            ru: 'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER, выбранная по collateral_balance (подъём на ступень выше — с гистерезисом CASH_LADDER_RESUME_BUFFER_USD). Чем меньше денег, тем ниже потолок; на нулевой ступени он равен 0 и покупки заблокированы полностью (см. capital_preservation_active). Если лестница не настроена, равен плоскому MAX_ENTRY_BID_PTS.',
          },
        }),
        metric('cash_ladder_peak_usd', {
          label: { en: 'Cash Ladder Peak', ru: 'Максимум баланса для лестницы' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          description: {
            en: "The highest collateral_balance the bot remembers: the whole CASH_PRICE_LADDER climbs behind it, and its top rung starts CASH_LADDER_TRAIL_GAP_USD below it (but never below the floor set in the config). It grows with the balance and does not follow it down; it drops only by the amount of a withdrawal the bot has recognized, or after a manual reset. If the balance is far below it, entry_price_ceiling_pts is lowered. Empty if trailing is off (the bot's plans/60).",
            ru: 'Самый высокий collateral_balance, который помнит бот: за ним вверх едет вся лестница CASH_PRICE_LADDER, её верхняя ступень начинается на CASH_LADDER_TRAIL_GAP_USD ниже (но не ниже порога из конфига). Растёт вместе с балансом, вниз за ним не идёт; снижается только на сумму вывода, который бот распознал, или после ручного сброса. Если баланс намного ниже, entry_price_ceiling_pts снижен. Пусто — подвижная лестница выключена (plans/60 бота).',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [
        metric('reconcile_failures', {
          label: { en: 'Reconcile Failures', ru: 'Сбои сверки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute an attempt to process a round-robin chunk, a dust sweep or an account-state refresh could not start at all, because base account data (open orders, positions) or the order books failed to load. If it is not zero, the bot made no trading decisions in that attempt at all: not "decided to do nothing", but technically could not even try. The breakdown by which attempt failed is in reconcile_failures_cycle_chunk, reconcile_failures_dust_sweep_reconcile, reconcile_failures_account_state_balance and reconcile_failures_account_state_positions. This is what sets it apart from cycle_errors, where the attempts happened but some of them failed.',
            ru: 'Сколько раз за эту минуту попытка обработать round-robin чанк, dust-sweep или обновить account-state полностью не смогла начаться — потому что не получилось загрузить базовые данные со счёта (открытые ордера, позиции) или книги заявок. Если это не ноль, в соответствующей попытке бот вообще не принимал никаких торговых решений — не «решил ничего не делать», а технически не смог даже попытаться. Разбивка по тому, какая именно попытка сорвалась — в reconcile_failures_cycle_chunk, reconcile_failures_dust_sweep_reconcile, reconcile_failures_account_state_balance и reconcile_failures_account_state_positions. Этим отличается от cycle_errors, где попытки были, но часть из них не получилась.',
          },
        }),
        metric('trading_halted', {
          label: { en: 'Trading Halted', ru: 'Торговля остановлена' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Global trading stop gate: 1 if the exchange recently answered 503 or a similar error often enough for the bot to pause all new place/replace; 0 normally. While it is active, buy and sell decisions are blocked with the trading_halted reason (see buy_blocked_trading_halted/sell_blocked_trading_halted). Lifts by itself when the pause expires.',
            ru: 'Глобальный стоп-гейт торговли: 1, если биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы бот приостановил все новые place/replace — 0 в норме. Пока активен, решения по покупке и продаже блокируются с причиной trading_halted (см. buy_blocked_trading_halted/sell_blocked_trading_halted). Снимается само по себе по истечении паузы.',
          },
        }),
        metric('reconcile_failures_dust_sweep_reconcile', {
          label: { en: 'Reconcile Failures: Dust Sweep', ru: 'Сбои сверки: уборка пыли' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of reconcile_failures: how many times the hourly dust-sweep pass (liquidating leftover position dust) failed.',
            ru: 'Из reconcile_failures — сколько раз сорвалась часовая попытка часового прохода dust-sweep (ликвидация мусорных остатков позиций).',
          },
        }),
        metric('reconcile_failures_account_state_balance', {
          label: { en: 'Reconcile Failures: Account Balance', ru: 'Сбои сверки: баланс счёта' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "Part of reconcile_failures: how many times this minute the USDC balance could not be read (after the built-in retries ran out). The balance stays as it was, and the price ladder and cash floor keep the previous state; how stale it is shows in account_balance_age_s. Read independently of positions (the bot's plans/50).",
            ru: 'Из reconcile_failures — сколько раз за эту минуту не удалось прочитать баланс USDC (после исчерпания встроенных ретраев). Баланс при этом остаётся прежним, лестница цены и cash floor держат прошлое состояние; насколько он устарел — account_balance_age_s. Читается независимо от позиций (plans/50 бота).',
          },
        }),
        metric('reconcile_failures_account_state_positions', {
          label: { en: 'Reconcile Failures: Account Positions', ru: 'Сбои сверки: позиции счёта' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "Part of reconcile_failures: how many times this minute the positions (Data API) could not be read, after the retries ran out; a permanent error (for example 4xx) is not retried at all. The inventory stays as it was, so the bot does not see new buys and sells; how stale it is shows in account_positions_age_s. Positions are read whole or not at all: a partial list is not used. The balance and cash floor do not depend on this (the bot's plans/50).",
            ru: 'Из reconcile_failures — сколько раз за эту минуту не удалось прочитать позиции (Data API) — после исчерпания ретраев; постоянная ошибка (например, 4xx) не ретраится вовсе. Инвентарь остаётся прежним, а значит бот не видит новых покупок и продаж: насколько он устарел — account_positions_age_s. Позиции читаются целиком или никак: частичный список не используется. Баланс и cash floor от этого не зависят (plans/50 бота).',
          },
        }),
        metric('export_pending_snapshots', {
          label: { en: 'Export Pending Snapshots', ru: 'Снапшоты в очереди экспорта' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many minute metric snapshots, at publishing time, are not yet acknowledged (acked) by the metrics collection server and sit in the local outbox on disk. An infrastructure metric of the exporter itself, not about trading. A small stable number (usually 0–1) is normal: the snapshot was just written and is about to go. Growing without stopping means the push to the metrics backend cannot keep up or fails, and snapshots pile up on disk.',
            ru: 'Сколько минутных снепшотов метрик на момент публикации ещё не подтверждены (не acked) сервером сбора метрик и лежат в локальном outbox на диске. Инфраструктурная метрика самого экспортёра, не про торговлю. Маленькое стабильное число (обычно 0–1) — норма: снепшот только что записан и вот-вот уйдёт. Растёт без остановки — пуш на бэкенд метрик не успевает или падает, снепшоты копятся на диске.',
          },
        }),
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'A technical liveness mark: the metrics exporter automatically puts 1 into every minute snapshot, for any metric of this service, regardless of whether there was real trading activity. Confirms that the process is alive and built the snapshot for the minute; says nothing about the trading itself.',
            ru: 'Техническая отметка живости процесса — экспортёр метрик проставляет 1 в каждый минутный снепшот автоматически, для любой метрики этого сервиса, независимо от того, была ли реальная торговая активность. Подтверждает, что процесс жив и успешно сформировал снепшот за минуту; ничего не говорит о состоянии самой торговли.',
          },
        }),
        metric('gauges_stale_minutes', {
          label: { en: 'Gauges Stale (min)', ru: 'Устаревание гейджей (мин)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'A collector service metric. If no gauge was updated during a minute (for example, one round-robin pass takes longer than a minute), the last known gauge values are republished in the snapshot, and this metric shows how many minutes old they are. A normal minute does not contain it; a nonzero value means the gauges in this snapshot are not fresh. On the stream gauges are written every second, so the metric no longer appears; freshness is stream_own_books_age_s.',
            ru: 'Служебная метрика коллектора. Если за минуту ни один гейдж не обновлялся (например, один проход round-robin длится дольше минуты), в снепшот повторно публикуются последние известные значения гейджей, а эта метрика показывает, сколько минут им уже. Нормальная минута её не содержит; ненулевое значение значит, что гейджи в этом снепшоте не свежие. В режиме потока gauges пишутся каждую секунду, метрика больше не появляется; свежесть — stream_own_books_age_s.',
          },
        }),
        metric('ms_since_last_mutation', {
          label: { en: 'Time Since Last Mutation (ms)', ru: 'Время с последней мутации (мс)' },
          color: MetricColor.Amber600,
          unit: 'durationMs',
          aggregation: 'last',
          description: {
            en: 'How many milliseconds have passed since the last real order change on the exchange (a successful placement or cancel); published regardless of round-robin pass boundaries, every 10 seconds (plans/44). Replaces no_mutation_streak, which counted "cycles in a row without mutations" and stopped making sense once the cycle became variable in length. A steadily growing value (hours) means the bot has not changed anything on the exchange for a long time, however many round-robin passes completed meanwhile.',
            ru: 'Сколько миллисекунд прошло с последнего реального изменения ордера на бирже (успешное выставление или отмена) — публикуется независимо от границ round-robin прохода, раз в 10 секунд (plans/44). Замена no_mutation_streak: там считались «циклы подряд без мутаций», что перестало иметь смысл, когда цикл стал переменной по длительности величиной — устойчиво растущее значение (часы) означает, что бот давно ничего не меняет на бирже, независимо от того, сколько проходов round-robin за это время успело завершиться.',
          },
        }),
        metric('account_balance_age_s', {
          label: { en: 'Account Balance Age (s)', ru: 'Возраст баланса счёта (с)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'How many seconds have passed since the last successful USDC balance read. Written every 10 seconds whether or not the read succeeded, so a frozen balance is visible (free_cash itself just repeats the last value when its source fails). Normally no higher than the interval between account-state refreshes (on a trade, hourly by the ceiling); steady growth means the balance is not being read, and the price ladder and cash floor work from the old value.',
            ru: 'Сколько секунд прошло с последнего успешного чтения баланса USDC. Пишется раз в 10 секунд независимо от успеха чтения, поэтому замёрзший баланс виден (free_cash сам при сбое источника просто повторяет последнее значение). В норме не выше интервала между обновлениями account-state (по сделке, раз в час по потолку); устойчивый рост — баланс не читается, лестница цены и cash floor работают по старому значению.',
          },
        }),
        metric('account_positions_age_s', {
          label: { en: 'Account Positions Age (s)', ru: 'Возраст позиций счёта (с)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: "How many seconds have passed since the last successful positions read (Data API). Written every 10 seconds whether or not the read succeeded. Normally no higher than the interval between account-state refreshes; steady growth means the inventory is stale: the bot does not see new buys and sells, and portfolio valuations and redeem work from the old set. This is how it looked on 02.11.2026, when Data API v1 was shut down (the bot's plans/50).",
            ru: 'Сколько секунд прошло с последнего успешного чтения позиций (Data API). Пишется раз в 10 секунд независимо от успеха чтения. В норме не выше интервала между обновлениями account-state; устойчивый рост — инвентарь устарел: бот не видит новых покупок и продаж, оценки портфеля и redeem считаются по старому набору. Так выглядело 02.11.2026, когда Data API v1 был отключён (plans/50 бота).',
          },
        }),
      ],
    },
    {
      id: 'fetcher-stream',
      label: { en: 'Fetcher Stream', ru: 'Поток Fetcher' },
      metrics: [
        metric('stream_live', {
          label: { en: 'Stream Live', ru: 'Поток жив' },
          color: MetricColor.Green600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: '1 while the book stream from live-books-fetcher-bot is healthy: a heartbeat within 5 minutes and own books checked within 5 minutes. Absent (0) means V4 does not open or move orders and, after 5 minutes, cancels them all.',
            ru: '1, пока поток стаканов от live-books-fetcher-bot здоров: пульс не старше 5 минут и свои стаканы проверены не позже 5 минут назад. Нет метрики (0) — V4 не ставит и не двигает ордера, а через 5 минут снимает все.',
          },
        }),
        metric('stream_silent_s', {
          label: { en: 'Stream Silence (s)', ru: 'Тишина потока (с)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Seconds since the last valid heartbeat at the moment of the snapshot. Normally about one second.',
            ru: 'Секунды с последнего корректного пульса на момент снимка. Норма — около секунды.',
          },
        }),
        metric('stream_own_books_age_s', {
          label: { en: 'Own Books Age (s)', ru: 'Возраст своих стаканов (с)' },
          color: MetricColor.Red600,
          aggregation: 'last',
          description: {
            en: 'Age of the oldest successful book check over our own list (tokens with orders or shares), as the v2 heartbeat reports it. At 300 s V4 cancels all orders even if the stream is alive. Normally 10–20 s.',
            ru: 'Возраст самой старой успешной проверки стакана по своему списку (токены с ордерами или акциями), как сообщает пульс v2. На 300 с V4 снимает все ордера, даже при живом потоке. Норма — 10–20 с.',
          },
        }),
        metric('stream_tokens', {
          label: { en: 'Stream Tokens', ru: 'Токенов в потоке' },
          color: MetricColor.Violet600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens V4 currently knows from the stream: own list plus condition matches.',
            ru: 'Токены, известные V4 из потока сейчас: свой список плюс совпадения условия.',
          },
        }),
        metric('stream_candidates', {
          label: { en: 'Stream Candidates', ru: 'Кандидаты потока' },
          color: MetricColor.Violet400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens the stream currently marks as matching our condition: where V4 may hold buy orders.',
            ru: 'Токены, помеченные потоком как совпавшие с условием: где V4 может держать покупки.',
          },
        }),
        metric('stream_unknown_tokens', {
          label: { en: 'Unknown Status Tokens', ru: 'Токенов со статусом «неизвестно»' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Stream tokens whose condition status is still unknown (the fetcher has not finished a /prices circle yet). Existing buys there are kept, new ones are not placed.',
            ru: 'Токены потока, чей статус по условию ещё неизвестен (Fetcher не закончил круг /prices). Имеющиеся покупки держатся, новые не ставятся.',
          },
        }),
        metric('stream_own_tokens', {
          label: { en: 'Own List Size', ru: 'Размер своего списка' },
          color: MetricColor.Violet600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens in the own list sent to the fetcher: everything with our orders, shares or a pending confirmation.',
            ru: 'Токены своего списка, отправленного в Fetcher: всё, где у нас ордера, акции или ожидание подтверждения.',
          },
        }),
        metric('stream_reconnects', {
          label: { en: 'Stream Reconnects', ru: 'Переподключения потока' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Stream sessions that ended and were reopened this minute. A reconnect alone does not reset an outage timer.',
            ru: 'Сессии потока, закончившиеся и переоткрытые за минуту. Само переподключение не сбрасывает таймер обрыва.',
          },
        }),
        metric('stream_errors', {
          label: { en: 'Own List Push Errors', ru: 'Ошибки отправки своего списка' },
          color: MetricColor.Red500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Failed attempts this minute to send the own list to the fetcher. Repeated errors mean new positions may not get book updates.',
            ru: 'Неудачные попытки за минуту отправить свой список в Fetcher. Повторы — новые позиции могут не получать стаканы.',
          },
        }),
        metric('stream_outages', {
          label: { en: 'Stream Outages', ru: 'Обрывы потока' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Outages that reached the 5-minute limit and made V4 cancel all its orders. Counted once per outage, not per cancel round.',
            ru: 'Обрывы, дошедшие до 5-минутного лимита и заставившие V4 снять все ордера. Считается один раз на обрыв, не на раунд снятия.',
          },
        }),
        metric('order_action_fraction', {
          label: { en: 'Order Action Fraction', ru: 'Доля действий с ордерами' },
          color: MetricColor.Slate500,
          unit: 'ratio',
          aggregation: 'last',
          description: {
            en: 'ORDER_ACTION_FRACTION: the share of tokens on which V4 may place or move orders during rollout (0.01 = 1%). Cancels are not limited. Blocked actions are counted in buy_blocked_action_fraction and sell_blocked_action_fraction.',
            ru: 'ORDER_ACTION_FRACTION: доля токенов, где V4 может ставить и двигать ордера на время выкатки (0.01 = 1%). Отмены не ограничены. Заблокированные действия — buy_blocked_action_fraction и sell_blocked_action_fraction.',
          },
        }),
      ],
    },
    {
      id: 'reconcile-queue',
      label: { en: 'Reconcile Queue', ru: 'Очередь reconcile' },
      metrics: [
        metric('reconcile_tokens', {
          label: { en: 'Tokens Reconciled', ru: 'Токенов обработано' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Token reconciles finished this minute. Each stream event (a changed book, a status change, an order event) queues its token; repeated events of one token coalesce.',
            ru: 'Завершённых reconcile токенов за минуту. Каждое событие потока (новый стакан, смена статуса, событие ордера) ставит свой токен в очередь; повторы по одному токену схлопываются.',
          },
        }),
        metric('reconcile_safety_sweeps', {
          label: { en: 'Safety Sweeps', ru: 'Страховочные обходы' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Periodic full sweeps that queue every known token (every 10 minutes). Decision counters spike at these minutes; that is expected.',
            ru: 'Периодические полные обходы, ставящие в очередь все известные токены (раз в 10 минут). В эти минуты счётчики решений дают всплеск — это ожидаемо.',
          },
        }),
        metric('reconcile_queue_waiting', {
          label: { en: 'Queue Waiting', ru: 'Ждут в очереди' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Tokens waiting for a worker at the moment of the snapshot. Should stay near zero.',
            ru: 'Токены, ждущие воркера на момент снимка. Должно быть около нуля.',
          },
        }),
        metric('reconcile_workers_busy', {
          label: { en: 'Workers Busy', ru: 'Занято воркеров' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Workers reconciling a token at the moment of the snapshot.',
            ru: 'Воркеры, занятые reconcile токена на момент снимка.',
          },
        }),
        metric('reconcile_queue_wait_ms_avg', {
          label: { en: 'Queue Wait Avg (ms)', ru: 'Ожидание в очереди: средн. (мс)' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Average time a token waited in the queue before a worker took it, this minute.',
            ru: 'Среднее время ожидания токена в очереди до воркера за минуту.',
          },
        }),
        metric('reconcile_queue_wait_ms_max', {
          label: { en: 'Queue Wait Peak (ms)', ru: 'Ожидание в очереди: пик (мс)' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Longest queue wait this minute. Seconds here mean reactions to book changes lag.',
            ru: 'Самое долгое ожидание в очереди за минуту. Секунды здесь — реакция на изменения стаканов запаздывает.',
          },
        }),
        metric('reconcile_token_ms_avg', {
          label: { en: 'Token Reconcile Avg (ms)', ru: 'Reconcile токена: средн. (мс)' },
          color: MetricColor.Teal700,
          aggregation: 'avg',
          description: {
            en: 'Average time of one token reconcile this minute, exchange calls included.',
            ru: 'Среднее время reconcile одного токена за минуту, с вызовами биржи.',
          },
        }),
        metric('reconcile_token_ms_max', {
          label: { en: 'Token Reconcile Peak (ms)', ru: 'Reconcile токена: пик (мс)' },
          color: MetricColor.Teal500,
          aggregation: 'max',
          description: {
            en: 'Slowest token reconcile this minute.',
            ru: 'Самый долгий reconcile токена за минуту.',
          },
        }),
        metric('reconcile_skipped_old_book', {
          label: { en: 'Skipped: Book Older Than Action', ru: 'Пропуск: стакан старше действия' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Reconciles skipped because the book predates our last action on the token, so it cannot show our own order yet. The next book reconciles it.',
            ru: 'Reconcile пропущен: стакан старше нашего последнего действия по токену и ещё не может показать наш ордер. Следующий стакан его обработает.',
          },
        }),
      ],
    },
    {
      id: 'performance',
      label: { en: 'Performance', ru: 'Производительность' },
      metrics: [
        metric('account_state_refresh_ms', {
          label: { en: 'Account State Refresh Duration (ms)', ru: 'Длительность обновления состояния счёта (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds one full event-driven account-state refresh (balance and positions; orders come separately through WS, plans/36) from the exchange took. Written only when both sources were read. Fires on a trade, a private WS channel reconnect, at start or hourly by the ceiling, not on a fixed timer.',
            ru: 'Сколько миллисекунд заняло одно полное событийное обновление account-state (баланс и позиции; заявки идут отдельно через WS, plans/36) с биржи. Пишется только когда оба источника прочитаны. Срабатывает по сделке, реконнекту приватного WS-канала, при старте или раз в час по потолку — не по фиксированному таймеру.',
          },
        }),
        metric('dust_sweep_ms', {
          label: { en: 'Dust Sweep Duration (ms)', ru: 'Длительность уборки пыли (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds one hourly dust-sweep pass (liquidating leftover position dust) took.',
            ru: 'Сколько миллисекунд занял один часовой проход dust-sweep (ликвидация мусорных остатков позиций).',
          },
        }),
      ],
    },
    {
      id: 'event-layer',
      label: { en: 'Event Layer Health', ru: 'Здоровье слоя событий' },
      metrics: [
        metric('account_state_refresh_total', {
          label: { en: 'Account State Refreshes', ru: 'Обновления состояния счёта' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the account state (balance and positions) was fully refreshed from the exchange, with both sources read; a partial success (only one read) does not count and shows in reconcile_failures_account_state_balance / _positions. Refresh reasons: a trade, a private WS channel reconnect, process start, or the hourly ceiling.',
            ru: 'Сколько раз за эту минуту account-state (баланс и позиции) был полностью успешно обновлён с биржи — оба источника прочитаны; частичный успех (прочитан только один) не считается, его видно по reconcile_failures_account_state_balance / _positions. Причины обновления: по сделке, реконнекту приватного WS-канала, при старте процесса или по часовому потолку.',
          },
        }),
        metric('account_state_pending_confirmation_total', {
          label: { en: 'Account State Pending Confirmation', ru: 'Состояние счёта: ждёт подтверждения' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a token was paused because of an unconfirmed outcome of placing, canceling or replacing an order (no clear exchange response: a disconnect, a timeout, a bare 500). The real order state is unknown, and the bot temporarily stops touching this token in the round-robin pass. The pause lifts on a WS event about that very order or by a targeted check on the exchange (see pending_confirmation_resolved_by_check); an explicit exchange refusal (4xx, 429, 503 with a known body) does not pause. How many tokens are paused right now is pending_confirmation_tokens.',
            ru: 'Сколько раз за эту минуту токен был поставлен на паузу из-за неподтверждённого исхода постановки/отмены/замены ордера (нет внятного ответа биржи: обрыв, таймаут, голая 500) — реальное состояние заявки неизвестно, и бот временно перестаёт трогать этот токен в round-robin проходе. Пауза снимается по WS-событию именно об этом ордере либо точечной проверкой на бирже (см. pending_confirmation_resolved_by_check); явный отказ биржи (4xx, 429, 503 с известным телом) паузу не ставит. Сколько токенов на паузе прямо сейчас — pending_confirmation_tokens.',
          },
        }),
        metric('pending_confirmation_tokens', {
          label: { en: 'Tokens Pending Confirmation', ru: 'Токены ждут подтверждения' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens are frozen right now by a pause because of an unknown order outcome (see account_state_pending_confirmation_total). Normally a few; a spike to hundreds or thousands is a mass exchange failure (27.09: up to ~1000 per minute) that should clear within minutes. If the number does not fall, the pause is lifted neither by WS events nor by the targeted check.',
            ru: 'Сколько токенов прямо сейчас заморожено паузой из-за неизвестного исхода ордера (см. account_state_pending_confirmation_total). В норме единицы; всплеск до сотен и тысяч — массовый сбой биржи (27.09: до ~1000 за минуту), который должен рассосаться за минуты. Если число не падает — пауза не снимается ни WS-событиями, ни точечной проверкой.',
          },
        }),
        metric('pending_confirmation_resolved_by_check', {
          label: { en: 'Pause Resolved By Check', ru: 'Пауза снята проверкой' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many token pauses this minute were lifted by a targeted check on the exchange (a request by order ID or by token about 30 seconds after the pause), not by a WS event. Zero is normal: the WS event usually arrives first. A steadily nonzero value means WS events are getting lost.',
            ru: 'Сколько пауз токенов за эту минуту снято точечной проверкой на бирже (запрос по ID ордера или по токену примерно через 30 секунд после паузы), а не WS-событием. Ноль — норма: WS-событие обычно приходит раньше. Стабильно ненулевое значение значит, что WS-события теряются.',
          },
        }),
        metric('pending_confirmation_check_failed', {
          label: { en: 'Pause Check Failed', ru: 'Сбой проверки паузы' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many targeted checks of a paused token got no response from the exchange this minute (a read error or timeout). The pause stays, and the check repeats in ~30 seconds; during an exchange failure it grows together with pending_confirmation_tokens.',
            ru: 'Сколько точечных проверок токена на паузе за эту минуту не получили ответа от биржи (ошибка или таймаут чтения). Пауза при этом остаётся, проверка повторится через ~30 секунд; при сбое биржи растёт вместе с pending_confirmation_tokens.',
          },
        }),
        metric('order_events_unknown_status', {
          label: { en: 'Order Events: Unknown Status', ru: 'События ордеров: неизвестный статус' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many WS order events this minute arrived with a status the bot does not know (not LIVE/DELAYED, not MATCHED/INVALID and not CANCELED*). Such an event changes nothing in the order cache; the raw frame is logged (ws_order_event_unknown_status). Zero is normal.',
            ru: 'Сколько WS-событий по ордерам за эту минуту пришло со статусом, которого бот не знает (не LIVE/DELAYED, не MATCHED/INVALID и не CANCELED*). Такое событие ничего не меняет в кэше ордеров; сырой кадр пишется в лог (ws_order_event_unknown_status). Ноль — норма.',
          },
        }),
        metric('order_events_total', {
          label: { en: 'Order Events', ru: 'События ордеров' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many WS events about its own orders the bot received this minute: all of them, including unrecognized and broken ones. This stream maintains the open order cache (orders_total); on an active account it is hundreds to thousands of events per minute. The sum of order_events_applied + order_events_removed + order_events_unknown_status + order_events_parse_failed equals this metric.',
            ru: 'Сколько WS-событий по собственным ордерам бот получил за эту минуту — все, включая нераспознанные и битые. Именно этим потоком поддерживается кэш открытых ордеров (orders_total), на активном аккаунте это сотни–тысячи событий в минуту. Сумма order_events_applied + order_events_removed + order_events_unknown_status + order_events_parse_failed равна этой метрике.',
          },
        }),
        metric('order_events_applied', {
          label: { en: 'Order Events: Applied', ru: 'События ордеров: применены' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of order_events_total: how many events added or updated a live order in the cache (status LIVE/DELAYED with a nonzero remainder).',
            ru: 'Из order_events_total — сколько событий добавили или обновили живой ордер в кэше (статус LIVE/DELAYED с ненулевым остатком).',
          },
        }),
        metric('order_events_removed', {
          label: { en: 'Order Events: Removed', ru: 'События ордеров: удалены' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of order_events_total: how many events removed an order from the cache: a terminal status (filled, canceled, invalid) or a zero remainder.',
            ru: 'Из order_events_total — сколько событий убрали ордер из кэша: терминальный статус (исполнен, отменён, невалиден) либо нулевой остаток.',
          },
        }),
        metric('order_events_parse_failed', {
          label: { en: 'Order Events: Parse Failed', ru: 'События ордеров: ошибка разбора' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Part of order_events_total: how many events could not be parsed (broken JSON or no id/asset_id). Zero is normal; a nonzero value means the exchange frame format changed or frames arrive truncated.',
            ru: 'Из order_events_total — сколько событий не удалось разобрать (битый JSON или нет id/asset_id). Ноль — норма; ненулевое значение значит, что формат кадров биржи изменился или кадры приходят обрезанными.',
          },
        }),
        metric('ws_user_connected_total', {
          label: { en: 'User WS Connected', ru: 'User WS подключён' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the private user channel (own trades/orders) connected successfully, including the first connection and reconnects after a drop.',
            ru: 'Сколько раз за эту минуту приватный user-канал (свои сделки/ордера) успешно подключился — включая первый коннект и переподключения после разрыва.',
          },
        }),
        metric('ws_user_dropped_total', {
          label: { en: 'User WS Dropped', ru: 'User WS отвалился' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the private user channel dropped. Each drop by itself forces an account-state refresh on reconnect (a trade missed during the drop is not replayed); see account_state_refresh_total.',
            ru: 'Сколько раз за эту минуту приватный user-канал оборвался. Каждый разрыв сам по себе форсирует обновление account-state при переподключении (пропущенная во время разрыва сделка не реплеится) — см. account_state_refresh_total.',
          },
        }),
        metric('ws_user_terminal_trade_total', {
          label: { en: 'User WS Terminal Trades', ru: 'User WS: финальные сделки' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the private user channel sent a terminal trade event (CONFIRMED/FAILED); these events, and only these, trigger the account-state refresh. A constant zero during active trading is a reason to check the WS channel itself, not just the error logs.',
            ru: 'Сколько раз за эту минуту приватный user-канал прислал терминальное событие сделки (CONFIRMED/FAILED) — именно эти события (и только они) триггерят обновление account-state. Постоянный ноль при активной торговле — повод проверить сам WS-канал, а не только логи ошибок.',
          },
        }),
        metric('dust_sweep_batches_total', {
          label: { en: 'Dust Sweep Batches', ru: 'Пакеты уборки пыли' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute an hourly dust-sweep pass ran that found real candidates for liquidation (it does not fire at all if there are no leftovers).',
            ru: 'Сколько раз за эту минуту прошёл часовой dust-sweep проход, у которого нашлись реальные кандидаты на ликвидацию (не срабатывает вообще, если мусорных остатков нет).',
          },
        }),
        metric('dust_sweep_size', {
          label: { en: 'Dust Sweep Size', ru: 'Размер уборки пыли' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens were in the last processed dust-sweep pass: real candidates for liquidating leftovers, not the whole inventory.',
            ru: 'Сколько токенов было в последнем обработанном dust-sweep проходе — реальных кандидатов на ликвидацию мусорного остатка, не весь инвентарь.',
          },
        }),
      ],
    },
    {
      id: 'redeem',
      label: { en: 'Redeem', ru: 'Погашение' },
      metrics: [
        metric('redeem_sweep_redeemable_found', {
          label: { en: 'Redeem: Redeemable Found', ru: 'Погашение: найдено к погашению' },
          color: MetricColor.Teal700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many positions on closed (resolved) markets the last redeem pass found and tried to close through the relayer. The pass runs every few minutes; if there is nothing to close, the metric is not published.',
            ru: 'Сколько позиций на закрытых (resolved) рынках нашёл последний redeem-проход и попытался закрыть через relayer. Проход идёт раз в несколько минут; если закрывать нечего, метрика не публикуется.',
          },
        }),
        metric('redeem_sweep_redeemed_total', {
          label: { en: 'Redeem: Redeemed', ru: 'Погашение: погашено' },
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many positions the redeem pass successfully closed this minute; the money for them returned to the account.',
            ru: 'Сколько позиций redeem-проход успешно закрыл за эту минуту — деньги по ним вернулись на счёт.',
          },
        }),
        metric('redeem_sweep_failed_total', {
          label: { en: 'Redeem: Failed', ru: 'Погашение: сбой' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many positions the redeem pass failed to close this minute. The position stays and will be retried by the next pass.',
            ru: 'Сколько позиций redeem-проход не смог закрыть за эту минуту. Позиция остаётся и будет повторена следующим проходом.',
          },
        }),
        metric('redeem_sweep_fetch_failed_total', {
          label: { en: 'Redeem: Fetch Failed', ru: 'Погашение: сбой загрузки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the redeem pass could not get the position list from the Data API; nothing was closed in that pass.',
            ru: 'Сколько раз за эту минуту redeem-проход не смог получить список позиций из Data API — в этом проходе ничего не закрывалось.',
          },
        }),
        metric('redeem_sweep_ms', {
          label: { en: 'Redeem Sweep Duration (ms)', ru: 'Длительность свипа погашения (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds the last redeem pass that had positions to close took. Positions are closed strictly one at a time, so the time grows in proportion to their number.',
            ru: 'Сколько миллисекунд занял последний redeem-проход, у которого были позиции на закрытие. Позиции закрываются строго по одной, поэтому время растёт пропорционально их числу.',
          },
        }),
      ],
    },
    {
      id: 'candidates',
      label: { en: 'Candidates and Worklist', ru: 'Кандидаты и рабочий список' },
      metrics: [
        metric('sell_coverage_covered_shares', {
          label: { en: 'Sell Coverage: Covered (shares)', ru: 'Покрытие продажами: покрыто (шер)' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          description: {
            en: 'For the last full round-robin pass: how many bought contracts are actually protected by a live sell order right now (fully or partially covering the position size). Needs no book and costs no extra REST requests: computed from the already loaded order and position data. On the stream it is computed every second from the order cache and inventory.',
            ru: 'За последний полный проход round-robin обхода: сколько купленных контрактов сейчас реально защищено живой заявкой на продажу (полностью или частично покрывает объём позиции). Не требует стакана и не стоит дополнительных REST-запросов — считается по уже загруженным данным об ордерах и позициях. В режиме потока считается каждую секунду из кэша ордеров и инвентаря.',
          },
        }),
        metric('sell_coverage_uncovered_shares', {
          label: { en: 'Sell Coverage: Uncovered (shares)', ru: 'Покрытие продажами: не покрыто (шер)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'For the last full round-robin pass: how many bought contracts are NOT covered by a live sell order right now: either there is no order at all, or its size is smaller than the position. A steadily nonzero value is worth checking; usually it is a temporary state right after a buy, before the sell order is placed. On the stream it is computed every second from the order cache and inventory.',
            ru: 'За последний полный проход round-robin обхода: сколько купленных контрактов сейчас НЕ покрыто живой заявкой на продажу — либо заявки нет вообще, либо её размер меньше объёма позиции. Устойчиво ненулевое значение стоит проверить — обычно это временное состояние сразу после покупки, до того как sell-заявка выставлена. В режиме потока считается каждую секунду из кэша ордеров и инвентаря.',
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
            en: "How many orders (buy or sell) the bot currently considers open on the Polymarket exchange. This is the bot's memory, not the exchange's answer: it changes by WS events, by exact exchange responses to placement/cancel and by the targeted check; the periodic REST pass only reconciles it (see orders_audit_extra_in_cache and orders_audit_missing_in_cache). The split into buy and sell is in orders_buy and orders_sell.",
            ru: 'Сколько ордеров (заявок на покупку или продажу) бот сейчас считает открытыми на бирже Polymarket. Это память бота, а не ответ биржи: она меняется по WS-событиям, по точным ответам биржи на постановку/отмену и по точечной проверке; периодический REST-обход её только сверяет (см. orders_audit_extra_in_cache и orders_audit_missing_in_cache). Разбивка на покупку и продажу — в orders_buy и orders_sell.',
          },
        }),
        metric('orders_buy', {
          label: { en: 'Buy Orders', ru: 'Ордера на покупку' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many buy orders are open on the exchange right now. Each one is the bot's attempt to buy contracts in some market at a specific price that has not filled yet.",
            ru: 'Сколько именно заявок на покупку сейчас стоит открытыми на бирже. Каждая такая заявка — это попытка бота купить контракты на каком-то рынке по конкретной цене, которая ещё не исполнилась.',
          },
        }),
        metric('orders_sell', {
          label: { en: 'Sell Orders', ru: 'Ордера на продажу' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many sell orders are open on the exchange. On the minute chart it is the current value; on 5-minute cards, hourly and daily views it is the maximum over the period. Each such order protects a position the bot already bought: it is placed to sell what was bought when the price is right.',
            ru: 'Сколько именно заявок на продажу стоит открытыми на бирже. На минутном графике — текущее значение, на 5-минутных карточках, часовом и дневном — максимум за период. Каждая такая заявка защищает уже купленную ботом позицию — она выставлена, чтобы при подходящей цене продать то, что уже куплено.',
          },
        }),
        metric('orders_buy_shares', {
          label: { en: 'Buy Orders: Shares', ru: 'Ордера на покупку: шеры' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Total size in contracts across all open buy orders right now.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на покупку прямо сейчас.',
          },
        }),
        metric('orders_sell_shares', {
          label: { en: 'Sell Orders: Shares', ru: 'Ордера на продажу: шеры' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Total size in contracts across all open sell orders right now.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на продажу прямо сейчас.',
          },
        }),
        metric('orders_buy_unique', {
          label: { en: 'Buy Orders: Unique Markets', ru: 'Ордера на покупку: уникальные рынки' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are covered by at least one buy order right now (excluding duplicates; see orders_buy_duplicates).',
            ru: 'Сколько разных рынков сейчас покрыто хотя бы одной заявкой на покупку (без учёта дублей — см. orders_buy_duplicates).',
          },
        }),
        metric('orders_sell_unique', {
          label: { en: 'Sell Orders: Unique Markets', ru: 'Ордера на продажу: уникальные рынки' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are covered by at least one sell order right now (excluding duplicates; see orders_sell_duplicates).',
            ru: 'Сколько разных рынков сейчас покрыто хотя бы одной заявкой на продажу (без учёта дублей — см. orders_sell_duplicates).',
          },
        }),
        metric('orders_buy_duplicates', {
          label: { en: 'Buy Orders: Duplicates', ru: 'Ордера на покупку: дубликаты' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many extra buy orders beyond one per market are open right now (orders_buy minus orders_buy_unique). Not an error by itself: the duplicates are yet to be found and canceled (see duplicate_orders_canceled); this is just the current snapshot of their count.',
            ru: 'Сколько лишних заявок на покупку сверх одной на рынок сейчас стоит открытыми (orders_buy минус orders_buy_unique) — не ошибка сама по себе, дубли ещё предстоит обнаружить и отменить (см. duplicate_orders_canceled), это просто текущий снэпшот их количества.',
          },
        }),
        metric('orders_sell_duplicates', {
          label: { en: 'Sell Orders: Duplicates', ru: 'Ордера на продажу: дубликаты' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'The same as orders_buy_duplicates, but for sell orders.',
            ru: 'То же самое, что orders_buy_duplicates, но для заявок на продажу.',
          },
        }),
        metric('trade_post', {
          label: { en: 'Post Actions', ru: 'Действия выставления' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many buy or sell orders the bot actually placed on the exchange: the request was accepted by the exchange. Counts both brand-new orders and those that appeared after re-placing a resting order. This is the fact of execution, unlike the buy_place/sell_place decisions (which count intent); per side, see buy_place_confirmed and sell_place_confirmed.',
            ru: 'Сколько заявок на покупку или продажу бот реально успешно выставил на биржу — запрос принят биржей. Считает и совсем новые заявки, и те, что появились после переустановки уже стоящей заявки. Это факт выполнения, в отличие от решений buy_place/sell_place (они считают намерение); раздельно по сторонам — в buy_place_confirmed и sell_place_confirmed.',
          },
        }),
        metric('trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Действия отмены' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many orders the bot actually canceled on the exchange with a single separate cancel (a stop decision) or by canceling a sell order without placing a replacement. A completed re-placement of an order (cancel and new placement) counts as one trade_post, not as a cancel; per side, see buy_cancel_confirmed and sell_cancel_confirmed.',
            ru: 'Сколько заявок бот реально успешно отменил на бирже одной отдельной отменой (решение stop) либо отменой sell-заявки без выставления замены. Переустановка заявки (отмена и новая постановка), доведённая до конца, считается одним trade_post, а не отменой; раздельно по сторонам — в buy_cancel_confirmed и sell_cancel_confirmed.',
          },
        }),
        metric('duplicate_orders_canceled', {
          label: { en: 'Duplicate Orders Canceled', ru: 'Дубликаты ордеров отменены' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many duplicate orders (several live orders on the same side of the same market) the bot found and successfully canceled itself this minute. Zero means there were no duplicates. Duplicates as such are a sign of a race between parallel processing or an exchange API failure, not normal behavior.',
            ru: 'Сколько дублирующих ордеров (несколько живых заявок на одну и ту же сторону одного рынка) бот сам обнаружил и успешно отменил за эту минуту. Ноль — дублей не было. Само наличие дублей — признак гонки между параллельными обработками или сбоя API биржи, а не штатное поведение.',
          },
        }),
        metric('duplicate_orders_not_confirmed', {
          label: { en: 'Duplicate Orders Cancel Not Confirmed', ru: 'Отмена дубликатов не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to cancel a found duplicate order the exchange did not confirm (the request went through, but the status stayed unclear). In this case the token is paused until a WS event about this order or a targeted check on the exchange (see account_state_pending_confirmation_total): the real state is unknown, and the local cache cannot be trusted.',
            ru: 'Сколько попыток отменить обнаруженный дублирующий ордер биржа не подтвердила (запрос прошёл, но статус остался неясен). Токен в этом случае временно приостанавливается до WS-события по этому ордеру или точечной проверки на бирже (см. account_state_pending_confirmation_total) — реальное состояние неизвестно, полагаться на локальный кэш нельзя.',
          },
        }),
        metric('duplicate_orders_cancel_refused', {
          label: { en: 'Duplicate Orders Cancel Refused', ru: 'Отмена дубликатов отклонена' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to cancel a duplicate order the exchange explicitly refused (HTTP 4xx/429, 503 "cancels are disabled"), or the cancel was held by the local gate while cancels are stopped. This is a definite "no": the order stayed as it was, and the token is not paused. The duplicate will be canceled at the next opportunity.',
            ru: 'Сколько попыток отменить дублирующий ордер биржа явно отклонила (HTTP 4xx/429, 503 «cancels are disabled») либо отмена была придержана локальными воротами на время остановки отмен. Это точное «нет»: ордер остался как был, токен не паузится. Дубль будет отменён при ближайшей возможности.',
          },
        }),
        metric('duplicate_orders_already_gone', {
          label: { en: 'Duplicate Orders Already Gone', ru: 'Дубликаты уже исчезли' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many "duplicates" the exchange reported as already gone ("order can\'t be found": canceled or filled earlier). The record is simply removed from the cache: it was a stale entry in the bot\'s memory, not a real second order.',
            ru: "Сколько «дублей» биржа назвала уже несуществующими («order can't be found» — отменён или исполнен раньше). Запись просто убирается из кэша: это была устаревшая запись в памяти бота, а не реальный второй ордер.",
          },
        }),
        metric('orders_audit_extra_in_cache', {
          label: { en: 'Orders Audit: Extra In Cache', ru: 'Аудит ордеров: лишние в кэше' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Result of the last REST audit (every 4 hours and after a WS reconnect): how many orders the bot held in memory for the whole pass, while the exchange did not list them as open. The audit only reconciles and changes nothing. A steadily nonzero value means lost WS events; such an order goes away on the first cancel for it ("can\'t be found").',
            ru: "Итог последнего REST-аудита (раз в 4 часа и после реконнекта WS): сколько ордеров бот держит в памяти всё время обхода, а биржа в списке открытых их не показала. Аудит только сверяет и ничего не меняет. Устойчиво ненулевое значение — потерянные WS-события; такой ордер уйдёт при первой отмене по нему («can't be found»).",
          },
        }),
        metric('orders_audit_missing_in_cache', {
          label: { en: 'Orders Audit: Missing In Cache', ru: 'Аудит ордеров: нет в кэше' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "Result of the last REST audit: how many orders the exchange listed as open that were not in the bot's memory. Zero is normal. A nonzero value means the bot does not know about some of its orders (a lost WS event or a lost placement response); sample IDs are logged (orders_audited, missing_sample). The exchange list lags under load, so single values are no cause for alarm.",
            ru: 'Итог последнего REST-аудита: сколько ордеров биржа показала открытыми, а в памяти бота их не было. Ноль — норма. Ненулевое значение — бот не знает о части своих ордеров (потерянное WS-событие или потерянный ответ на постановку); ID-примеры пишутся в лог (orders_audited, missing_sample). Список биржи под нагрузкой отстаёт, поэтому единичные значения — не повод для тревоги.',
          },
        }),
        metric('duplicate_orders_cancel_failed', {
          label: { en: 'Duplicate Orders Cancel Failed', ru: 'Отмена дубликатов не удалась' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to cancel a found duplicate order ended with a transport error (the request went out, but there was no clear answer: a disconnect, a timeout). The token is paused until a WS event about the order or a targeted check (see account_state_pending_confirmation_total); the extra order may stay until the outcome is clear.',
            ru: 'Сколько попыток отменить обнаруженный дублирующий ордер закончились транспортной ошибкой (запрос ушёл, но внятного ответа нет: обрыв, таймаут). Токен при этом ставится на паузу до WS-события по ордеру или точечной проверки (см. account_state_pending_confirmation_total); лишняя заявка может остаться, пока исход не прояснится.',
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
            en: 'How many times this minute the bot decided to place a new buy order in a market that had no open buy order. A decision counter: counted at decision time, even if the exchange then refused (actually placed ones are buy_place_confirmed). Zero is fine if all target positions are already built or there are no suitable new markets. On the stream decisions are counted per token event; the 10-minute safety sweep (reconcile_safety_sweeps) gives a spike.',
            ru: 'Сколько раз за эту минуту бот принял решение поставить новую заявку на покупку на рынке, где открытой заявки на покупку не было. Это счётчик решений: считается в момент решения, даже если биржа потом отказала (фактически выставленные — buy_place_confirmed). Ноль — нормально, если все целевые позиции уже набраны или подходящих новых рынков нет. В режиме потока решения считаются на событие токена; страховочный обход раз в 10 минут (reconcile_safety_sweeps) даёт всплеск.',
          },
        }),
        metric('buy_keep', {
          label: { en: 'Buy Keep', ru: 'Покупка: оставить' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot, while checking a token, left a resting buy order unchanged because its price and size still fit. The same order is counted on every check (every round-robin pass), so the number depends on the universe size. A large value is a sign of market stability, not a problem.',
            ru: 'Сколько раз за эту минуту бот при проверке токена оставил стоящую заявку на покупку без изменений, потому что цена и размер всё ещё подходящие. Одна и та же заявка считается при каждой проверке (каждый проход round-robin), поэтому число зависит от размера вселенной. Большое значение — признак стабильности рынка, а не проблема.',
          },
        }),
        metric('buy_replace', {
          label: { en: 'Buy Replace', ru: 'Покупка: заменить' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot decided to cancel and re-place a resting buy order, at a new price or with a new size (details in the Buy: Reasons group). Like buy_place, it counts decisions, not completed re-placements.',
            ru: 'Сколько раз за эту минуту бот решил отменить и переставить стоящую заявку на покупку заново — по новой цене или с новым размером (подробности — в группе Buy: Reasons). Как и buy_place, считает решения, а не завершённые переустановки.',
          },
        }),
        metric('buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Покупка заблокирована' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot wanted to place or keep a buy order but could not; the specific reason is in the Buy: Reasons group. On the stream it also includes action_fraction (buy_blocked_action_fraction).',
            ru: 'Сколько раз за эту минуту бот хотел поставить или поддержать заявку на покупку, но не смог — конкретная причина в группе Buy: Reasons. В режиме потока включает и action_fraction (buy_blocked_action_fraction).',
          },
        }),
        metric('buy_stop', {
          label: { en: 'Buy Stop', ru: 'Покупка: стоп' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot decided not to buy a token and to remove its buy order, if any: the needed size is already built, the market dropped out of the candidates, the token is blacklisted, the spread collapsed, the queue is too deep, or the cash-floor guard is on. Counts decisions for each token on every check, not only real cancels. The exact reason is in the Buy: Reasons group.',
            ru: 'Сколько раз за эту минуту бот решил не покупать на токене и снять его заявку на покупку, если она есть: нужный размер уже набран, рынок выпал из кандидатов, токен в чёрном списке, спред схлопнулся, очередь слишком глубокая или включён cash-floor guard. Считает решения по каждому токену при каждой проверке, а не только реальные отмены. Точная причина — в группе Buy: Reasons.',
          },
        }),
        metric('buy_place_refused', {
          label: { en: 'Buy Place Refused', ru: 'Покупка: выставление отклонено биржей' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the exchange explicitly refused to place a buy order (HTTP 4xx/429, 503 with a known body about trading being halted): a definite "no". Nothing was placed, the token is not paused and does not go into backoff, and trading resumes right after the failure. Differs from buy_place_not_confirmed, where there is no response at all.',
            ru: 'Сколько раз биржа явно отказала в постановке заявки на покупку (HTTP 4xx/429, 503 с известным телом про остановку торгов) — точное «нет»: ничего не выставлено, токен не паузится и не уходит в backoff, торговля продолжится сразу после сбоя. Отличается от buy_place_not_confirmed, где ответа нет вовсе.',
          },
        }),
        metric('buy_place_not_confirmed', {
          label: { en: 'Buy Place Not Confirmed', ru: 'Покупка: выставление не подтверждено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times placing a buy order ended without a clear exchange response (a disconnect, a timeout, a bare 500); the order may have been accepted. The token is paused until a WS event or a targeted check on the exchange (see account_state_pending_confirmation_total).',
            ru: 'Сколько раз постановка заявки на покупку закончилась без внятного ответа биржи (обрыв, таймаут, голая 500) — ордер мог быть принят. Токен ставится на паузу до WS-события или точечной проверки на бирже (см. account_state_pending_confirmation_total).',
          },
        }),
        metric('buy_cancel_refused', {
          label: { en: 'Buy Cancel Refused', ru: 'Покупка: отмена отклонена' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the exchange explicitly refused to cancel a buy order, or the cancel was held by the local gate while "cancels are disabled". The order stayed as it was, and the token is not paused.',
            ru: 'Сколько раз биржа явно отказала в отмене заявки на покупку, либо отмена была придержана локальными воротами на время «cancels are disabled». Ордер остался как был, токен не паузится.',
          },
        }),
        metric('buy_cancel_not_confirmed', {
          label: { en: 'Buy Cancel Not Confirmed', ru: 'Покупка: отмена не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times canceling a buy order got no clear response (a disconnect, a timeout, a bare 500, the cancel not confirmed by ID); the order may still be live. The token is paused until a WS event or a targeted check on the exchange.',
            ru: 'Сколько раз отмена заявки на покупку не получила внятного ответа (обрыв, таймаут, голая 500, отмена не подтверждена по ID) — ордер мог остаться живым. Токен ставится на паузу до WS-события или точечной проверки на бирже.',
          },
        }),
        metric('buy_cancel_already_gone', {
          label: { en: 'Buy Cancel Already Gone', ru: 'Покупка: ордер уже исчез' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times, when canceling a buy order, the exchange answered "order can\'t be found": the order was already canceled or filled. The record is removed from the cache, and the replacement (if any) goes ahead.',
            ru: "Сколько раз при отмене заявки на покупку биржа ответила «order can't be found» — ордер уже отменён или исполнен. Запись убирается из кэша, а замена (если она была) ставится дальше.",
          },
        }),
        metric('buy_place_confirmed', {
          label: { en: 'Buy Place Confirmed', ru: 'Покупка: выставление подтверждено' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the exchange actually accepted this minute: a new placement or a placement after a re-placement. The fact of execution, unlike the buy_place decision.',
            ru: 'Сколько заявок на покупку биржа реально приняла за эту минуту — новая постановка или постановка после переустановки. Факт выполнения, в отличие от решения buy_place.',
          },
        }),
        metric('buy_place_rejected', {
          label: { en: 'Buy Place Rejected', ru: 'Покупка: выставление отклонено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the exchange rejected a buy order placement for a clear reason: not enough balance, a duplicate order, a tick size violation or an unknown token. Each such rejection starts a backoff for the token (buy_backoff_active), and the tick size and unknown token cases also blacklist it (blacklisted_entries). Lack of balance is separate, in buy_exchange_rejected_insufficient_balance.',
            ru: 'Сколько раз биржа отклонила постановку заявки на покупку по понятной причине: не хватило баланса, дубликат ордера, нарушение tick size или неизвестный токен. Каждый такой отказ запускает backoff для токена (buy_backoff_active), а tick size и неизвестный токен ещё и отправляют его в чёрный список (blacklisted_entries). Нехватка баланса отдельно — в buy_exchange_rejected_insufficient_balance.',
          },
        }),
        metric('buy_place_blocked_invalid_request', {
          label: {
            en: 'Buy Place Blocked: Invalid Request',
            ru: 'Покупка: выставление заблокировано — невалидный запрос',
          },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times placing a buy order failed inside the bot itself, before reaching the exchange: an invalid token ID, a price or size that cannot be brought to allowed values, or a signing error. The order was certainly not placed, and the token is not paused.',
            ru: 'Сколько раз постановка заявки на покупку упала ещё в самом боте, до обращения к бирже: некорректный token ID, цена или объём, не приводимые к допустимым значениям, или ошибка подписи. Ордер заведомо не выставлен, токен не паузится.',
          },
        }),
        metric('buy_cancel_confirmed', {
          label: { en: 'Buy Cancel Confirmed', ru: 'Покупка: отмена подтверждена' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the exchange confirmed as canceled by a separate cancel (a stop decision, including the cash-floor guard mass cancel). A cancel inside a re-placement does not count here; such a re-placement counts in buy_place_confirmed. Includes the mass cancel after a 5-minute stream outage (stream_outages).',
            ru: 'Сколько заявок на покупку биржа подтвердила отменёнными отдельной отменой (решение stop, в том числе массовая отмена cash-floor guard). Отмена внутри переустановки сюда не входит — такая переустановка считается в buy_place_confirmed. Включает массовое снятие после 5-минутного обрыва потока (stream_outages).',
          },
        }),
        metric('buy_cancel_transport_error', {
          label: { en: 'Buy Cancel Transport Error', ru: 'Покупка: транспортная ошибка отмены' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times a buy order cancel request (separate or inside a re-placement) ended with a transport error: a disconnect or a timeout with no exchange response. The order may still be live; the token is paused until a WS event or a targeted check.',
            ru: 'Сколько раз запрос отмены заявки на покупку (отдельной или внутри переустановки) закончился транспортной ошибкой — обрыв или таймаут без ответа биржи. Ордер мог остаться живым, токен ставится на паузу до WS-события или точечной проверки.',
          },
        }),
        metric('buy_backoff_active', {
          label: { en: 'Buy Backoff Active', ru: 'Бэкофф покупки активен' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are under an active backoff on the buy side right now: the bot temporarily places nothing there after exchange rejections (buy_place_rejected). Each new rejection in a row lengthens the pause along the Fibonacci sequence in minutes (up to a day); a successful placement resets the count, and the pause expires by itself.',
            ru: 'Сколько разных рынков прямо сейчас находятся под активным backoff на стороне покупки — бот временно ничего там не ставит после отказов биржи (buy_place_rejected). Каждый новый отказ подряд удлиняет паузу по ряду Фибоначчи в минутах (до суток), успешная постановка сбрасывает счёт; пауза истекает сама.',
          },
        }),
        metric('blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Записи в блэклисте' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many tokens are on the buy "blacklist" right now: the exchange answered an order for them with a tick size violation or "unknown token". A token does not leave the list until the bot restarts: buys for it (and sells too, for an invalid token) are stopped for good. A protective mechanism; a growing number means tokens the exchange does not work with are showing up among the candidates.',
            ru: 'Сколько токенов сейчас в «чёрном списке» на покупку — биржа ответила на ордер по ним нарушением tick size или «неизвестный токен». Из списка токен не выходит до перезапуска бота: для него покупки (а при invalid token — и продажи) остановлены насовсем. Защитный механизм; растущее число значит, что в кандидатах появляются токены, с которыми биржа не работает.',
          },
        }),
        metric('capital_preservation_active', {
          label: { en: 'Capital Preservation Active', ru: 'Сохранение капитала активно' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Cash-floor guard flag: 1 if the balance (collateral_balance) has dropped to the zero rung of the CASH_PRICE_LADDER, where the entry price is 0: new buys are blocked, and on every account-state refresh the bot removes all resting BUY orders. 0 normally. Moving back up a rung happens only when the balance exceeds its threshold by the CASH_LADDER_RESUME_BUFFER_USD buffer.',
            ru: 'Флаг cash-floor guard: 1, если баланс (collateral_balance) упал до нулевой ступени лестницы CASH_PRICE_LADDER, на которой цена входа равна 0, — новые покупки заблокированы, а при каждом обновлении account-state бот снимает все стоящие BUY-ордера. 0 в норме. Возврат на ступень выше — только когда баланс превысит её порог на буфер CASH_LADDER_RESUME_BUFFER_USD.',
          },
        }),
      ],
    },
    {
      id: 'buy-reasons',
      label: { en: 'Buy: Reasons', ru: 'Покупка: причины' },
      metrics: [
        metric('buy_blocked_no_book', {
          label: { en: 'Buy Blocked: No Book', ru: 'Покупка заблокирована: нет стакана' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times the bot could not place or update a buy order because there was no seller book available for the market; without it, it is unclear at what price buying is safe.',
            ru: 'Сколько раз бот не смог поставить или обновить заявку на покупку, потому что не было доступного стакана продавцов по этому рынку — без него непонятно, по какой цене безопасно покупать.',
          },
        }),
        metric('buy_blocked_below_min', {
          label: { en: 'Buy Blocked: Below Min', ru: 'Покупка заблокирована: ниже минимума' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times the bot did not place a buy order because the needed top-up size was below the minimum order size allowed by the exchange.',
            ru: 'Сколько раз бот не стал ставить заявку на покупку, потому что нужный объём докупки оказался меньше минимального размера заявки, разрешённого биржей.',
          },
        }),
        metric('buy_blocked_backoff', {
          label: { en: 'Buy Blocked: Backoff', ru: 'Покупка заблокирована: бэкофф' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute a buy order was not placed or updated because the market is under an active backoff (buy_backoff_active): the exchange recently rejected orders for it, and the bot waits instead of retrying right away.',
            ru: 'Сколько раз за эту минуту заявка на покупку не была поставлена или обновлена, потому что рынок сейчас под активным backoff (buy_backoff_active) — биржа недавно отказывала по нему, и бот выжидает вместо того, чтобы сразу пробовать снова.',
          },
        }),
        metric('buy_blocked_trading_halted', {
          label: { en: 'Buy Blocked: Trading Halted', ru: 'Покупка заблокирована: торговля остановлена' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times the bot did not place or keep a buy order because the global trading stop gate is active right now (the exchange recently answered 503 or a similar error often enough to pause new orders).',
            ru: 'Сколько раз бот не стал ставить или поддерживать заявку на покупку, потому что глобальный стоп-гейт торговли сейчас активен (биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы приостановить новые ордера).',
          },
        }),
        metric('buy_exchange_rejected_insufficient_balance', {
          label: { en: 'Buy Rejected: Insufficient Balance', ru: 'Покупка отклонена: мало средств' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the exchange rejected specifically with the insufficient_balance code: the bot tried to buy, but there was not enough free money in the balance at placement time. Frequent values here signal that the bot is aiming for more size than it can actually afford right now.',
            ru: 'Сколько buy-ордеров биржа отклонила именно с кодом insufficient_balance — бот пытался купить, но на балансе не хватило свободных денег на момент размещения. Частые значения здесь — сигнал, что бот претендует на больший объём, чем реально может себе позволить прямо сейчас.',
          },
        }),
        metric('buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Покупка: замена — переоценка' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot re-placed this minute only because the price changed: the desired position size stayed the same, there was just a better entry price.',
            ru: 'Сколько заявок на покупку бот переставил за эту минуту только из-за изменения цены — желаемый размер позиции не менялся, просто появилась более выгодная цена для входа.',
          },
        }),
        metric('buy_replace_size_change', {
          label: { en: 'Buy Replace: Size Change', ru: 'Покупка: замена — смена размера' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot re-placed this minute because the needed top-up size changed: for example, part of the order already filled, or the target position size changed, while the price stayed the same.',
            ru: 'Сколько заявок на покупку бот переставил за эту минуту из-за изменения нужного объёма докупки — например, часть заявки уже исполнилась, или целевой размер позиции изменился, а цена осталась прежней.',
          },
        }),
        metric('buy_stop_no_deficit', {
          label: { en: 'Buy Stop: No Deficit', ru: 'Покупка: стоп — нет дефицита' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot canceled this minute because the needed position size is already fully built and no more buying is required. A good, expected outcome.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что нужный размер позиции уже набран целиком — докупать больше не требуется. Это хороший, ожидаемый исход.',
          },
        }),
        metric('buy_stop_market_dropped_out', {
          label: { en: 'Buy Stop: Market Dropped Out', ru: 'Покупка: стоп — рынок выпал' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot canceled this minute because the market where the order rested stopped passing the new entry filters: for example, the spread narrowed, the volume fell or the market is no longer a stage 1 candidate. The position can no longer be grown there, although what was already bought is left alone.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что рынок, где уже стояла заявка, перестал проходить фильтры на новый вход — например, спред сузился, объём упал или рынок больше не кандидат уровня 1. Продолжать наращивать позицию там больше нельзя, хотя уже купленное при этом не трогается.',
          },
        }),
        metric('buy_stop_no_candidate', {
          label: { en: 'Buy Stop: No Candidate', ru: 'Покупка: стоп — нет кандидата' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Similar to buy_stop_market_dropped_out, but for the case when there is no buy order: the token is not a stage 1 candidate (the bot handles it only because of a position or another order), so buying it is not even considered. Counted on every check of such a token, so the scale is legacy_positions times the number of passes per minute.',
            ru: 'Похоже на buy_stop_market_dropped_out, но для случая, когда заявки на покупку нет: токен не входит в кандидаты уровня 1 (бот ведёт его только из-за позиции или чужого ордера), поэтому покупку по нему даже не рассматривают. Считается при каждой проверке такого токена, поэтому масштаб — legacy_positions, умноженное на число проходов за минуту.',
          },
        }),
        metric('buy_stop_entry_blacklisted', {
          label: { en: 'Buy Stop: Entry Blacklisted', ru: 'Покупка: стоп — вход в блэклисте' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot refused to buy a blacklisted token (blacklisted_entries): the exchange answered for it with a tick size violation or "unknown token"; a resting order is removed. Counted on every check of such a token.',
            ru: 'Сколько раз за эту минуту бот отказался покупать на токене из чёрного списка (blacklisted_entries) — биржа ответила по нему нарушением tick size или «неизвестный токен»; стоящая заявка при этом снимается. Считается при каждой проверке такого токена.',
          },
        }),
        metric('buy_stop_queue_too_deep', {
          label: { en: 'Buy Stop: Queue Too Deep', ru: 'Покупка: стоп — очередь слишком глубокая' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many buy orders the bot canceled this minute because too much of other participants' buy size already rests ahead of the good price (more than the allowed USD limit): entering at a reasonable price is not possible right now.",
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок на покупку (больше разрешённого лимита в USD) — войти по разумной цене сейчас не получится.',
          },
        }),
        metric('buy_stop_effective_spread_too_tight', {
          label: { en: 'Buy Stop: Effective Spread Too Tight', ru: 'Покупка: стоп — эффективный спред слишком узкий' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot canceled this minute because the live effective spread check (candidates_stage2_total) does not pass the threshold right now: the real spread between the buy and sell prices on the current book has collapsed. The SELL side is not affected: the bot keeps closing an already bought position regardless of the current spread.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что живая проверка эффективного спреда (candidates_stage2_total) прямо сейчас не проходит порог — реальный спред между ценой покупки и продажи на актуальном стакане схлопнулся. Сторону SELL это не касается: уже купленную позицию бот продолжает закрывать независимо от текущего спреда.',
          },
        }),
        metric('buy_stop_capital_preservation', {
          label: { en: 'Buy Stop: Capital Preservation', ru: 'Покупка: стоп — сохранение капитала' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a buy decision for a token was stopped by the cash-floor guard (capital_preservation_active): while it is on, every check of any token ends with this decision, and a resting order is removed. The value is proportional to the number of checks, not the number of canceled orders; the real cancels of the mass cleanup on account-state refresh count in buy_cancel_confirmed.',
            ru: 'Сколько раз за эту минуту решение о покупке по токену было остановлено cash-floor guard (capital_preservation_active): пока он включён, каждая проверка любого токена заканчивается этим решением, а стоящая заявка снимается. Значение пропорционально числу проверок, а не числу отменённых ордеров — реальные отмены массовой чисткой при обновлении account-state считаются в buy_cancel_confirmed.',
          },
        }),
        metric('buy_blocked_action_fraction', {
          label: { en: 'Buy Blocked: Action Fraction', ru: 'Покупка заблокирована: доля действий' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Buy places or moves skipped because the token is outside ORDER_ACTION_FRACTION during rollout. Large at 1%; that is the rollout limit, not a fault.',
            ru: 'Пропущенные постановки и перестановки покупок: токен вне ORDER_ACTION_FRACTION на время выкатки. При 1% большое значение — это лимит выкатки, не сбой.',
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
            en: 'How many times this minute the bot decided to place a sell order for a bought position that had no sell order at all (including dust liquidation). A decision counter: counted at decision time, even if the exchange then refused (actually placed ones are sell_place_confirmed). Zero is fine if all positions already have sell orders.',
            ru: 'Сколько раз за эту минуту бот принял решение поставить заявку на продажу по купленной позиции, у которой не было ни одной заявки на продажу (включая ликвидацию «пыли»). Это счётчик решений: считается в момент решения, даже если биржа потом отказала (фактически выставленные — sell_place_confirmed). Ноль — нормально, если все позиции и так уже сопровождаются заявками на продажу.',
          },
        }),
        metric('sell_dust_liquidation_attempted_shares', {
          label: { en: 'Sell Dust Liquidation Attempted (shares)', ru: 'Продажа: попытка ликвидации пыли (шер)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Total size in contracts the bot decided this minute to sell as "dust": a position remainder in a market that is no longer a candidate, so small it would not pass as a regular order, so it is sold at market right away (FAK). Such tails are found by a separate hourly dust-sweep pass (see dust_sweep_batches_total); the decision is also counted in sell_place.',
            ru: 'Суммарный объём в контрактах, который бот за эту минуту решил продать как «пыль» — остаток позиции на рынке, который больше не кандидат, настолько мал, что не пройдёт как обычная заявка, поэтому его продают сразу по рынку (FAK). Такие хвосты ищет отдельный часовой dust-sweep проход (см. dust_sweep_batches_total); решение входит и в sell_place.',
          },
        }),
        metric('sell_keep', {
          label: { en: 'Sell Keep', ru: 'Продажа: оставить' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot, while checking a token, left a resting sell order unchanged because its price and size are still optimal (or the order cannot be improved because of a too deep queue or a small remainder). The same order is counted on every check, every round-robin pass. A large number is a sign of stability: the bot does not touch orders without need.',
            ru: 'Сколько раз за эту минуту бот при проверке токена оставил стоящую заявку на продажу без изменений, потому что её цена и размер всё ещё оптимальны (или заявку нельзя улучшить из-за слишком глубокой очереди либо мелкого остатка). Одна и та же заявка считается при каждой проверке — каждом проходе round-robin. Большое число — признак стабильности: бот не дёргает заявки без нужды.',
          },
        }),
        metric('sell_replace', {
          label: { en: 'Sell Replace', ru: 'Продажа: заменить' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot decided to cancel and re-place a resting sell order, at a new price or with a different size (the detailed reason is in the Sell: Reasons group). Like sell_place, it counts decisions, not completed re-placements. Re-placing as such is normal working activity, not an error.',
            ru: 'Сколько раз за эту минуту бот решил отменить и переставить стоящую заявку на продажу заново — по новой цене или с другим размером (подробная причина — в группе Sell: Reasons). Как и sell_place, считает решения, а не завершённые переустановки. Сама переустановка — нормальная рабочая активность, а не ошибка.',
          },
        }),
        metric('sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Продажа заблокирована' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot wanted to place or keep a sell order but could not; the specific reason is in the Sell: Reasons group. On the stream it also includes action_fraction (sell_blocked_action_fraction).',
            ru: 'Сколько раз за эту минуту бот хотел поставить или поддержать заявку на продажу, но не смог — конкретная причина в группе Sell: Reasons. В режиме потока включает и action_fraction (sell_blocked_action_fraction).',
          },
        }),
        metric('sell_stop', {
          label: { en: 'Sell Stop', ru: 'Продажа: стоп' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot, while checking a token, decided not to sell because there is nothing to sell (no position) or the token is blacklisted for selling (invalid token / tick size); a resting order, if any, is removed. Counts decisions on every check of every token without a position, so the value is large and expected, not a number of canceled orders.',
            ru: 'Сколько раз за эту минуту бот при проверке токена решил не продавать, потому что продавать нечего (нет позиции) или токен в чёрном списке на продажу (invalid token / tick size); стоящая заявка, если она есть, снимается. Считает решения при каждой проверке каждого токена без позиции, поэтому значение большое и ожидаемое, а не число отменённых ордеров.',
          },
        }),
        metric('sell_place_refused', {
          label: { en: 'Sell Place Refused', ru: 'Продажа: выставление отклонено биржей' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the exchange explicitly refused to place a sell order (HTTP 4xx/429, 503 with a known body about trading being halted): a definite "no". Nothing was placed, and the token is not paused and does not go into backoff. Differs from sell_place_not_confirmed, where there is no response at all.',
            ru: 'Сколько раз биржа явно отказала в постановке заявки на продажу (HTTP 4xx/429, 503 с известным телом про остановку торгов) — точное «нет»: ничего не выставлено, токен не паузится и не уходит в backoff. Отличается от sell_place_not_confirmed, где ответа нет вовсе.',
          },
        }),
        metric('sell_place_not_confirmed', {
          label: { en: 'Sell Place Not Confirmed', ru: 'Продажа: выставление не подтверждено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times placing a sell order ended without a clear exchange response (a disconnect, a timeout, a bare 500); the order may have been accepted. The token is paused until a WS event or a targeted check on the exchange (see account_state_pending_confirmation_total).',
            ru: 'Сколько раз постановка заявки на продажу закончилась без внятного ответа биржи (обрыв, таймаут, голая 500) — ордер мог быть принят. Токен ставится на паузу до WS-события или точечной проверки на бирже (см. account_state_pending_confirmation_total).',
          },
        }),
        metric('sell_cancel_refused', {
          label: { en: 'Sell Cancel Refused', ru: 'Продажа: отмена отклонена' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the exchange explicitly refused to cancel a sell order, or the cancel was held by the local gate while "cancels are disabled". The order stayed as it was, and the token is not paused.',
            ru: 'Сколько раз биржа явно отказала в отмене заявки на продажу, либо отмена была придержана локальными воротами на время «cancels are disabled». Ордер остался как был, токен не паузится.',
          },
        }),
        metric('sell_cancel_not_confirmed', {
          label: { en: 'Sell Cancel Not Confirmed', ru: 'Продажа: отмена не подтверждена' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times canceling a sell order got no clear response (a disconnect, a timeout, a bare 500, the cancel not confirmed by ID); the order may still be live. The token is paused until a WS event or a targeted check on the exchange.',
            ru: 'Сколько раз отмена заявки на продажу не получила внятного ответа (обрыв, таймаут, голая 500, отмена не подтверждена по ID) — ордер мог остаться живым. Токен ставится на паузу до WS-события или точечной проверки на бирже.',
          },
        }),
        metric('sell_cancel_already_gone', {
          label: { en: 'Sell Cancel Already Gone', ru: 'Продажа: ордер уже исчез' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times, when canceling a sell order, the exchange answered "order can\'t be found": the order was already canceled or filled (including removed by the exchange when the market closed). The record is removed from the cache, and the replacement (if any) goes ahead.',
            ru: "Сколько раз при отмене заявки на продажу биржа ответила «order can't be found» — ордер уже отменён или исполнен (в том числе снят биржей при закрытии рынка). Запись убирается из кэша, а замена (если она была) ставится дальше.",
          },
        }),
        metric('sell_place_confirmed', {
          label: { en: 'Sell Place Confirmed', ru: 'Продажа: выставление подтверждено' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the exchange actually accepted this minute: a new placement or a placement after a re-placement. The fact of execution, unlike the sell_place decision.',
            ru: 'Сколько заявок на продажу биржа реально приняла за эту минуту — новая постановка или постановка после переустановки. Факт выполнения, в отличие от решения sell_place.',
          },
        }),
        metric('sell_place_rejected', {
          label: { en: 'Sell Place Rejected', ru: 'Продажа: выставление отклонено' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times the exchange rejected a sell order placement for a clear reason: not enough token balance, a duplicate order, a tick size violation or an unknown token. Each such rejection starts a backoff for the token (sell_backoff_active), and the tick size and unknown token cases also put it on the sell blacklist. Lack of balance is separate, in sell_exchange_rejected_insufficient_balance.',
            ru: 'Сколько раз биржа отклонила постановку заявки на продажу по понятной причине: не хватило баланса токенов, дубликат ордера, нарушение tick size или неизвестный токен. Каждый такой отказ запускает backoff для токена (sell_backoff_active), а tick size и неизвестный токен ещё и отправляют его в чёрный список на продажу. Нехватка баланса отдельно — в sell_exchange_rejected_insufficient_balance.',
          },
        }),
        metric('sell_place_blocked_invalid_request', {
          label: {
            en: 'Sell Place Blocked: Invalid Request',
            ru: 'Продажа: выставление заблокировано — невалидный запрос',
          },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times placing a sell order failed inside the bot itself, before reaching the exchange: an invalid token ID, a price or size that cannot be brought to allowed values, or a signing error. The order was certainly not placed, and the token is not paused.',
            ru: 'Сколько раз постановка заявки на продажу упала ещё в самом боте, до обращения к бирже: некорректный token ID, цена или объём, не приводимые к допустимым значениям, или ошибка подписи. Ордер заведомо не выставлен, токен не паузится.',
          },
        }),
        metric('sell_cancel_confirmed', {
          label: { en: 'Sell Cancel Confirmed', ru: 'Продажа: отмена подтверждена' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the exchange confirmed as canceled by a separate cancel (a stop decision). A cancel inside a re-placement does not count here; such a re-placement counts in sell_place_confirmed. Includes the mass cancel after a 5-minute stream outage (stream_outages).',
            ru: 'Сколько заявок на продажу биржа подтвердила отменёнными отдельной отменой (решение stop). Отмена внутри переустановки сюда не входит — такая переустановка считается в sell_place_confirmed. Включает массовое снятие после 5-минутного обрыва потока (stream_outages).',
          },
        }),
        metric('sell_cancel_transport_error', {
          label: { en: 'Sell Cancel Transport Error', ru: 'Продажа: транспортная ошибка отмены' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times a sell order cancel request (separate or inside a re-placement) ended with a transport error: a disconnect or a timeout with no exchange response. The order may still be live; the token is paused until a WS event or a targeted check.',
            ru: 'Сколько раз запрос отмены заявки на продажу (отдельной или внутри переустановки) закончился транспортной ошибкой — обрыв или таймаут без ответа биржи. Ордер мог остаться живым, токен ставится на паузу до WS-события или точечной проверки.',
          },
        }),
        metric('sell_backoff_active', {
          label: { en: 'Sell Backoff Active', ru: 'Бэкофф продажи активен' },
          color: MetricColor.Pink600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are under an active backoff on the sell side right now: the bot temporarily re-places nothing there after exchange rejections (sell_place_rejected). Each new rejection in a row lengthens the pause along the Fibonacci sequence in minutes (up to a day); a successful placement resets the count, and the pause expires by itself.',
            ru: 'Сколько разных рынков прямо сейчас находятся под активным backoff на стороне продажи — бот временно ничего там не переставляет после отказов биржи (sell_place_rejected). Каждый новый отказ подряд удлиняет паузу по ряду Фибоначчи в минутах (до суток), успешная постановка сбрасывает счёт; пауза истекает сама.',
          },
        }),
      ],
    },
    {
      id: 'sell-reasons',
      label: { en: 'Sell: Reasons', ru: 'Продажа: причины' },
      metrics: [
        metric('sell_blocked_no_book', {
          label: { en: 'Sell Blocked: No Book', ru: 'Продажа заблокирована: нет стакана' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot could not place or update a sell order because there was no buyer book available for the market; without it, it is unclear at what price selling is safe. Zero means the books for selling were fine.',
            ru: 'Сколько раз за эту минуту бот не смог поставить или обновить заявку на продажу, потому что не было доступного стакана покупателей по этому рынку — без него непонятно, по какой цене продавать безопасно. Ноль — значит со стаканами для продажи всё было в порядке.',
          },
        }),
        metric('sell_blocked_below_min', {
          label: { en: 'Sell Blocked: Below Min', ru: 'Продажа заблокирована: ниже минимума' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times the bot did not place a sell order because the size to sell was below the minimum order size allowed by the exchange. Usually concerns very small position remainders; a normal protection against an order the exchange would simply not accept.',
            ru: 'Сколько раз бот не стал ставить заявку на продажу, потому что объём, который нужно продать, оказался меньше минимального размера заявки, разрешённого биржей. Обычно касается совсем небольших остатков позиции — это нормальная защита от заявки, которую биржа просто не примет.',
          },
        }),
        metric('sell_blocked_queue_too_deep', {
          label: { en: 'Sell Blocked: Queue Too Deep', ru: 'Продажа заблокирована: очередь слишком глубокая' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: "How many times the bot did not place a new sell order because too much of other participants' size already rests ahead of the good price (more than the allowed USD limit): the sell queue is too deep, and the bot's order would sit there with almost no chance to fill at a reasonable price. If a sell order already rests, with a deep queue it stays as it is and counts in sell_keep.",
            ru: 'Сколько раз бот не стал ставить новую заявку на продажу, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок (больше разрешённого лимита в USD) — очередь на продажу слишком глубокая, и заявка бота простояла бы там почти без шансов исполниться по адекватной цене. Если заявка на продажу уже стоит, при глубокой очереди она остаётся как есть и считается в sell_keep.',
          },
        }),
        metric('sell_blocked_backoff', {
          label: { en: 'Sell Blocked: Backoff', ru: 'Продажа заблокирована: бэкофф' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times this minute a sell order was not placed or updated because the market is under an active backoff (sell_backoff_active) on this side: the exchange recently rejected orders for it, and the bot temporarily waits.',
            ru: 'Сколько раз за эту минуту заявка на продажу не была поставлена или обновлена, потому что рынок сейчас под активным backoff (sell_backoff_active) на этой стороне — биржа недавно отказывала по нему, бот временно выжидает.',
          },
        }),
        metric('sell_blocked_trading_halted', {
          label: { en: 'Sell Blocked: Trading Halted', ru: 'Продажа заблокирована: торговля остановлена' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times the bot did not place or keep a sell order because the global trading stop gate is active right now (the exchange recently answered 503 or a similar error often enough to pause new orders).',
            ru: 'Сколько раз бот не стал ставить или поддерживать заявку на продажу, потому что глобальный стоп-гейт торговли сейчас активен (биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы приостановить новые ордера).',
          },
        }),
        metric('sell_exchange_rejected_insufficient_balance', {
          label: { en: 'Sell Rejected: Insufficient Balance', ru: 'Продажа отклонена: мало средств' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the exchange rejected for lack of balance: the bot tried to sell more contracts than the exchange considers available. Each such rejection starts a backoff for the token (sell_backoff_active). A nonzero value is rare and worth checking in the logs.',
            ru: 'Сколько sell-ордеров биржа отклонила из-за нехватки баланса — бот пытался продать больше контрактов, чем биржа считает доступными. Каждый такой отказ запускает backoff токена (sell_backoff_active). Ненулевое значение редкое и стоит разбора по логам.',
          },
        }),
        metric('sell_replace_reprice', {
          label: { en: 'Sell Replace: Reprice', ru: 'Продажа: замена — переоценка' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot re-placed this minute only because the price changed: the order size stayed the same, the market just moved and a better or safer sell price appeared. V4 has no lower bound on the exit price, so repricing may push the sell price down after the market with no floor.',
            ru: 'Сколько заявок на продажу бот переставил за эту минуту только из-за изменения цены — размер заявки остался тот же, просто рынок изменился и появилась более выгодная или более безопасная цена для продажи. У V4 нет нижней границы цены выхода, поэтому репрайс может уводить цену продажи вниз вслед за рынком без ограничения снизу.',
          },
        }),
        metric('sell_replace_expand', {
          label: { en: 'Sell Replace: Expand', ru: 'Продажа: замена — расширение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot re-placed this minute with a larger size. This happens when the position grew, for example more contracts were bought, and the old sell order covered only part of the position while the new one covers more.',
            ru: 'Сколько заявок на продажу бот переставил за эту минуту, увеличив размер. Это происходит, когда позиция выросла — например, докупили ещё контрактов — и старая заявка на продажу покрывала только часть позиции, а новая покрывает больше.',
          },
        }),
        metric('sell_replace_reduce', {
          label: { en: 'Sell Replace: Reduce', ru: 'Продажа: замена — сокращение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot re-placed this minute with a smaller size. Usually it means part of the position was already sold earlier, and the order has to be adjusted to what is left.',
            ru: 'Сколько заявок на продажу бот переставил за эту минуту, уменьшив размер. Обычно это значит, что часть позиции уже была продана ранее, и заявку нужно скорректировать под то, что осталось.',
          },
        }),
        metric('sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Продажа: стоп — нет инвентаря' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot, while checking a token, decided not to sell because there is nothing to sell: there is no position in the market or it is fully sold out (a resting order, if any, is removed). Counted on every check of every token without a position, including buy candidates, so the value is large and expected. The rest of sell_stop, the tokens on the sell blacklist, has no separate metric.',
            ru: 'Сколько раз за эту минуту бот при проверке токена решил не продавать, потому что продавать нечего — позиции по рынку нет или она полностью распродана (стоящая заявка, если есть, снимается). Считается при каждой проверке каждого токена без позиции, включая кандидатов на покупку, поэтому значение большое и ожидаемое. Остальная часть sell_stop — токены из чёрного списка на продажу — отдельной метрики не имеет.',
          },
        }),
        metric('sell_blocked_action_fraction', {
          label: { en: 'Sell Blocked: Action Fraction', ru: 'Продажа заблокирована: доля действий' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Sell places or moves skipped because the token is outside ORDER_ACTION_FRACTION during rollout.',
            ru: 'Пропущенные постановки и перестановки продаж: токен вне ORDER_ACTION_FRACTION на время выкатки.',
          },
        }),
      ],
    },
    {
      id: 'removed',
      label: { en: 'Removed', ru: 'Удалённые' },
      metrics: [
        metric('export_fetch_ms', {
          label: { en: 'V3 Export Fetch Duration (ms)', ru: 'Длительность загрузки экспорта V3 (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: the step was removed together with V3 `/export`; discovery time is now in discovery_duration_ms',
            ru: 'Замены нет — шаг убран вместе с V3 `/export`, время discovery теперь в discovery_duration_ms',
          },
          description: {
            en: "How many milliseconds requesting and parsing the response of the V3 /export route took at the start of the cycle; from there V4 got the market list with prices and the set of market sides occupied by V3. Removed together with V4's move to its own local discovery.",
            ru: 'Сколько миллисекунд заняли запрос и разбор ответа роута /export у V3 в начале цикла — оттуда V4 получал список рынков с ценами и множество занятых V3 маркет-сайдов. Убрано вместе с переходом V4 на собственный локальный discovery.',
          },
        }),
        metric('v3_occupied_total', {
          label: { en: 'V3 Occupied Total', ru: 'Всего занято V3' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: the "occupied by V3" concept went away together with the V3 dependency',
            ru: 'Замены нет — понятие «занято V3» ушло вместе с V3-зависимостью',
          },
          description: {
            en: 'How many market sides were counted as occupied by V3 (per the /export snapshot); V4 did not enter them with new buys, so as not to compete with V3 on its own strategy.',
            ru: 'Сколько маркет-сайдов числились занятыми V3 (по данным снепшота /export) — туда V4 не заходил новыми покупками, чтобы не конкурировать с V3 на своей же стратегии.',
          },
        }),
        metric('dropped_v3_occupied', {
          label: { en: 'Dropped: V3 Occupied', ru: 'Отсеяно: занято V3' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'No replacement, same as above', ru: 'Замены нет, то же' },
          description: {
            en: 'How many market sides were dropped from the candidates because the market side was occupied by V3 (included in v3_occupied_total).',
            ru: 'Сколько сторон рынка было отброшено из кандидатов, потому что маркет-сайд был занят V3 (входил в v3_occupied_total).',
          },
        }),
        metric('catalog_candidates', {
          label: { en: 'Catalog Candidates', ru: 'Кандидаты каталога' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Now candidates_stage1_total', ru: 'Теперь candidates_stage1_total' },
          description: {
            en: 'How many markets (market sides) from the snapshot pass all stage 1 filters in this cycle and are considered suitable for a new buy.',
            ru: 'Сколько рынков (сторон рынка) из снэпшота в этом цикле проходят все фильтры уровня 1 и считаются подходящими для новой покупки.',
          },
        }),
        metric('dropped_no_price', {
          label: { en: 'Dropped: No Price', ru: 'Отсеяно: нет цены' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now candidates_stage1_dropped_no_price',
            ru: 'Теперь candidates_stage1_dropped_no_price',
          },
          description: {
            en: 'How many market sides were dropped because no proper buy/sell prices arrived for them.',
            ru: 'Сколько сторон рынка было отброшено, потому что по ним не пришли нормальные цены покупки/продажи.',
          },
        }),
        metric('dropped_bid_range', {
          label: { en: 'Dropped: Bid Range', ru: 'Отсеяно: диапазон бида' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now candidates_stage1_dropped_bid_range',
            ru: 'Теперь candidates_stage1_dropped_bid_range',
          },
          description: {
            en: 'How many market sides were dropped because the current buy price is outside the allowed entry range.',
            ru: 'Сколько сторон рынка было отброшено, потому что текущая цена покупки вне разрешённого диапазона входа.',
          },
        }),
        metric('dropped_spread', {
          label: { en: 'Dropped: Spread', ru: 'Отсеяно: спред' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Now candidates_stage1_dropped_spread', ru: 'Теперь candidates_stage1_dropped_spread' },
          description: {
            en: 'How many market sides were dropped because the buy/sell spread is too small for the V4 threshold.',
            ru: 'Сколько сторон рынка было отброшено, потому что спред покупки/продажи слишком маленький по порогу V4.',
          },
        }),
        metric('dropped_volume', {
          label: { en: 'Dropped: Volume', ru: 'Отсеяно: объём' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Now candidates_stage1_dropped_volume', ru: 'Теперь candidates_stage1_dropped_volume' },
          description: {
            en: 'How many market sides were dropped because their trading volume is below the minimum allowed for V4.',
            ru: 'Сколько сторон рынка было отброшено, потому что объём торгов по ним меньше минимально допустимого для V4.',
          },
        }),
        metric('dropped_days_to_end', {
          label: { en: 'Dropped: Days to End', ru: 'Отсеяно: дней до конца' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now candidates_stage1_dropped_days_to_end, but narrower: markets without a date at all are split out into a separate candidates_stage1_dropped_missing_dates',
            ru: 'Теперь candidates_stage1_dropped_days_to_end — но уже: рынки без даты вообще выделены в отдельную candidates_stage1_dropped_missing_dates',
          },
          description: {
            en: 'How many market sides were dropped because fewer than the minimum required days remain until the event ends.',
            ru: 'Сколько сторон рынка было отброшено, потому что до завершения события осталось меньше минимально нужного количества дней.',
          },
        }),
        metric('dropped_market_age', {
          label: { en: 'Dropped: Market Age', ru: 'Отсеяно: возраст рынка' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now candidates_stage1_dropped_market_age',
            ru: 'Теперь candidates_stage1_dropped_market_age',
          },
          description: {
            en: 'How many market sides were dropped because the market itself is too young, created very recently.',
            ru: 'Сколько сторон рынка было отброшено, потому что сам рынок слишком молодой, создан совсем недавно.',
          },
        }),
        metric('worklist_candidates', {
          label: { en: 'Worklist Candidates', ru: 'Кандидаты рабочего списка' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now candidates_stage2_total, with a different meaning: it used to mirror catalog_candidates, now it is the live effective spread check right now',
            ru: 'Теперь candidates_stage2_total — смысл другой: раньше зеркалило catalog_candidates, теперь live-проверка эффективного спреда прямо сейчас',
          },
          description: {
            en: 'How many markets from the current candidate list the bot actually processes in this particular trading cycle.',
            ru: 'Сколько рынков из текущего списка кандидатов бот реально обрабатывает в этом конкретном торговом цикле.',
          },
        }),
        metric('worklist_ex_candidates', {
          label: { en: 'Worklist Ex-Candidates', ru: 'Бывшие кандидаты в рабочем списке' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Now legacy_positions', ru: 'Теперь legacy_positions' },
          description: {
            en: "How many markets in the bot's current worklist are no longer in the candidate list, but the bot has an open position or an open order there.",
            ru: 'Сколько рынков в текущем рабочем списке бота больше не входят в список кандидатов, но у бота там либо открытая позиция, либо открытый ордер.',
          },
        }),
        metric('hot_batch_max_wait_fired_total', {
          label: { en: 'Hot Batch Max-Wait Fired', ru: 'Hot-batch: сработал max-wait' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'The HOT_BATCH_MAX_WAIT mechanism was removed entirely (see plans/43): the new weighted selection with aging guaranteed no starvation without a separate safety timer; since plans/44 the hot-batch trigger itself was replaced by a cyclic round-robin, so there is nothing to replace it with',
            ru: 'Механизм HOT_BATCH_MAX_WAIT убран целиком (см. plans/43) — новый взвешенный выбор со старением гарантировал отсутствие голодания без отдельного предохранителя-таймера; с plans/44 и сам hot-batch триггер заменён циклическим round-robin, заменять нечем',
          },
          description: {
            en: 'How many times this minute the HOT_BATCH_MAX_WAIT safety fired: the dirty set did not reach the full batch size in time, and what had accumulated was sent to reconcile incomplete. On an active production account it should practically never fire (see plans/31 component 2); a frequent nonzero value signals that the universe has thinned noticeably.',
            ru: 'Сколько раз за эту минуту сработал предохранитель HOT_BATCH_MAX_WAIT — dirty-set не набрал полный размер батча вовремя, и накопленное отправили на reconcile неполным. На активном боевом аккаунте практически не должно срабатывать вообще (см. plans/31 component 2); частое ненулевое значение — сигнал, что universe заметно поредел.',
          },
        }),
        metric('hot_batch_queue_depth', {
          label: { en: 'Hot Batch Queue Depth', ru: 'Глубина очереди hot-batch' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement (plans/43, plans/44): the queue of ready hot batches and its HOT_BATCH_QUEUE_CAP ceiling were removed together with the hot-batch trigger; the round-robin pass is strictly sequential',
            ru: 'Замены нет (plans/43, plans/44) — очередь готовых hot-batch и её потолок HOT_BATCH_QUEUE_CAP убраны вместе с hot-batch триггером, round-robin обход строго последовательный',
          },
          description: {
            en: 'How many ready but not yet taken hot batches were waiting in the queue before the consumer took the next one (the ceiling is HOT_BATCH_QUEUE_CAP). The consumer is strictly single-threaded (see plans/31 component 4): a steadily growing value means the WS stream fills batches faster than the bot can trade them, which is already real backpressure on receiving new messages.',
            ru: "Сколько уже готовых, но ещё не взятых в обработку hot-batch'ей стояло в очереди перед тем, как консьюмер забрал очередной (потолок — HOT_BATCH_QUEUE_CAP). Консьюмер строго однопоточный (см. plans/31 component 4) — устойчиво растущее значение означает, что WS-поток набирает батчи быстрее, чем бот успевает их отторговывать, и это уже реальный бэкпрешер на приём новых сообщений.",
          },
        }),
        metric('no_mutation_streak', {
          label: { en: 'No-Mutation Streak', ru: 'Серия без мутаций' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now ms_since_last_mutation (Pulse, plans/44): "the number of cycles without a mutation" is poorly defined once the cycle itself (a round-robin pass) has a variable, unpredictable length; the time since the last real mutation in ms does not depend on pass boundaries at all',
            ru: 'Теперь ms_since_last_mutation (Pulse, plans/44) — «число циклов без мутации» плохо определено, когда сам цикл (round-robin проход) стал переменной, непредсказуемой длины; время с последней реальной мутации в мс не зависит от границ прохода вообще',
          },
          description: {
            en: 'How many trading cycles in a row the bot made no real order changes.',
            ru: 'Сколько торговых циклов подряд бот не сделал ни одного реального изменения ордеров.',
          },
        }),
        metric('reconcile_failures_fetch_account', {
          label: { en: 'Reconcile Failures: Fetch Account', ru: 'Сбои сверки: загрузка счёта' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now reconcile_failures_account_state_balance and reconcile_failures_account_state_positions',
            ru: 'Теперь reconcile_failures_account_state_balance и reconcile_failures_account_state_positions',
          },
          description: {
            en: 'How many times the cycle failed specifically at the step of fetching the base account state from the exchange.',
            ru: 'Сколько раз цикл сорвался именно на шаге получения базового состояния счёта с биржи.',
          },
        }),
        metric('reconcile_failures_fetch_books', {
          label: { en: 'Reconcile Failures: Fetch Books', ru: 'Сбои сверки: загрузка стаканов' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now reconcile_failures_cycle_chunk (and reconcile_failures_dust_sweep_reconcile for the dust sweep)',
            ru: 'Теперь reconcile_failures_cycle_chunk (и reconcile_failures_dust_sweep_reconcile для dust-sweep)',
          },
          description: {
            en: 'How many times the cycle failed specifically at the step of loading books for the worklist.',
            ru: 'Сколько раз цикл сорвался именно на шаге загрузки стаканов по рабочему списку.',
          },
        }),
        metric('reconcile_failures_hot_batch_reconcile', {
          label: { en: 'Reconcile Failures: Hot Batch', ru: 'Сбои сверки: hot-batch' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now reconcile_failures_cycle_chunk (Pulse, plans/44): the WS market channel and the hot-batch trigger were removed entirely; market-side reconcile runs by a cyclic REST round-robin',
            ru: 'Теперь reconcile_failures_cycle_chunk (Pulse, plans/44) — WS market-канал и hot-batch триггер убраны целиком, market-side reconcile идёт по циклическому REST round-robin',
          },
          description: {
            en: 'Part of reconcile_failures: how many times processing an event-driven hot batch (loading books for the collected dirty set and the reconcile that follows) failed.',
            ru: 'Из reconcile_failures — сколько раз сорвалась попытка обработать событийный hot-batch (загрузка стаканов по набранному dirty-set и последующий reconcile).',
          },
        }),
        metric('reconcile_failures_account_state_refresh', {
          label: { en: 'Reconcile Failures: Account State', ru: 'Сбои сверки: состояние счёта' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: "Now reconcile_failures_account_state_balance and reconcile_failures_account_state_positions (Pulse, the bot's plans/50): the balance and positions are read and fail independently, and the shared counter did not say which source was broken",
            ru: 'Теперь reconcile_failures_account_state_balance и reconcile_failures_account_state_positions (Pulse, plans/50 бота) — баланс и позиции читаются и падают независимо, общий счётчик не говорил, какой из источников сломан',
          },
          description: {
            en: 'Part of reconcile_failures: how many times the event-driven account-state refresh (balance and positions together) failed, after the built-in retries ran out.',
            ru: 'Из reconcile_failures — сколько раз сорвалось событийное обновление account-state (баланс и позиции вместе) — после исчерпания встроенных ретраев.',
          },
        }),
        metric('fetch_ms', {
          label: { en: 'Fetch Duration (ms)', ru: 'Длительность загрузки (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Now account_state_refresh_ms (Performance)',
            ru: 'Теперь account_state_refresh_ms (Performance)',
          },
          description: {
            en: 'How many milliseconds fetching the base account state from the exchange took at the start of the cycle.',
            ru: 'Сколько миллисекунд заняло получение базового состояния счёта с биржи в начале цикла.',
          },
        }),
        metric('books_ms', {
          label: { en: 'Books Duration (ms)', ru: 'Длительность стаканов (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Now cycle_chunk_books_ms_avg/_max (Performance, plans/44): the same phase (time spent on REST /books), but at the scale of one round-robin chunk instead of the whole cycle',
            ru: 'Теперь cycle_chunk_books_ms_avg/_max (Performance, plans/44) — та же фаза (время на REST /books), но на масштабе одного round-robin чанка, а не всего цикла целиком',
          },
          description: {
            en: 'How many milliseconds loading books for all markets in the worklist took.',
            ru: 'Сколько миллисекунд заняла загрузка стаканов по всем рынкам из рабочего списка.',
          },
        }),
        metric('reconcile_ms', {
          label: { en: 'Reconcile Duration (ms)', ru: 'Длительность сверки (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Now cycle_chunk_reconcile_ms_avg/_max (Performance, plans/44): the same phase, at the scale of one round-robin chunk',
            ru: 'Теперь cycle_chunk_reconcile_ms_avg/_max (Performance, plans/44) — та же фаза, на масштабе одного round-robin чанка',
          },
          description: {
            en: 'How many milliseconds making and executing all trading decisions in the cycle took.',
            ru: 'Сколько миллисекунд заняло принятие и исполнение всех торговых решений в цикле.',
          },
        }),
        metric('hot_batch_ms', {
          label: { en: 'Hot Batch Duration (ms)', ru: 'Длительность hot-batch (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Now cycle_chunk_ms_avg/_max (Performance, plans/44): the WS market channel and the hot-batch trigger were removed entirely; the same metric is now at the scale of one REST round-robin chunk',
            ru: 'Теперь cycle_chunk_ms_avg/_max (Performance, plans/44) — WS market-канал и hot-batch триггер убраны целиком, та же метрика теперь на масштабе одного REST round-robin чанка',
          },
          description: {
            en: 'How many milliseconds one event-driven hot batch took, from loading books for the collected dirty set to executing all trading decisions for it.',
            ru: 'Сколько миллисекунд занял один событийный hot-batch — от загрузки стаканов по набранному dirty-set до исполнения всех торговых решений по нему.',
          },
        }),
        metric('hot_batches_total', {
          label: { en: 'Hot Batches', ru: "Hot-batch'и" },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now cycle_chunks_total (Event Layer Health, plans/44): the unit of work changed from an event-driven WS batch to a REST chunk of the cyclic pass',
            ru: 'Теперь cycle_chunks_total (Event Layer Health, plans/44) — единица работы сменилась с событийного WS-батча на REST-чанк циклического обхода',
          },
          description: {
            en: 'How many times this minute the event-driven market trigger collected a full dirty set of tokens (usually 500, see hot_batch_size) and started their reconcile.',
            ru: 'Сколько раз за эту минуту событийный market-триггер набрал полный dirty-set токенов (обычно 500, см. hot_batch_size) и запустил их reconcile.',
          },
        }),
        metric('hot_batch_size', {
          label: { en: 'Hot Batch Size', ru: 'Размер hot-batch' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now cycle_chunk_size_avg/_max (Event Layer Health, plans/44): the same meaning, but published as an avg/max per minute instead of a raw gauge per batch',
            ru: 'Теперь cycle_chunk_size_avg/_max (Event Layer Health, plans/44) — тот же смысл, но публикуется усреднённым avg/max за минуту, а не сырым гейджем на каждый батч',
          },
          description: {
            en: 'How many tokens were in the last processed hot batch. Usually equals BOOKS_CHUNK_SIZE (500).',
            ru: 'Сколько токенов было в последнем обработанном hot-batch. Обычно равно BOOKS_CHUNK_SIZE (500).',
          },
        }),
        metric('hot_batch_pending_tokens', {
          label: { en: 'Hot Batch Pending Tokens', ru: 'Hot-batch: токены в ожидании' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement (plans/44): round-robin goes through all tokens cyclically on every pass and has no weighted selection queue or waiting set',
            ru: 'Замены нет (plans/44) — round-robin обходит все токены каждый проход циклически, у него нет очереди/набора ожидания взвешенного выбора',
          },
          description: {
            en: 'How many tokens were left waiting for weighted selection right after the consumer took the next hot batch (see plans/43).',
            ru: 'Сколько токенов остались ожидать взвешенного выбора сразу после того, как консьюмер забрал очередной hot-batch (см. plans/43).',
          },
        }),
        metric('hot_batch_oldest_pending_ms', {
          label: { en: 'Hot Batch Oldest Pending (ms)', ru: 'Hot-batch: самый старый в ожидании (мс)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'No replacement, see hot_batch_pending_tokens',
            ru: 'Замены нет, см. hot_batch_pending_tokens',
          },
          description: {
            en: 'How many milliseconds the longest-waiting of the not yet selected tokens had been waiting for its turn, at the time of the last hot batch (see plans/43).',
            ru: 'Сколько миллисекунд самый долгождущий из ещё не выбранных токенов уже ждёт своей очереди, на момент последнего hot-batch (см. plans/43).',
          },
        }),
        metric('hot_batch_drawn_tickets_avg', {
          label: { en: 'Hot Batch Drawn Tickets (avg)', ru: 'Hot-batch: вытянуто тикетов (средн.)' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement (plans/44): weighted selection with tickets was removed together with the hot-batch trigger; round-robin goes through all tokens with equal priority',
            ru: 'Замены нет (plans/44) — взвешенный выбор с билетиками убран вместе с hot-batch триггером, round-robin обходит все токены с равным приоритетом',
          },
          description: {
            en: 'Average "ticket" counter (signals since the last selection) among the tokens in the last hot batch (see plans/43).',
            ru: 'Средний счётчик "билетиков" (сигналов с последнего выбора) среди токенов, попавших в последний hot-batch (см. plans/43).',
          },
        }),
        metric('hot_batch_drawn_tickets_max', {
          label: { en: 'Hot Batch Drawn Tickets (max)', ru: 'Hot-batch: вытянуто тикетов (макс.)' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'No replacement, see hot_batch_drawn_tickets_avg',
            ru: 'Замены нет, см. hot_batch_drawn_tickets_avg',
          },
          description: {
            en: 'The largest "ticket" counter among the tokens in the last hot batch (see plans/43).',
            ru: 'Наибольший счётчик "билетиков" среди токенов, попавших в последний hot-batch (см. plans/43).',
          },
        }),
        metric('ws_market_connected_total', {
          label: { en: 'Market WS Connected', ru: 'Market WS подключён' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement (plans/44): the WS market channel was removed entirely; all market-side reconcile runs by the cyclic REST round-robin pass',
            ru: 'Замены нет (plans/44) — WS market-канал убран целиком, весь market-side reconcile идёт по циклическому REST round-robin обходу',
          },
          description: {
            en: 'How many times this minute one of the market channel WS connections (order books, up to 500 tokens per connection) connected successfully.',
            ru: 'Сколько раз за эту минуту одно из WS-соединений market-канала (книги заявок, до 500 токенов на соединение) успешно подключилось.',
          },
        }),
        metric('ws_market_dropped_total', {
          label: { en: 'Market WS Dropped', ru: 'Market WS отвалился' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement, see ws_market_connected_total',
            ru: 'Замены нет, см. ws_market_connected_total',
          },
          description: {
            en: 'How many times this minute one of the market channel WS connections dropped.',
            ru: 'Сколько раз за эту минуту одно из WS-соединений market-канала оборвалось.',
          },
        }),
        metric('ws_market_universe_rebuilds_total', {
          label: { en: 'Market WS Universe Rebuilds', ru: 'Market WS: пересборки вселенной' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement, see ws_market_connected_total',
            ru: 'Замены нет, см. ws_market_connected_total',
          },
          description: {
            en: 'How many times this minute the whole pool of market WS connections was fully rebuilt because the desired token set changed.',
            ru: 'Сколько раз за эту минуту весь пул market WS-соединений был полностью пересобран из-за изменения желаемого множества токенов.',
          },
        }),
        metric('reconcile_cycles', {
          label: { en: 'Reconcile Cycles', ru: 'Циклы сверки' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'How many full cyclic round-robin passes over the whole token universe the bot completed this minute (plans/44): from one to many, depending on the universe size and how many decisions actually needed a place/replace on the exchange. A quiet, small universe gives several passes per minute; a large, active one may give less than one (see cycle_duration_ms). Before plans/44 the metric was marked as removed ("there is no cycle anymore"); with the return to a cyclic pass the concept came back, only the cycle is no longer tied to a fixed timer.',
            ru: 'Сколько полных проходов циклического round-robin обхода всей вселенной токенов бот успел завершить за эту минуту (plans/44) — от одного до многих, в зависимости от размера вселенной и того, сколько решений реально требовали место/replace на бирже. Тихая вселенная и маленький размер — несколько проходов в минуту; большая активная — может быть меньше одного (см. cycle_duration_ms). До plans/44 метрика была помечена как убранная («понятия цикла больше нет») — с возвратом на цикличный обход понятие вернулось, просто цикл теперь не привязан к фиксированному таймеру.',
          },
        }),
        metric('cycle_chunks_total', {
          label: { en: 'Cycle Chunks', ru: 'Чанки цикла' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'How many REST chunks (≤500 tokens each, see cycle_chunk_size_avg) the round-robin pass processed this minute: a direct analog of hot_batches_total from the event-driven era, but the unit of work changed from an event-driven WS batch to a chunk of the cyclic pass (plans/44). It is now a fixed number per full pass (⌈universe_size / 500⌉), not driven by market activity.',
            ru: 'Сколько REST-чанков (≤500 токенов каждый, см. cycle_chunk_size_avg) round-robin обход обработал за эту минуту — прямой аналог hot_batches_total из событийной эпохи, но единица работы сменилась с событийного WS-батча на чанк циклического обхода (plans/44): теперь считается фиксированным числом на каждый полный проход (⌈размер_вселенной / 500⌉), а не по факту рыночной активности.',
          },
        }),
        metric('cycle_chunk_size_avg', {
          label: { en: 'Cycle Chunk Size: Avg', ru: 'Размер чанка цикла: средн.' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'Average REST chunk size of the round-robin pass this minute. Usually close to BOOKS_CHUNK_SIZE (500); it is smaller for the last, "tail" chunk of the pass, when the rest of the universe does not fill a full 500 tokens.',
            ru: 'Средний размер REST-чанка round-robin обхода за эту минуту. Обычно близко к BOOKS_CHUNK_SIZE (500) — меньше бывает у последнего, «хвостового» чанка прохода, когда остаток вселенной не набирает полные 500 токенов.',
          },
        }),
        metric('cycle_chunk_size_max', {
          label: { en: 'Cycle Chunk Size: Max', ru: 'Размер чанка цикла: макс.' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'The largest REST chunk of the round-robin pass this minute; in practice almost always 500 (BOOKS_CHUNK_SIZE).',
            ru: 'Самый большой REST-чанк round-robin обхода за эту минуту — на практике почти всегда 500 (BOOKS_CHUNK_SIZE).',
          },
        }),
        metric('cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Ошибки цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: "Total error counter for this minute: every attempt to place, re-place or cancel an order that ended with an error or an exchange refusal (including no clear response), plus every failed reconcile (see reconcile_failures) and failed duplicate cancel. Zero means all attempts succeeded. The name dates from the bot's cycle era (plans/32): the metric is no longer tied to a fixed 60-second cycle and is counted as the bot works. The breakdown by outcome is in the *_refused, *_not_confirmed, *_transport_error and *_place_rejected metrics of the Buy Actions and Sell Actions groups.",
            ru: 'Общий счётчик ошибок за эту минуту: любая попытка поставить, переставить или отменить ордер, закончившаяся ошибкой или отказом биржи (в том числе без внятного ответа), плюс каждый сорвавшийся reconcile (см. reconcile_failures) и неудачная отмена дубля. Ноль — все попытки прошли успешно. Название осталось с cycle-эпохи бота (plans/32): метрика больше не привязана к фиксированному 60-секундному циклу, а считается по мере активности бота. Разбивка по исходам — в метриках *_refused, *_not_confirmed, *_transport_error и *_place_rejected групп Buy Actions и Sell Actions.',
          },
        }),
        metric('reconcile_failures_cycle_chunk', {
          label: { en: 'Reconcile Failures: Cycle Chunk', ru: 'Сбои сверки: чанк цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: "Part of reconcile_failures: how many times processing one REST chunk (≤500 tokens) of the cyclic round-robin pass over the whole universe (plans/44) failed: loading the chunk's books and the reconcile that follows. Before plans/44 it was called reconcile_failures_hot_batch_reconcile, with the same meaning (whether the reconcile failed); only the trigger changed (event-driven WS dirty set → cyclic REST pass).",
            ru: 'Из reconcile_failures — сколько раз сорвалась попытка обработать один REST-чанк (≤500 токенов) циклического round-robin обхода всей вселенной (plans/44) — загрузка стаканов по чанку и последующий reconcile. До plans/44 называлась reconcile_failures_hot_batch_reconcile — тот же смысл (сорвался ли reconcile), сменился только триггер (событийный WS dirty-set → циклический REST-обход).',
          },
        }),
        metric('cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Длительность цикла (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'How many milliseconds one full cyclic round-robin pass over the whole token universe (candidates ∪ own open orders ∪ inventory) took, from start to the last processed chunk (plans/44). Unlike the V3 cycle era, the pass length is no longer tied to a fixed timer and can vary from seconds to several minutes depending on the universe size and how many decisions actually needed a place/replace (hitting the exchange limit of 40/s). A growing value is not an incident by itself, but a useful direct measure of how stale the book for some token is right now, in the worst case.',
            ru: 'Сколько миллисекунд занял один полный проход циклического round-robin обхода всей вселенной токенов (кандидаты ∪ свои открытые ордера ∪ инвентарь), от старта до последнего обработанного чанка (plans/44). В отличие от cycle-эпохи V3, длительность прохода теперь не привязана к фиксированному таймеру и может варьироваться от секунд до нескольких минут в зависимости от размера вселенной и того, сколько решений реально потребовало place/replace (упор в биржевой лимит 40/сек) — растущее значение само по себе не авария, а полезный прямой показатель «насколько устарела книга по какому-то токену прямо сейчас в худшем случае».',
          },
        }),
        metric('cycle_chunk_ms_avg', {
          label: { en: 'Cycle Chunk Duration: Avg (ms)', ru: 'Длительность чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: "Average processing time of one REST chunk (≤500 tokens, see cycle_chunk_size_avg) of the round-robin pass this minute, from loading the books to executing the chunk's decisions (plans/44). A direct analog of hot_batch_ms from the event-driven era, but averaged in the process before publishing instead of being published as a raw gauge per chunk: there may be one chunk per minute or several dozen, depending on activity.",
            ru: 'Средняя длительность обработки одного REST-чанка (≤500 токенов, см. cycle_chunk_size_avg) round-robin обхода за эту минуту — от загрузки стаканов до исполнения решений по чанку (plans/44). Прямой аналог hot_batch_ms из событийной эпохи, но усредняется в процессе перед публикацией, а не публикуется сырым гейджем на каждый чанк — чанков в минуту может быть как один, так и несколько десятков, в зависимости от активности.',
          },
        }),
        metric('cycle_chunk_ms_max', {
          label: { en: 'Cycle Chunk Duration: Max (ms)', ru: 'Длительность чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'The longest processing of one round-robin REST chunk this minute: the worst case next to the cycle_chunk_ms_avg average.',
            ru: 'Самая долгая обработка одного REST-чанка round-robin обхода за эту минуту — худший случай рядом со средним cycle_chunk_ms_avg.',
          },
        }),
        metric('cycle_chunk_books_ms_avg', {
          label: { en: 'Cycle Chunk Books Duration: Avg (ms)', ru: 'Длительность стаканов чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'Part of cycle_chunk_ms_avg: how long the REST /books request itself (loading books) took on average while processing one chunk this minute. Together with cycle_chunk_reconcile_ms_avg it shows where the time goes: the network request to the exchange or the decision computation itself.',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем занял именно REST-запрос /books (загрузка стаканов) внутри обработки одного чанка за эту минуту. Вместе с cycle_chunk_reconcile_ms_avg показывает, на что уходит время: на сетевой запрос к бирже или на сам расчёт решений.',
          },
        }),
        metric('cycle_chunk_books_ms_max', {
          label: { en: 'Cycle Chunk Books Duration: Max (ms)', ru: 'Длительность стаканов чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'The longest REST /books request while processing one chunk this minute.',
            ru: 'Самый долгий REST-запрос /books внутри обработки одного чанка за эту минуту.',
          },
        }),
        metric('cycle_chunk_reconcile_ms_avg', {
          label: { en: 'Cycle Chunk Reconcile Duration: Avg (ms)', ru: 'Длительность сверки чанка цикла: средн. (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'Part of cycle_chunk_ms_avg: how long making and executing trading decisions (excluding loading books) for one chunk took on average this minute. Grows with real place/replace execution on the exchange (waiting in the limiter queue), not only from the computation itself.',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем заняло принятие и исполнение торговых решений (без учёта загрузки стаканов) по одному чанку за эту минуту. Растёт при реальном исполнении place/replace на бирже (ожидание в очереди лимитера), не только от самого расчёта.',
          },
        }),
        metric('cycle_chunk_reconcile_ms_max', {
          label: { en: 'Cycle Chunk Reconcile Duration: Max (ms)', ru: 'Длительность сверки чанка цикла: макс. (мс)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'No replacement: the round-robin /books pass is gone; reconcile runs per stream event, see the Reconcile Queue group',
            ru: 'Замены нет: проход /books по кругу убран, reconcile идёт по событиям потока, см. группу «Очередь reconcile»',
          },
          description: {
            en: 'The longest decision execution for one chunk this minute.',
            ru: 'Самое долгое исполнение решений по одному чанку за эту минуту.',
          },
        }),
        metric('catalog_markets_total', {
          label: { en: 'Catalog Markets Total', ru: 'Всего рынков в каталоге' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many markets made it into the last successfully published local V4 catalog, already after dropping markets that "look like sports or dates" (discovery_dropped_date_like), but before the candidate filters (spread, volume, bid range and so on; see the Candidates and Worklist group). Updated only about every 30 minutes, together with the rest of the discovery cycle of the external Live Books Fetcher service.',
            ru: 'Сколько всего рынков попало в последний успешно опубликованный локальный каталог V4 — уже после отсева «похоже на спорт/дату» рынков (discovery_dropped_date_like), но ещё до фильтров кандидатов (спред, объём, диапазон бида и т.д. — см. группу Candidates and Worklist). Обновляется только раз в ~30 минут, вместе с остальным discovery-циклом внешнего Live Books Fetcher-сервиса.',
          },
        }),
        metric('discovery_dropped_date_like', {
          label: { en: 'Discovery Dropped: Date-Like', ru: 'Отброшено discovery: похожие на дату' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many markets in this discovery cycle were thrown out by the "looks like a daily sports or dated market" heuristic (by the event or market slug and the question text); such markets never get into the local V4 catalog (catalog_markets_total), even before the candidate price filters are applied.',
            ru: 'Сколько рынков в этом discovery-цикле выброшено эвристикой «похоже на ежедневный спортивный/датированный рынок» (по слагу события/рынка и тексту вопроса) — такие рынки вообще не попадают в локальный каталог V4 (catalog_markets_total), ещё до применения ценовых фильтров кандидатов.',
          },
        }),
        metric('discovery_duration_ms', {
          label: { en: 'Discovery Duration (ms)', ru: 'Длительность discovery (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many milliseconds the whole discovery cycle took, from requesting Gamma events to publishing the new catalog snapshot. Runs about every 30 minutes, independently of the reconcile cycle. If it grows, check discovery_gamma_ms/discovery_collect_ms/discovery_prices_ms/discovery_merge_ms separately to see which step slowed down.',
            ru: 'Сколько миллисекунд занял весь discovery-цикл целиком — от запроса Gamma-событий до публикации нового снепшота каталога. Выполняется раз в ~30 минут, независимо от reconcile-цикла. Если растёт, смотри discovery_gamma_ms/discovery_collect_ms/discovery_prices_ms/discovery_merge_ms по отдельности, чтобы понять, какой шаг замедлился.',
          },
        }),
        metric('discovery_gamma_ms', {
          label: { en: 'Discovery Gamma Duration (ms)', ru: 'Длительность discovery Gamma (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many milliseconds loading all active events from the Gamma API took in this discovery cycle. Usually the heaviest step, most often dominating discovery_duration_ms.',
            ru: 'Сколько миллисекунд заняла загрузка всех активных событий с Gamma API в этом discovery-цикле — обычно самый тяжёлый шаг, чаще всего доминирует в discovery_duration_ms.',
          },
        }),
        metric('discovery_collect_ms', {
          label: { en: 'Discovery Collect Duration (ms)', ru: 'Длительность сбора discovery (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many milliseconds parsing the received Gamma events and building the market list (including dropping date-like sports markets) took in this discovery cycle.',
            ru: 'Сколько миллисекунд заняли разбор полученных Gamma-событий и построение списка рынков (включая отсев date-like спортивных рынков) в этом discovery-цикле.',
          },
        }),
        metric('discovery_prices_ms', {
          label: { en: 'Discovery Prices Duration (ms)', ru: 'Длительность цен discovery (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many milliseconds the first full quote pass (parallel batched price requests for all tokens of the new catalog) took in this discovery cycle of the Live Books Fetcher.',
            ru: 'Сколько миллисекунд занял первый полный проход котировок (параллельные price-запросы батчами по всем токенам нового каталога) в этом discovery-цикле Live Books Fetcher-а.',
          },
        }),
        metric('discovery_merge_ms', {
          label: { en: 'Discovery Merge Duration (ms)', ru: 'Длительность слияния discovery (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many milliseconds merging the received bid/ask prices with the market rows before publishing the new catalog snapshot took: the last step of the discovery cycle.',
            ru: 'Сколько миллисекунд заняло слияние полученных цен bid/ask с рядами рынков перед публикацией нового снепшота каталога — последний шаг discovery-цикла.',
          },
        }),
        metric('discovery_errors', {
          label: { en: 'Discovery Errors', ru: 'Ошибки discovery' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Discovery moved to live-books-fetcher-bot (Discovery group there)',
            ru: 'Discovery переехал в live-books-fetcher-bot (группа Discovery там)',
          },
          description: {
            en: 'How many new Live Books Fetcher discovery cycle failures happened since the previous candidate update: Gamma unavailable, the catalog could not be saved, or the first quote pass over the new catalog failed. This is a failure counter, not a streak. On a failure, trading continues from the last successful catalog; zero means discovery works fine.',
            ru: 'Сколько новых сбоев discovery-цикла Live Books Fetcher-а произошло с прошлого обновления кандидатов: Gamma недоступна, не удалось сохранить каталог или первый проход котировок по новому каталогу сорвался. Это счётчик сбоев, а не серия подряд. При сбое торговля продолжается по последнему успешному каталогу — ноль означает, что discovery работает исправно.',
          },
        }),
        metric('candidate_source_remote', {
          label: { en: 'Candidate Source: Remote', ru: 'Источник кандидатов: удалённый' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'A mode flag: 1 if the bot takes candidates from the external Live Books Fetcher service (a candidates address is set), 0 if it computes them with local discovery. Always 1 in production.',
            ru: 'Флаг режима: 1, если бот берёт кандидатов у внешнего Live Books Fetcher-сервиса (задан адрес кандидатов), и 0, если считает их локальным discovery. На боевом всегда 1.',
          },
        }),
        metric('candidate_feed_refresh_ms', {
          label: { en: 'Candidate Feed Refresh (ms)', ru: 'Обновление ленты кандидатов (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'How many milliseconds the last update of the candidate list from the Live Books Fetcher took: the HTTP request and parsing the response. Updates run about every 30 minutes.',
            ru: 'Сколько миллисекунд заняло последнее обновление списка кандидатов от Live Books Fetcher-а — HTTP-запрос и разбор ответа. Обновление идёт раз в ~30 минут.',
          },
        }),
        metric('candidate_feed_generation', {
          label: { en: 'Candidate Feed Generation', ru: 'Поколение ленты кандидатов' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'The generation number of the Live Books Fetcher snapshot the current candidate list was built from. Changes when the fetcher gives the bot a new selection; stays the same on "not modified" responses.',
            ru: 'Номер поколения (generation) снепшота Live Books Fetcher-а, по которому собран текущий список кандидатов. Меняется, когда fetcher отдаёт боту новый отбор; при ответах «не изменилось» остаётся прежним.',
          },
        }),
        metric('candidate_feed_age_ms', {
          label: { en: 'Candidate Feed Age (ms)', ru: 'Возраст ленты кандидатов (мс)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'Age of the current candidate snapshot at update time: how many milliseconds have passed since the fetcher published it. On "not modified" responses it grows with time; a high value means the fetcher has not published a new selection for a long time and the bot trades on a stale one.',
            ru: 'Возраст текущего снепшота кандидатов на момент обновления: сколько миллисекунд прошло с его публикации fetcher-ом. При ответах «не изменилось» растёт вместе со временем — высокое значение значит, что fetcher давно не публиковал новый отбор и бот торгует по устаревшему.',
          },
        }),
        metric('candidate_feed_tokens', {
          label: { en: 'Candidate Feed Tokens', ru: 'Токены ленты кандидатов' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'How many tokens (market sides) are in the candidate list the bot received from the Live Books Fetcher. Expected to match candidates_stage1_total (the same selection, counted by tokens actually received); a mismatch would indicate an out-of-sync fetcher response.',
            ru: 'Сколько токенов (сторон рынков) в списке кандидатов, который бот получил от Live Books Fetcher-а. Ожидаемо совпадает с candidates_stage1_total (тот же отбор, но по числу реально полученных токенов) — расхождение указывало бы на рассинхрон ответа fetcher-а.',
          },
        }),
        metric('candidate_feed_unchanged', {
          label: { en: 'Candidate Feed Unchanged', ru: 'Лента кандидатов без изменений' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'A flag: 1 if at the last update the fetcher answered "not modified" (HTTP 304 by ETag) and the bot kept the previous candidate list, 0 if a new list arrived.',
            ru: 'Флаг: 1, если при последнем обновлении fetcher ответил «не изменилось» (HTTP 304 по ETag) и бот оставил прежний список кандидатов, 0 — пришёл новый список.',
          },
        }),
        metric('candidate_feed_errors', {
          label: { en: 'Candidate Feed Errors', ru: 'Ошибки ленты кандидатов' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates arrive with the book stream from live-books-fetcher-bot',
            ru: 'Замены нет: кандидаты приходят в потоке стаканов от live-books-fetcher-bot',
          },
          description: {
            en: 'How many times this minute updating the candidate list from the Live Books Fetcher ended with an error (service unavailable, timeout, invalid response). The bot keeps working from the last successfully received list, but it grows stale; see candidate_feed_age_ms.',
            ru: 'Сколько раз за эту минуту обновление списка кандидатов от Live Books Fetcher-а закончилось ошибкой (сервис недоступен, таймаут, невалидный ответ). Бот при этом продолжает работать по последнему успешно полученному списку, но он стареет — смотри candidate_feed_age_ms.',
          },
        }),
        metric('candidates_stage1_total', {
          label: { en: 'Candidates: Stage 1 Total', ru: 'Кандидаты: всего на этапе 1' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many "market+side" pairs (Yes and No counted separately) from the current catalog (catalog_markets_total) pass the rough stage 1 filter: bid range, naive top bid/top ask spread, volume, time to resolution and market age. Computed by the external Live Books Fetcher service on its own ~30-minute selection cycle; the bot only publishes the value it receives. The breakdown by drop reason is in the Drop Reasons group.',
            ru: 'Сколько пар «рынок+сторона» (Yes и No считаются отдельно) из текущего каталога (catalog_markets_total) проходят грубый фильтр уровня 1 — диапазон бида, наивный спред топ-бид/топ-аск, объём, сроки до резолва и возраст рынка. Считается внешним Live Books Fetcher-сервисом на его собственном ~30-минутном цикле отбора, бот только публикует присланное значение. Разбивка по причинам отсева — в группе Drop Reasons.',
          },
        }),
        metric('candidates_stage1_dropped_no_price', {
          label: { en: 'Dropped: No Price', ru: 'Отсеяно: нет цены' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because they have no valid price: the buy or sell price is missing, or the buy price turned out higher than the sell price. A market cannot be assessed without a correct price.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что по ним нет валидной цены — цена покупки или продажи отсутствует, либо цена покупки оказалась выше цены продажи. Без корректной цены оценить рынок невозможно.',
          },
        }),
        metric('candidates_stage1_dropped_bid_range', {
          label: { en: 'Dropped: Bid Range', ru: 'Отсеяно: диапазон бида' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because the current buy price is outside the allowed V4 entry range: the market is either too expensive or too cheap for the current strategy settings.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что текущая цена покупки находится за пределами разрешённого диапазона входа V4 — рынок либо слишком дорогой, либо слишком дешёвый по текущим настройкам стратегии.',
          },
        }),
        metric('candidates_stage1_dropped_spread', {
          label: { en: 'Dropped: Spread', ru: 'Отсеяно: спред' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because the naive spread (the difference between the top buy price and the top sell price) is below the minimum threshold. This is only a rough preliminary cut; the final decision is made by the live stage 2 effective spread check (candidates_stage2_total).',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что наивный спред (разница между топ-ценой покупки и топ-ценой продажи) меньше минимального порога. Это только грубая предварительная отсечка — окончательное решение по факту принимает живая проверка эффективного спреда уровня 2 (candidates_stage2_total).',
          },
        }),
        metric('candidates_stage1_dropped_volume', {
          label: { en: 'Dropped: Volume', ru: 'Отсеяно: объём' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because their trading volume is below the minimum allowed: the market is too quiet to enter and exit a position safely.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что объём торгов по ним меньше минимально допустимого — слишком тихий рынок, чтобы безопасно входить и выходить из позиции.',
          },
        }),
        metric('candidates_stage1_dropped_days_to_end', {
          label: { en: 'Dropped: Days to End', ru: 'Отсеяно: дней до конца' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because fewer than the minimum required days remain until the event ends. Markets without an end date do not get here at all; they have a separate reason, candidates_stage1_dropped_missing_dates.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что до завершения события осталось меньше минимально нужного количества дней. Рынки без даты завершения вообще сюда не попадают — для них отдельная причина, candidates_stage1_dropped_missing_dates.',
          },
        }),
        metric('candidates_stage1_dropped_missing_dates', {
          label: { en: 'Dropped: Missing Dates', ru: 'Отсеяно: нет дат' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because the market has no start date or no end date at all. Such markets used to be silently mixed with "resolves too soon" under one label; now they are shown separately.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что у рынка вообще нет даты начала или даты завершения. Раньше такие рынки тихо смешивались с «резолвится слишком скоро» под одной меткой — теперь видно отдельно.',
          },
        }),
        metric('candidates_stage1_dropped_market_age', {
          label: { en: 'Dropped: Market Age', ru: 'Отсеяно: возраст рынка' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Now counted by live-books-fetcher-bot: stream_condition_* in its Candidate Condition group',
            ru: 'Теперь считает live-books-fetcher-bot: stream_condition_* в группе «Условие отбора»',
          },
          description: {
            en: 'How many market sides were dropped at stage 1 in the last selection cycle (~30 minutes) because the market itself is too young, created very recently. New markets usually still have unstable prices, and the bot waits for the market to "settle".',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что сам рынок слишком молодой, создан совсем недавно — у новых рынков обычно ещё нестабильные цены, и бот выжидает, пока рынок «устоится».',
          },
        }),
        metric('candidates_stage2_total', {
          label: { en: 'Candidates: Stage 2 Total', ru: 'Кандидаты: всего на этапе 2' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates come from the stream; stream_candidates counts them',
            ru: 'Замены нет: кандидаты приходят из потока, их число — stream_candidates',
          },
          description: {
            en: 'How many stage 1 candidates in the last full cyclic round-robin pass (plans/44) passed the live effective spread check: the real difference between the sell price and the buy price on the same book the bot uses to place orders, not the naive top bid/top ask. Before plans/44 it was counted per event-driven hot batch (a partial, unrepresentative sample); now it covers the whole token universe per pass and is published as one gauge when the pass completes.',
            ru: 'Сколько кандидатов уровня 1 за последний полный проход циклического round-robin обхода (plans/44) прошли живую проверку эффективного спреда — реальную разницу между ценой продажи и ценой покупки на том же стакане, что бот использует для размещения ордеров, а не наивный топ-бид/топ-аск. До plans/44 считалось по одному событийному hot-batch (частичная, нерепрезентативная выборка); теперь — по всей вселенной токенов за проход целиком, публикуется одним гейджем по завершении прохода.',
          },
        }),
        metric('candidates_stage2_effective_spread_avg_pts', {
          label: { en: 'Effective Spread: Avg (pts)', ru: 'Эффективный спред: средн. (п.)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: candidates come from the stream; stream_candidates counts them',
            ru: 'Замены нет: кандидаты приходят из потока, их число — stream_candidates',
          },
          description: {
            en: 'Average real (effective) spread in points across stage 1 candidates in the last full round-robin pass; diagnostics, does not affect trading decisions. Candidates whose spread cannot be measured (no book, or the queue ahead of the price is too deep) are not included in the average. Published only if the pass had at least one candidate with a measurable spread.',
            ru: 'Средний реальный (эффективный) спред в пунктах по кандидатам уровня 1 за последний полный проход round-robin обхода — диагностика, не влияет на торговые решения. Кандидаты, у которых спред не измерить (нет стакана или очередь перед ценой слишком глубокая), в среднее не входят. Публикуется, только если в проходе был хотя бы один кандидат с измеримым спредом.',
          },
        }),
        metric('candidates_stage2_effective_spread_min_pts', {
          label: { en: 'Effective Spread: Min (pts)', ru: 'Эффективный спред: мин. (п.)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'No replacement: candidates come from the stream; stream_candidates counts them',
            ru: 'Замены нет: кандидаты приходят из потока, их число — stream_candidates',
          },
          description: {
            en: 'Minimum real (effective) spread in points across stage 1 candidates in the last full round-robin pass: the worst case for the pass. Candidates whose spread cannot be measured (no book or a too deep queue) are not counted. Published only if the pass had at least one candidate with a measurable spread.',
            ru: 'Минимальный реальный (эффективный) спред в пунктах по кандидатам уровня 1 за последний полный проход round-robin обхода — худший случай за проход. Кандидаты, у которых спред не измерить (нет стакана или слишком глубокая очередь), не учитываются. Публикуется, только если в проходе был хотя бы один кандидат с измеримым спредом.',
          },
        }),
        metric('legacy_positions', {
          label: { en: 'Legacy Positions', ru: 'Унаследованные позиции' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates come from the stream; stream_candidates counts them',
            ru: 'Замены нет: кандидаты приходят из потока, их число — stream_candidates',
          },
          description: {
            en: 'How many markets in the last full round-robin pass (plans/44) are NO longer stage 1 candidates (they fail the new entry filters), but the bot has an open position or an open order there, so they still need to be handled, for example by placing a sell to exit the position. This is normal and expected: the bot does not abandon what it already bought just because the market stopped being "attractive" for new buys.',
            ru: 'Сколько рынков за последний полный проход round-robin обхода (plans/44) больше НЕ входят в кандидаты уровня 1 (не проходят фильтры на новый вход), но у бота там либо открытая позиция, либо открытый ордер — и поэтому их всё равно нужно сопровождать, например выставить продажу, чтобы выйти из позиции. Это нормально и ожидаемо: бот не бросает уже купленное только потому, что рынок перестал быть «привлекательным» для новых покупок.',
          },
        }),
        metric('filtered_out', {
          label: { en: 'Filtered Out', ru: 'Отфильтровано' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: candidates come from the stream; stream_candidates counts them',
            ru: 'Замены нет: кандидаты приходят из потока, их число — stream_candidates',
          },
          description: {
            en: 'How many markets the bot skipped over the last minute because of a debug setting, turned on manually to temporarily run the bot on a few selected markets instead of the whole candidate list. Zero means the setting is off and the bot works as usual, on the whole list.',
            ru: 'Сколько рынков за последнюю минуту бот пропустил из-за отладочной настройки — она включается вручную, чтобы временно погонять бота только на нескольких выбранных рынках, а не на всём списке кандидатов. Ноль означает, что настройка выключена и бот работает как обычно, по всему списку.',
          },
        }),
        metric('books_missing', {
          label: { en: 'Missing Books', ru: 'Нет стаканов' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'No replacement: books come from the stream; positions without a book are open_positions_no_book_count, stale own books stream_own_books_age_s',
            ru: 'Замены нет: стаканы приходят из потока; позиции без стакана — open_positions_no_book_count, старые свои стаканы — stream_own_books_age_s',
          },
          description: {
            en: 'For how many markets in the last full round-robin pass the "book" (the order book: current buy and sell prices of other participants) could not be fetched. Without a book the bot physically cannot make a decision for such a market; it is simply skipped in this pass. A large but STABLE value is not an incident (part of the markets in the worklist are already inactive or illiquid); only a sharp sudden rise deserves attention.',
            ru: 'Сколько рынков за последний полный проход round-robin обхода не удалось получить «стакан» (книгу заявок — текущие цены покупки/продажи других участников). Без стакана бот физически не может принять решение по такому рынку — он просто пропускается в этом проходе. Большое, но СТАБИЛЬНОЕ значение — это не авария (часть рынков в рабочем списке уже неактивна или малоликвидна); внимания заслуживает только резкий внезапный рост.',
          },
        }),
        metric('open_positions_stale_book_count', {
          label: { en: 'Open Positions: Stale Book', ru: 'Открытые позиции: устаревший стакан' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Not sent on the stream: a book is cached only when it changes, so the age measured quiet markets, not staleness; see stream_own_books_age_s',
            ru: 'В режиме потока не шлётся: стакан кешируется только при изменении, возраст мерил тихие рынки, а не устаревание; см. stream_own_books_age_s',
          },
          description: {
            en: "How many positions are valued from a stale book: the token's cache has not been updated for longer than three valuation-sweep intervals (3 minutes with a one-minute interval). It means the token dropped out of the pass or loading its books fails, and its valuation may lag the market.",
            ru: 'Сколько позиций оценены по устаревшему стакану: кэш по токену не обновлялся дольше трёх интервалов valuation-sweep (при минутном интервале — 3 минуты). Значит, токен выпал из обхода или загрузка его стаканов падает, и оценка по нему может отставать от рынка.',
          },
        }),
        metric('open_positions_book_age_max_s', {
          label: { en: 'Open Positions: Oldest Book (s)', ru: 'Открытые позиции: самый старый стакан (с)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          removed: true,
          removedNote: {
            en: 'Not sent on the stream: a book is cached only when it changes, so the age measured quiet markets, not staleness; see stream_own_books_age_s',
            ru: 'В режиме потока не шлётся: стакан кешируется только при изменении, возраст мерил тихие рынки, а не устаревание; см. stream_own_books_age_s',
          },
          description: {
            en: 'Age in seconds of the oldest book among valued positions. Grows if some token has not been in the pass for a long time, so its valuation gets stale.',
            ru: 'Возраст в секундах самого старого стакана среди оценённых позиций. Растёт, если какой-то токен давно не попадал в обход, — оценка по нему устаревает.',
          },
        }),
      ],
    },
    {
      id: 'log-offload',
      label: { en: 'Log Archive Offload', ru: 'Перенос архивов логов' },
      metrics: [
        metric('offload_files_shipped', {
          label: { en: 'Log Archives Moved to Disk', ru: 'Архивов логов перенесено на Диск' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many finished log archives (the zip of a log file closed at ~1 GB) were moved to Yandex.Disk this minute: uploaded, checked by size and hashes, then deleted from the server. Usually about one a day, plus the backlog after a long pause.',
            ru: 'Сколько готовых архивов логов (zip лог-файла, закрытого при ~1 ГБ) за эту минуту перенесено на Яндекс.Диск: загружено, сверено по размеру и хешам и после этого удалено с сервера. Обычно около одного в сутки, плюс накопившееся после долгого перерыва.',
          },
        }),
        metric('offload_files_failed', {
          label: { en: 'Log Archive Move Errors', ru: 'Ошибки переноса архивов логов' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many attempts to move a log archive to Yandex.Disk failed this minute. The file stays on the server and is tried again on the next check (every 10 minutes), so a single error loses nothing. Errors that keep repeating mean Yandex.Disk is unreachable or the access token stopped working. Stopping the service during an upload is not counted.',
            ru: 'Сколько попыток перенести архив логов на Яндекс.Диск за эту минуту закончилось ошибкой. Файл остаётся на сервере, и следующая проверка (раз в 10 минут) попробует снова, так что одиночная ошибка ничего не теряет. Если ошибки повторяются раз за разом — Яндекс.Диск недоступен или перестал работать токен доступа. Остановка сервиса посреди загрузки сюда не считается.',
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
        metric('process_goroutines', {
          label: { en: 'Bot Goroutines', ru: 'Горутины бота' },
          color: MetricColor.Violet400,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many goroutines live in the bot process (the last sample of the minute). Spikes match round-robin chunk processing: each token of a chunk gets its own goroutine (see cycle_chunk_size_avg); a steadily rising "floor" between chunks indicates a leak.',
            ru: 'Сколько горутин живёт в процессе бота (последний замер минуты). Всплески совпадают с обработкой чанков round-robin — на каждый токен чанка запускается своя горутина (см. cycle_chunk_size_avg); устойчиво растущий «пол» между чанками указывает на утечку.',
          },
        }),
      ],
    },
  ],
};
