import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const SPREAD_CAPTURE_BOT_V4_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'spread-capture-bot-v4',
  groups: [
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
            en: 'Сколько USD бот может потратить на покупки: баланс USDC на счёте, ограниченный allowance (берётся меньшее из двух). Заявки на покупку из этой суммы ботом не вычитаются. Обновляется вместе с account-state (по сделке, реконнекту приватного WS-канала, при старте или раз в час), а не непрерывно. Баланс читается независимо от позиций (plans/50 бота): сбой Data API его не замораживает. Если линия застыла — смотри account_balance_age_s: при исправном чтении он не растёт выше интервала между обновлениями. Растёт, когда бот продаёт позиции, и падает, когда покупает новые.',
            ru: 'Сколько USD бот может потратить на покупки: баланс USDC на счёте, ограниченный allowance (берётся меньшее из двух). Заявки на покупку из этой суммы ботом не вычитаются. Обновляется вместе с account-state (по сделке, реконнекту приватного WS-канала, при старте или раз в час), а не непрерывно. Баланс читается независимо от позиций (plans/50 бота): сбой Data API его не замораживает. Если линия застыла — смотри account_balance_age_s: при исправном чтении он не растёт выше интервала между обновлениями. Растёт, когда бот продаёт позиции, и падает, когда покупает новые.',
          },
        }),
        metric('estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Estimated Open Positions Value' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Сколько USD получил бы бот, если бы прямо сейчас продал все открытые позиции по бидам из последних загруженных стаканов (идём вглубь стакана, пока хватает объёма). Считается раз в минуту целиком из памяти, без запросов к бирже: стаканы берутся из кэша, который пополняется при обходе round-robin и dust-sweep (plans/34). Собственная buy-заявка бота из бидов вычитается, чтобы не принимать свой спрос за чужой. Позиции без стакана или без бидов оцениваются нулём — их доля видна в open_positions_uncovered_shares.',
            ru: 'Сколько USD получил бы бот, если бы прямо сейчас продал все открытые позиции по бидам из последних загруженных стаканов (идём вглубь стакана, пока хватает объёма). Считается раз в минуту целиком из памяти, без запросов к бирже: стаканы берутся из кэша, который пополняется при обходе round-robin и dust-sweep (plans/34). Собственная buy-заявка бота из бидов вычитается, чтобы не принимать свой спрос за чужой. Позиции без стакана или без бидов оцениваются нулём — их доля видна в open_positions_uncovered_shares.',
          },
        }),
        metric('estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Estimated Account Value' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Оценка полной стоимости счёта в USD: free_cash плюс estimated_open_positions_value. Публикуется, только когда баланс уже известен (после первого успешного обновления account-state). Это оценка «если продать всё по бидам», а не рыночная цена позиций, поэтому двигается вместе с глубиной стаканов.',
            ru: 'Оценка полной стоимости счёта в USD: free_cash плюс estimated_open_positions_value. Публикуется, только когда баланс уже известен (после первого успешного обновления account-state). Это оценка «если продать всё по бидам», а не рыночная цена позиций, поэтому двигается вместе с глубиной стаканов.',
          },
        }),
        metric('open_positions_no_book_count', {
          label: { en: 'Open Positions: No Book', ru: 'Open Positions: No Book' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций с ненулевым остатком не оценены, потому что в кэше нет ни одного стакана по их токену (обычно сразу после старта или у токена, выпавшего из обхода). В estimated_open_positions_value такая позиция даёт 0.',
            ru: 'Сколько позиций с ненулевым остатком не оценены, потому что в кэше нет ни одного стакана по их токену (обычно сразу после старта или у токена, выпавшего из обхода). В estimated_open_positions_value такая позиция даёт 0.',
          },
        }),
        metric('open_positions_empty_bid_count', {
          label: { en: 'Open Positions: Empty Bid', ru: 'Open Positions: Empty Bid' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций не оценены, потому что в кэшированном стакане нет ни одной заявки на покупку (с учётом вычета собственной) — продать некому. В estimated_open_positions_value такая позиция даёт 0.',
            ru: 'Сколько позиций не оценены, потому что в кэшированном стакане нет ни одной заявки на покупку (с учётом вычета собственной) — продать некому. В estimated_open_positions_value такая позиция даёт 0.',
          },
        }),
        metric('open_positions_partial_depth_count', {
          label: { en: 'Open Positions: Partial Depth', ru: 'Open Positions: Partial Depth' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций оценены только частично: бидов в стакане хватило на часть объёма позиции. Недооценённый остаток входит в open_positions_uncovered_shares.',
            ru: 'Сколько позиций оценены только частично: бидов в стакане хватило на часть объёма позиции. Недооценённый остаток входит в open_positions_uncovered_shares.',
          },
        }),
        metric('open_positions_uncovered_shares', {
          label: { en: 'Open Positions: Uncovered Shares', ru: 'Open Positions: Uncovered Shares' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Суммарный объём в контрактах, который не нашёл бидов в стаканах и оценён нулём: позиции без стакана, с пустыми бидами и непокрытые хвосты при частичной глубине. Чем больше, тем сильнее занижена estimated_open_positions_value.',
            ru: 'Суммарный объём в контрактах, который не нашёл бидов в стаканах и оценён нулём: позиции без стакана, с пустыми бидами и непокрытые хвосты при частичной глубине. Чем больше, тем сильнее занижена estimated_open_positions_value.',
          },
        }),
        metric('open_positions_stale_book_count', {
          label: { en: 'Open Positions: Stale Book', ru: 'Open Positions: Stale Book' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций оценены по устаревшему стакану: кэш по токену не обновлялся дольше трёх интервалов valuation-sweep (при минутном интервале — 3 минуты). Значит, токен выпал из обхода или загрузка его стаканов падает, и оценка по нему может отставать от рынка.',
            ru: 'Сколько позиций оценены по устаревшему стакану: кэш по токену не обновлялся дольше трёх интервалов valuation-sweep (при минутном интервале — 3 минуты). Значит, токен выпал из обхода или загрузка его стаканов падает, и оценка по нему может отставать от рынка.',
          },
        }),
        metric('open_positions_book_age_max_s', {
          label: { en: 'Open Positions: Oldest Book (s)', ru: 'Open Positions: Oldest Book (s)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Возраст в секундах самого старого стакана среди оценённых позиций. Растёт, если какой-то токен давно не попадал в обход, — оценка по нему устаревает.',
            ru: 'Возраст в секундах самого старого стакана среди оценённых позиций. Растёт, если какой-то токен давно не попадал в обход, — оценка по нему устаревает.',
          },
        }),
        metric('open_positions_top_level_only_value', {
          label: { en: 'Open Positions: Top-Level-Only Value', ru: 'Open Positions: Top-Level-Only Value' },
          color: MetricColor.Amber600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'На сколько USD упала бы estimated_open_positions_value, если убрать лучшую заявку на покупку в стакане каждой позиции. Чем ближе к самой оценке, тем сильнее она держится на одной заявке на токен и тем легче «прыгает» (plans/48 бота).',
            ru: 'На сколько USD упала бы estimated_open_positions_value, если убрать лучшую заявку на покупку в стакане каждой позиции. Чем ближе к самой оценке, тем сильнее она держится на одной заявке на токен и тем легче «прыгает» (plans/48 бота).',
          },
        }),
        metric('open_positions_own_excluded_usd', {
          label: { en: 'Open Positions: Own Orders Excluded', ru: 'Open Positions: Own Orders Excluded' },
          color: MetricColor.Amber600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'На сколько USD оценка была бы выше, если бы собственные buy-заявки бота не вычитались из стаканов. Верхняя граница того, насколько сама работа бота с ордерами двигает estimated_open_positions_value.',
            ru: 'На сколько USD оценка была бы выше, если бы собственные buy-заявки бота не вычитались из стаканов. Верхняя граница того, насколько сама работа бота с ордерами двигает estimated_open_positions_value.',
          },
        }),
        metric('book_ts_regress_total', {
          label: { en: 'Book Timestamp Regressions', ru: 'Book Timestamp Regressions' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту биржа отдала стакан токена с временной меткой старше той, что уже лежала в кэше, — признак отставшей реплики биржи (стакан откатился назад). Диагностика скачков estimated_open_positions_value (plans/48 бота).',
            ru: 'Сколько раз за минуту биржа отдала стакан токена с временной меткой старше той, что уже лежала в кэше, — признак отставшей реплики биржи (стакан откатился назад). Диагностика скачков estimated_open_positions_value (plans/48 бота).',
          },
        }),
        metric('book_hash_flipflop_total', {
          label: { en: 'Book Hash Flip-Flops', ru: 'Book Hash Flip-Flops' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за минуту стакан токена вернулся к состоянию, которое был до предыдущего обновления (A→B→A): либо реальное мерцание котировок, либо переключение между репликами биржи. Если одновременно растёт book_ts_regress_total — вероятнее реплики.',
            ru: 'Сколько раз за минуту стакан токена вернулся к состоянию, которое был до предыдущего обновления (A→B→A): либо реальное мерцание котировок, либо переключение между репликами биржи. Если одновременно растёт book_ts_regress_total — вероятнее реплики.',
          },
        }),
        metric('collateral_balance', {
          label: { en: 'Collateral Balance', ru: 'Collateral Balance' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Баланс USDC на счёте так, как его отдаёт биржа, без ограничения по allowance (free_cash — меньшее из balance и allowance). Именно он управляет лестницей CASH_PRICE_LADDER, см. entry_price_ceiling_pts. Обновляется вместе с account-state, независимо от чтения позиций (plans/50 бота).',
            ru: 'Баланс USDC на счёте так, как его отдаёт биржа, без ограничения по allowance (free_cash — меньшее из balance и allowance). Именно он управляет лестницей CASH_PRICE_LADDER, см. entry_price_ceiling_pts. Обновляется вместе с account-state, независимо от чтения позиций (plans/50 бота).',
          },
        }),
        metric('entry_price_ceiling_pts', {
          label: { en: 'Entry Price Ceiling (pts)', ru: 'Entry Price Ceiling (pts)' },
          color: MetricColor.Lime600,
          aggregation: 'last',
          description: {
            en: 'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER, выбранная по collateral_balance (подъём на ступень выше — с гистерезисом CASH_LADDER_RESUME_BUFFER_USD). Чем меньше денег, тем ниже потолок; на нулевой ступени он равен 0 и покупки заблокированы полностью (см. capital_preservation_active). Если лестница не настроена, равен плоскому MAX_ENTRY_BID_PTS.',
            ru: 'Текущий потолок цены входа в пунктах — ступень лестницы CASH_PRICE_LADDER, выбранная по collateral_balance (подъём на ступень выше — с гистерезисом CASH_LADDER_RESUME_BUFFER_USD). Чем меньше денег, тем ниже потолок; на нулевой ступени он равен 0 и покупки заблокированы полностью (см. capital_preservation_active). Если лестница не настроена, равен плоскому MAX_ENTRY_BID_PTS.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Pulse' },
      metrics: [
        metric('cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Cycle Errors' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Общий счётчик ошибок за эту минуту: любая попытка поставить, переставить или отменить ордер, закончившаяся ошибкой или отказом биржи (в том числе без внятного ответа), плюс каждый сорвавшийся reconcile (см. reconcile_failures) и неудачная отмена дубля. Ноль — все попытки прошли успешно. Название осталось с cycle-эпохи бота (plans/32): метрика больше не привязана к фиксированному 60-секундному циклу, а считается по мере активности бота. Разбивка по исходам — в метриках *_refused, *_not_confirmed, *_transport_error и *_place_rejected групп Buy Actions и Sell Actions.',
            ru: 'Общий счётчик ошибок за эту минуту: любая попытка поставить, переставить или отменить ордер, закончившаяся ошибкой или отказом биржи (в том числе без внятного ответа), плюс каждый сорвавшийся reconcile (см. reconcile_failures) и неудачная отмена дубля. Ноль — все попытки прошли успешно. Название осталось с cycle-эпохи бота (plans/32): метрика больше не привязана к фиксированному 60-секундному циклу, а считается по мере активности бота. Разбивка по исходам — в метриках *_refused, *_not_confirmed, *_transport_error и *_place_rejected групп Buy Actions и Sell Actions.',
          },
        }),
        metric('reconcile_failures', {
          label: { en: 'Reconcile Failures', ru: 'Reconcile Failures' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту попытка обработать round-robin чанк, dust-sweep или обновить account-state полностью не смогла начаться — потому что не получилось загрузить базовые данные со счёта (открытые ордера, позиции) или книги заявок. Если это не ноль, в соответствующей попытке бот вообще не принимал никаких торговых решений — не «решил ничего не делать», а технически не смог даже попытаться. Разбивка по тому, какая именно попытка сорвалась — в reconcile_failures_cycle_chunk, reconcile_failures_dust_sweep_reconcile, reconcile_failures_account_state_balance и reconcile_failures_account_state_positions. Этим отличается от cycle_errors, где попытки были, но часть из них не получилась.',
            ru: 'Сколько раз за эту минуту попытка обработать round-robin чанк, dust-sweep или обновить account-state полностью не смогла начаться — потому что не получилось загрузить базовые данные со счёта (открытые ордера, позиции) или книги заявок. Если это не ноль, в соответствующей попытке бот вообще не принимал никаких торговых решений — не «решил ничего не делать», а технически не смог даже попытаться. Разбивка по тому, какая именно попытка сорвалась — в reconcile_failures_cycle_chunk, reconcile_failures_dust_sweep_reconcile, reconcile_failures_account_state_balance и reconcile_failures_account_state_positions. Этим отличается от cycle_errors, где попытки были, но часть из них не получилась.',
          },
        }),
        metric('reconcile_failures_cycle_chunk', {
          label: { en: 'Reconcile Failures: Cycle Chunk', ru: 'Reconcile Failures: Cycle Chunk' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сколько раз сорвалась попытка обработать один REST-чанк (≤500 токенов) циклического round-robin обхода всей вселенной (plans/44) — загрузка стаканов по чанку и последующий reconcile. До plans/44 называлась reconcile_failures_hot_batch_reconcile — тот же смысл (сорвался ли reconcile), сменился только триггер (событийный WS dirty-set → циклический REST-обход).',
            ru: 'Из reconcile_failures — сколько раз сорвалась попытка обработать один REST-чанк (≤500 токенов) циклического round-robin обхода всей вселенной (plans/44) — загрузка стаканов по чанку и последующий reconcile. До plans/44 называлась reconcile_failures_hot_batch_reconcile — тот же смысл (сорвался ли reconcile), сменился только триггер (событийный WS dirty-set → циклический REST-обход).',
          },
        }),
        metric('trading_halted', {
          label: { en: 'Trading Halted', ru: 'Trading Halted' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Глобальный стоп-гейт торговли: 1, если биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы бот приостановил все новые place/replace — 0 в норме. Пока активен, решения по покупке и продаже блокируются с причиной trading_halted (см. buy_blocked_trading_halted/sell_blocked_trading_halted). Снимается само по себе по истечении паузы.',
            ru: 'Глобальный стоп-гейт торговли: 1, если биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы бот приостановил все новые place/replace — 0 в норме. Пока активен, решения по покупке и продаже блокируются с причиной trading_halted (см. buy_blocked_trading_halted/sell_blocked_trading_halted). Снимается само по себе по истечении паузы.',
          },
        }),
        metric('reconcile_failures_dust_sweep_reconcile', {
          label: { en: 'Reconcile Failures: Dust Sweep', ru: 'Reconcile Failures: Dust Sweep' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сколько раз сорвалась часовая попытка часового прохода dust-sweep (ликвидация мусорных остатков позиций).',
            ru: 'Из reconcile_failures — сколько раз сорвалась часовая попытка часового прохода dust-sweep (ликвидация мусорных остатков позиций).',
          },
        }),
        metric('reconcile_failures_account_state_balance', {
          label: { en: 'Reconcile Failures: Account Balance', ru: 'Reconcile Failures: Account Balance' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сколько раз за эту минуту не удалось прочитать баланс USDC (после исчерпания встроенных ретраев). Баланс при этом остаётся прежним, лестница цены и cash floor держат прошлое состояние; насколько он устарел — account_balance_age_s. Читается независимо от позиций (plans/50 бота).',
            ru: 'Из reconcile_failures — сколько раз за эту минуту не удалось прочитать баланс USDC (после исчерпания встроенных ретраев). Баланс при этом остаётся прежним, лестница цены и cash floor держат прошлое состояние; насколько он устарел — account_balance_age_s. Читается независимо от позиций (plans/50 бота).',
          },
        }),
        metric('reconcile_failures_account_state_positions', {
          label: { en: 'Reconcile Failures: Account Positions', ru: 'Reconcile Failures: Account Positions' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из reconcile_failures — сколько раз за эту минуту не удалось прочитать позиции (Data API) — после исчерпания ретраев; постоянная ошибка (например, 4xx) не ретраится вовсе. Инвентарь остаётся прежним, а значит бот не видит новых покупок и продаж: насколько он устарел — account_positions_age_s. Позиции читаются целиком или никак: частичный список не используется. Баланс и cash floor от этого не зависят (plans/50 бота).',
            ru: 'Из reconcile_failures — сколько раз за эту минуту не удалось прочитать позиции (Data API) — после исчерпания ретраев; постоянная ошибка (например, 4xx) не ретраится вовсе. Инвентарь остаётся прежним, а значит бот не видит новых покупок и продаж: насколько он устарел — account_positions_age_s. Позиции читаются целиком или никак: частичный список не используется. Баланс и cash floor от этого не зависят (plans/50 бота).',
          },
        }),
        metric('export_pending_snapshots', {
          label: { en: 'Export Pending Snapshots', ru: 'Export Pending Snapshots' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько минутных снепшотов метрик на момент публикации ещё не подтверждены (не acked) сервером сбора метрик и лежат в локальном outbox на диске. Инфраструктурная метрика самого экспортёра, не про торговлю. Маленькое стабильное число (обычно 0–1) — норма: снепшот только что записан и вот-вот уйдёт. Растёт без остановки — пуш на бэкенд метрик не успевает или падает, снепшоты копятся на диске.',
            ru: 'Сколько минутных снепшотов метрик на момент публикации ещё не подтверждены (не acked) сервером сбора метрик и лежат в локальном outbox на диске. Инфраструктурная метрика самого экспортёра, не про торговлю. Маленькое стабильное число (обычно 0–1) — норма: снепшот только что записан и вот-вот уйдёт. Растёт без остановки — пуш на бэкенд метрик не успевает или падает, снепшоты копятся на диске.',
          },
        }),
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Техническая отметка живости процесса — экспортёр метрик проставляет 1 в каждый минутный снепшот автоматически, для любой метрики этого сервиса, независимо от того, была ли реальная торговая активность. Подтверждает, что процесс жив и успешно сформировал снепшот за минуту; ничего не говорит о состоянии самой торговли.',
            ru: 'Техническая отметка живости процесса — экспортёр метрик проставляет 1 в каждый минутный снепшот автоматически, для любой метрики этого сервиса, независимо от того, была ли реальная торговая активность. Подтверждает, что процесс жив и успешно сформировал снепшот за минуту; ничего не говорит о состоянии самой торговли.',
          },
        }),
        metric('gauges_stale_minutes', {
          label: { en: 'Gauges Stale (min)', ru: 'Gauges Stale (min)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Служебная метрика коллектора. Если за минуту ни один гейдж не обновлялся (например, один проход round-robin длится дольше минуты), в снепшот повторно публикуются последние известные значения гейджей, а эта метрика показывает, сколько минут им уже. Нормальная минута её не содержит; ненулевое значение значит, что гейджи в этом снепшоте не свежие.',
            ru: 'Служебная метрика коллектора. Если за минуту ни один гейдж не обновлялся (например, один проход round-robin длится дольше минуты), в снепшот повторно публикуются последние известные значения гейджей, а эта метрика показывает, сколько минут им уже. Нормальная минута её не содержит; ненулевое значение значит, что гейджи в этом снепшоте не свежие.',
          },
        }),
        metric('ms_since_last_mutation', {
          label: { en: 'Time Since Last Mutation (ms)', ru: 'Time Since Last Mutation (ms)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'Сколько миллисекунд прошло с последнего реального изменения ордера на бирже (успешное выставление или отмена) — публикуется независимо от границ round-robin прохода, раз в 10 секунд (plans/44). Замена no_mutation_streak: там считались «циклы подряд без мутаций», что перестало иметь смысл, когда цикл стал переменной по длительности величиной — устойчиво растущее значение (часы) означает, что бот давно ничего не меняет на бирже, независимо от того, сколько проходов round-robin за это время успело завершиться.',
            ru: 'Сколько миллисекунд прошло с последнего реального изменения ордера на бирже (успешное выставление или отмена) — публикуется независимо от границ round-robin прохода, раз в 10 секунд (plans/44). Замена no_mutation_streak: там считались «циклы подряд без мутаций», что перестало иметь смысл, когда цикл стал переменной по длительности величиной — устойчиво растущее значение (часы) означает, что бот давно ничего не меняет на бирже, независимо от того, сколько проходов round-robin за это время успело завершиться.',
          },
        }),
        metric('account_balance_age_s', {
          label: { en: 'Account Balance Age (s)', ru: 'Account Balance Age (s)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'Сколько секунд прошло с последнего успешного чтения баланса USDC. Пишется раз в 10 секунд независимо от успеха чтения, поэтому замёрзший баланс виден (free_cash сам при сбое источника просто повторяет последнее значение). В норме не выше интервала между обновлениями account-state (по сделке, раз в час по потолку); устойчивый рост — баланс не читается, лестница цены и cash floor работают по старому значению.',
            ru: 'Сколько секунд прошло с последнего успешного чтения баланса USDC. Пишется раз в 10 секунд независимо от успеха чтения, поэтому замёрзший баланс виден (free_cash сам при сбое источника просто повторяет последнее значение). В норме не выше интервала между обновлениями account-state (по сделке, раз в час по потолку); устойчивый рост — баланс не читается, лестница цены и cash floor работают по старому значению.',
          },
        }),
        metric('account_positions_age_s', {
          label: { en: 'Account Positions Age (s)', ru: 'Account Positions Age (s)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          description: {
            en: 'Сколько секунд прошло с последнего успешного чтения позиций (Data API). Пишется раз в 10 секунд независимо от успеха чтения. В норме не выше интервала между обновлениями account-state; устойчивый рост — инвентарь устарел: бот не видит новых покупок и продаж, оценки портфеля и redeem считаются по старому набору. Так выглядело 02.11.2026, когда Data API v1 был отключён (plans/50 бота).',
            ru: 'Сколько секунд прошло с последнего успешного чтения позиций (Data API). Пишется раз в 10 секунд независимо от успеха чтения. В норме не выше интервала между обновлениями account-state; устойчивый рост — инвентарь устарел: бот не видит новых покупок и продаж, оценки портфеля и redeem считаются по старому набору. Так выглядело 02.11.2026, когда Data API v1 был отключён (plans/50 бота).',
          },
        }),
      ],
    },
    {
      id: 'performance',
      label: { en: 'Performance', ru: 'Performance' },
      metrics: [
        metric('cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Cycle Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд занял один полный проход циклического round-robin обхода всей вселенной токенов (кандидаты ∪ свои открытые ордера ∪ инвентарь), от старта до последнего обработанного чанка (plans/44). В отличие от cycle-эпохи V3, длительность прохода теперь не привязана к фиксированному таймеру и может варьироваться от секунд до нескольких минут в зависимости от размера вселенной и того, сколько решений реально потребовало place/replace (упор в биржевой лимит 40/сек) — растущее значение само по себе не авария, а полезный прямой показатель «насколько устарела книга по какому-то токену прямо сейчас в худшем случае».',
            ru: 'Сколько миллисекунд занял один полный проход циклического round-robin обхода всей вселенной токенов (кандидаты ∪ свои открытые ордера ∪ инвентарь), от старта до последнего обработанного чанка (plans/44). В отличие от cycle-эпохи V3, длительность прохода теперь не привязана к фиксированному таймеру и может варьироваться от секунд до нескольких минут в зависимости от размера вселенной и того, сколько решений реально потребовало place/replace (упор в биржевой лимит 40/сек) — растущее значение само по себе не авария, а полезный прямой показатель «насколько устарела книга по какому-то токену прямо сейчас в худшем случае».',
          },
        }),
        metric('cycle_chunk_ms_avg', {
          label: { en: 'Cycle Chunk Duration: Avg (ms)', ru: 'Cycle Chunk Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Средняя длительность обработки одного REST-чанка (≤500 токенов, см. cycle_chunk_size_avg) round-robin обхода за эту минуту — от загрузки стаканов до исполнения решений по чанку (plans/44). Прямой аналог hot_batch_ms из событийной эпохи, но усредняется в процессе перед публикацией, а не публикуется сырым гейджем на каждый чанк — чанков в минуту может быть как один, так и несколько десятков, в зависимости от активности.',
            ru: 'Средняя длительность обработки одного REST-чанка (≤500 токенов, см. cycle_chunk_size_avg) round-robin обхода за эту минуту — от загрузки стаканов до исполнения решений по чанку (plans/44). Прямой аналог hot_batch_ms из событийной эпохи, но усредняется в процессе перед публикацией, а не публикуется сырым гейджем на каждый чанк — чанков в минуту может быть как один, так и несколько десятков, в зависимости от активности.',
          },
        }),
        metric('cycle_chunk_ms_max', {
          label: { en: 'Cycle Chunk Duration: Max (ms)', ru: 'Cycle Chunk Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самая долгая обработка одного REST-чанка round-robin обхода за эту минуту — худший случай рядом со средним cycle_chunk_ms_avg.',
            ru: 'Самая долгая обработка одного REST-чанка round-robin обхода за эту минуту — худший случай рядом со средним cycle_chunk_ms_avg.',
          },
        }),
        metric('cycle_chunk_books_ms_avg', {
          label: { en: 'Cycle Chunk Books Duration: Avg (ms)', ru: 'Cycle Chunk Books Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Из cycle_chunk_ms_avg — сколько в среднем занял именно REST-запрос /books (загрузка стаканов) внутри обработки одного чанка за эту минуту. Вместе с cycle_chunk_reconcile_ms_avg показывает, на что уходит время: на сетевой запрос к бирже или на сам расчёт решений.',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем занял именно REST-запрос /books (загрузка стаканов) внутри обработки одного чанка за эту минуту. Вместе с cycle_chunk_reconcile_ms_avg показывает, на что уходит время: на сетевой запрос к бирже или на сам расчёт решений.',
          },
        }),
        metric('cycle_chunk_books_ms_max', {
          label: { en: 'Cycle Chunk Books Duration: Max (ms)', ru: 'Cycle Chunk Books Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самый долгий REST-запрос /books внутри обработки одного чанка за эту минуту.',
            ru: 'Самый долгий REST-запрос /books внутри обработки одного чанка за эту минуту.',
          },
        }),
        metric('cycle_chunk_reconcile_ms_avg', {
          label: { en: 'Cycle Chunk Reconcile Duration: Avg (ms)', ru: 'Cycle Chunk Reconcile Duration: Avg (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Из cycle_chunk_ms_avg — сколько в среднем заняло принятие и исполнение торговых решений (без учёта загрузки стаканов) по одному чанку за эту минуту. Растёт при реальном исполнении place/replace на бирже (ожидание в очереди лимитера), не только от самого расчёта.',
            ru: 'Из cycle_chunk_ms_avg — сколько в среднем заняло принятие и исполнение торговых решений (без учёта загрузки стаканов) по одному чанку за эту минуту. Растёт при реальном исполнении place/replace на бирже (ожидание в очереди лимитера), не только от самого расчёта.',
          },
        }),
        metric('cycle_chunk_reconcile_ms_max', {
          label: { en: 'Cycle Chunk Reconcile Duration: Max (ms)', ru: 'Cycle Chunk Reconcile Duration: Max (ms)' },
          color: MetricColor.Violet400,
          aggregation: 'max',
          description: {
            en: 'Самое долгое исполнение решений по одному чанку за эту минуту.',
            ru: 'Самое долгое исполнение решений по одному чанку за эту минуту.',
          },
        }),
        metric('account_state_refresh_ms', {
          label: { en: 'Account State Refresh Duration (ms)', ru: 'Account State Refresh Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд заняло одно полное событийное обновление account-state (баланс и позиции; заявки идут отдельно через WS, plans/36) с биржи. Пишется только когда оба источника прочитаны. Срабатывает по сделке, реконнекту приватного WS-канала, при старте или раз в час по потолку — не по фиксированному таймеру.',
            ru: 'Сколько миллисекунд заняло одно полное событийное обновление account-state (баланс и позиции; заявки идут отдельно через WS, plans/36) с биржи. Пишется только когда оба источника прочитаны. Срабатывает по сделке, реконнекту приватного WS-канала, при старте или раз в час по потолку — не по фиксированному таймеру.',
          },
        }),
        metric('dust_sweep_ms', {
          label: { en: 'Dust Sweep Duration (ms)', ru: 'Dust Sweep Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд занял один часовой проход dust-sweep (ликвидация мусорных остатков позиций).',
            ru: 'Сколько миллисекунд занял один часовой проход dust-sweep (ликвидация мусорных остатков позиций).',
          },
        }),
      ],
    },
    {
      id: 'event-layer',
      label: { en: 'Event Layer Health', ru: 'Event Layer Health' },
      metrics: [
        metric('reconcile_cycles', {
          label: { en: 'Reconcile Cycles', ru: 'Reconcile Cycles' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько полных проходов циклического round-robin обхода всей вселенной токенов бот успел завершить за эту минуту (plans/44) — от одного до многих, в зависимости от размера вселенной и того, сколько решений реально требовали место/replace на бирже. Тихая вселенная и маленький размер — несколько проходов в минуту; большая активная — может быть меньше одного (см. cycle_duration_ms). До plans/44 метрика была помечена как убранная («понятия цикла больше нет») — с возвратом на цикличный обход понятие вернулось, просто цикл теперь не привязан к фиксированному таймеру.',
            ru: 'Сколько полных проходов циклического round-robin обхода всей вселенной токенов бот успел завершить за эту минуту (plans/44) — от одного до многих, в зависимости от размера вселенной и того, сколько решений реально требовали место/replace на бирже. Тихая вселенная и маленький размер — несколько проходов в минуту; большая активная — может быть меньше одного (см. cycle_duration_ms). До plans/44 метрика была помечена как убранная («понятия цикла больше нет») — с возвратом на цикличный обход понятие вернулось, просто цикл теперь не привязан к фиксированному таймеру.',
          },
        }),
        metric('cycle_chunks_total', {
          label: { en: 'Cycle Chunks', ru: 'Cycle Chunks' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько REST-чанков (≤500 токенов каждый, см. cycle_chunk_size_avg) round-robin обход обработал за эту минуту — прямой аналог hot_batches_total из событийной эпохи, но единица работы сменилась с событийного WS-батча на чанк циклического обхода (plans/44): теперь считается фиксированным числом на каждый полный проход (⌈размер_вселенной / 500⌉), а не по факту рыночной активности.',
            ru: 'Сколько REST-чанков (≤500 токенов каждый, см. cycle_chunk_size_avg) round-robin обход обработал за эту минуту — прямой аналог hot_batches_total из событийной эпохи, но единица работы сменилась с событийного WS-батча на чанк циклического обхода (plans/44): теперь считается фиксированным числом на каждый полный проход (⌈размер_вселенной / 500⌉), а не по факту рыночной активности.',
          },
        }),
        metric('cycle_chunk_size_avg', {
          label: { en: 'Cycle Chunk Size: Avg', ru: 'Cycle Chunk Size: Avg' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          description: {
            en: 'Средний размер REST-чанка round-robin обхода за эту минуту. Обычно близко к BOOKS_CHUNK_SIZE (500) — меньше бывает у последнего, «хвостового» чанка прохода, когда остаток вселенной не набирает полные 500 токенов.',
            ru: 'Средний размер REST-чанка round-robin обхода за эту минуту. Обычно близко к BOOKS_CHUNK_SIZE (500) — меньше бывает у последнего, «хвостового» чанка прохода, когда остаток вселенной не набирает полные 500 токенов.',
          },
        }),
        metric('cycle_chunk_size_max', {
          label: { en: 'Cycle Chunk Size: Max', ru: 'Cycle Chunk Size: Max' },
          color: MetricColor.Blue400,
          aggregation: 'max',
          description: {
            en: 'Самый большой REST-чанк round-robin обхода за эту минуту — на практике почти всегда 500 (BOOKS_CHUNK_SIZE).',
            ru: 'Самый большой REST-чанк round-robin обхода за эту минуту — на практике почти всегда 500 (BOOKS_CHUNK_SIZE).',
          },
        }),
        metric('account_state_refresh_total', {
          label: { en: 'Account State Refreshes', ru: 'Account State Refreshes' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту account-state (баланс и позиции) был полностью успешно обновлён с биржи — оба источника прочитаны; частичный успех (прочитан только один) не считается, его видно по reconcile_failures_account_state_balance / _positions. Причины обновления: по сделке, реконнекту приватного WS-канала, при старте процесса или по часовому потолку.',
            ru: 'Сколько раз за эту минуту account-state (баланс и позиции) был полностью успешно обновлён с биржи — оба источника прочитаны; частичный успех (прочитан только один) не считается, его видно по reconcile_failures_account_state_balance / _positions. Причины обновления: по сделке, реконнекту приватного WS-канала, при старте процесса или по часовому потолку.',
          },
        }),
        metric('account_state_pending_confirmation_total', {
          label: { en: 'Account State Pending Confirmation', ru: 'Account State Pending Confirmation' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту токен был поставлен на паузу из-за неподтверждённого исхода постановки/отмены/замены ордера (нет внятного ответа биржи: обрыв, таймаут, голая 500) — реальное состояние заявки неизвестно, и бот временно перестаёт трогать этот токен в round-robin проходе. Пауза снимается по WS-событию именно об этом ордере либо точечной проверкой на бирже (см. pending_confirmation_resolved_by_check); явный отказ биржи (4xx, 429, 503 с известным телом) паузу не ставит. Сколько токенов на паузе прямо сейчас — pending_confirmation_tokens.',
            ru: 'Сколько раз за эту минуту токен был поставлен на паузу из-за неподтверждённого исхода постановки/отмены/замены ордера (нет внятного ответа биржи: обрыв, таймаут, голая 500) — реальное состояние заявки неизвестно, и бот временно перестаёт трогать этот токен в round-robin проходе. Пауза снимается по WS-событию именно об этом ордере либо точечной проверкой на бирже (см. pending_confirmation_resolved_by_check); явный отказ биржи (4xx, 429, 503 с известным телом) паузу не ставит. Сколько токенов на паузе прямо сейчас — pending_confirmation_tokens.',
          },
        }),
        metric('pending_confirmation_tokens', {
          label: { en: 'Tokens Pending Confirmation', ru: 'Tokens Pending Confirmation' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов прямо сейчас заморожено паузой из-за неизвестного исхода ордера (см. account_state_pending_confirmation_total). В норме единицы; всплеск до сотен и тысяч — массовый сбой биржи (27.09: до ~1000 за минуту), который должен рассосаться за минуты. Если число не падает — пауза не снимается ни WS-событиями, ни точечной проверкой.',
            ru: 'Сколько токенов прямо сейчас заморожено паузой из-за неизвестного исхода ордера (см. account_state_pending_confirmation_total). В норме единицы; всплеск до сотен и тысяч — массовый сбой биржи (27.09: до ~1000 за минуту), который должен рассосаться за минуты. Если число не падает — пауза не снимается ни WS-событиями, ни точечной проверкой.',
          },
        }),
        metric('pending_confirmation_resolved_by_check', {
          label: { en: 'Pause Resolved By Check', ru: 'Pause Resolved By Check' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько пауз токенов за эту минуту снято точечной проверкой на бирже (запрос по ID ордера или по токену примерно через 30 секунд после паузы), а не WS-событием. Ноль — норма: WS-событие обычно приходит раньше. Стабильно ненулевое значение значит, что WS-события теряются.',
            ru: 'Сколько пауз токенов за эту минуту снято точечной проверкой на бирже (запрос по ID ордера или по токену примерно через 30 секунд после паузы), а не WS-событием. Ноль — норма: WS-событие обычно приходит раньше. Стабильно ненулевое значение значит, что WS-события теряются.',
          },
        }),
        metric('pending_confirmation_check_failed', {
          label: { en: 'Pause Check Failed', ru: 'Pause Check Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько точечных проверок токена на паузе за эту минуту не получили ответа от биржи (ошибка или таймаут чтения). Пауза при этом остаётся, проверка повторится через ~30 секунд; при сбое биржи растёт вместе с pending_confirmation_tokens.',
            ru: 'Сколько точечных проверок токена на паузе за эту минуту не получили ответа от биржи (ошибка или таймаут чтения). Пауза при этом остаётся, проверка повторится через ~30 секунд; при сбое биржи растёт вместе с pending_confirmation_tokens.',
          },
        }),
        metric('order_events_unknown_status', {
          label: { en: 'Order Events: Unknown Status', ru: 'Order Events: Unknown Status' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько WS-событий по ордерам за эту минуту пришло со статусом, которого бот не знает (не LIVE/DELAYED, не MATCHED/INVALID и не CANCELED*). Такое событие ничего не меняет в кэше ордеров; сырой кадр пишется в лог (ws_order_event_unknown_status). Ноль — норма.',
            ru: 'Сколько WS-событий по ордерам за эту минуту пришло со статусом, которого бот не знает (не LIVE/DELAYED, не MATCHED/INVALID и не CANCELED*). Такое событие ничего не меняет в кэше ордеров; сырой кадр пишется в лог (ws_order_event_unknown_status). Ноль — норма.',
          },
        }),
        metric('order_events_total', {
          label: { en: 'Order Events', ru: 'Order Events' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько WS-событий по собственным ордерам бот получил за эту минуту — все, включая нераспознанные и битые. Именно этим потоком поддерживается кэш открытых ордеров (orders_total), на активном аккаунте это сотни–тысячи событий в минуту. Сумма order_events_applied + order_events_removed + order_events_unknown_status + order_events_parse_failed равна этой метрике.',
            ru: 'Сколько WS-событий по собственным ордерам бот получил за эту минуту — все, включая нераспознанные и битые. Именно этим потоком поддерживается кэш открытых ордеров (orders_total), на активном аккаунте это сотни–тысячи событий в минуту. Сумма order_events_applied + order_events_removed + order_events_unknown_status + order_events_parse_failed равна этой метрике.',
          },
        }),
        metric('order_events_applied', {
          label: { en: 'Order Events: Applied', ru: 'Order Events: Applied' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из order_events_total — сколько событий добавили или обновили живой ордер в кэше (статус LIVE/DELAYED с ненулевым остатком).',
            ru: 'Из order_events_total — сколько событий добавили или обновили живой ордер в кэше (статус LIVE/DELAYED с ненулевым остатком).',
          },
        }),
        metric('order_events_removed', {
          label: { en: 'Order Events: Removed', ru: 'Order Events: Removed' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из order_events_total — сколько событий убрали ордер из кэша: терминальный статус (исполнен, отменён, невалиден) либо нулевой остаток.',
            ru: 'Из order_events_total — сколько событий убрали ордер из кэша: терминальный статус (исполнен, отменён, невалиден) либо нулевой остаток.',
          },
        }),
        metric('order_events_parse_failed', {
          label: { en: 'Order Events: Parse Failed', ru: 'Order Events: Parse Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Из order_events_total — сколько событий не удалось разобрать (битый JSON или нет id/asset_id). Ноль — норма; ненулевое значение значит, что формат кадров биржи изменился или кадры приходят обрезанными.',
            ru: 'Из order_events_total — сколько событий не удалось разобрать (битый JSON или нет id/asset_id). Ноль — норма; ненулевое значение значит, что формат кадров биржи изменился или кадры приходят обрезанными.',
          },
        }),
        metric('ws_user_connected_total', {
          label: { en: 'User WS Connected', ru: 'User WS Connected' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту приватный user-канал (свои сделки/ордера) успешно подключился — включая первый коннект и переподключения после разрыва.',
            ru: 'Сколько раз за эту минуту приватный user-канал (свои сделки/ордера) успешно подключился — включая первый коннект и переподключения после разрыва.',
          },
        }),
        metric('ws_user_dropped_total', {
          label: { en: 'User WS Dropped', ru: 'User WS Dropped' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту приватный user-канал оборвался. Каждый разрыв сам по себе форсирует обновление account-state при переподключении (пропущенная во время разрыва сделка не реплеится) — см. account_state_refresh_total.',
            ru: 'Сколько раз за эту минуту приватный user-канал оборвался. Каждый разрыв сам по себе форсирует обновление account-state при переподключении (пропущенная во время разрыва сделка не реплеится) — см. account_state_refresh_total.',
          },
        }),
        metric('ws_user_terminal_trade_total', {
          label: { en: 'User WS Terminal Trades', ru: 'User WS Terminal Trades' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту приватный user-канал прислал терминальное событие сделки (CONFIRMED/FAILED) — именно эти события (и только они) триггерят обновление account-state. Постоянный ноль при активной торговле — повод проверить сам WS-канал, а не только логи ошибок.',
            ru: 'Сколько раз за эту минуту приватный user-канал прислал терминальное событие сделки (CONFIRMED/FAILED) — именно эти события (и только они) триггерят обновление account-state. Постоянный ноль при активной торговле — повод проверить сам WS-канал, а не только логи ошибок.',
          },
        }),
        metric('dust_sweep_batches_total', {
          label: { en: 'Dust Sweep Batches', ru: 'Dust Sweep Batches' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту прошёл часовой dust-sweep проход, у которого нашлись реальные кандидаты на ликвидацию (не срабатывает вообще, если мусорных остатков нет).',
            ru: 'Сколько раз за эту минуту прошёл часовой dust-sweep проход, у которого нашлись реальные кандидаты на ликвидацию (не срабатывает вообще, если мусорных остатков нет).',
          },
        }),
        metric('dust_sweep_size', {
          label: { en: 'Dust Sweep Size', ru: 'Dust Sweep Size' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов было в последнем обработанном dust-sweep проходе — реальных кандидатов на ликвидацию мусорного остатка, не весь инвентарь.',
            ru: 'Сколько токенов было в последнем обработанном dust-sweep проходе — реальных кандидатов на ликвидацию мусорного остатка, не весь инвентарь.',
          },
        }),
      ],
    },
    {
      id: 'discovery',
      label: { en: 'Discovery', ru: 'Discovery' },
      metrics: [
        metric('catalog_markets_total', {
          label: { en: 'Catalog Markets Total', ru: 'Catalog Markets Total' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько всего рынков попало в последний успешно опубликованный локальный каталог V4 — уже после отсева «похоже на спорт/дату» рынков (discovery_dropped_date_like), но ещё до фильтров кандидатов (спред, объём, диапазон бида и т.д. — см. группу Candidates and Worklist). Обновляется только раз в ~30 минут, вместе с остальным discovery-циклом внешнего Live Books Fetcher-сервиса.',
            ru: 'Сколько всего рынков попало в последний успешно опубликованный локальный каталог V4 — уже после отсева «похоже на спорт/дату» рынков (discovery_dropped_date_like), но ещё до фильтров кандидатов (спред, объём, диапазон бида и т.д. — см. группу Candidates and Worklist). Обновляется только раз в ~30 минут, вместе с остальным discovery-циклом внешнего Live Books Fetcher-сервиса.',
          },
        }),
        metric('discovery_dropped_date_like', {
          label: { en: 'Discovery Dropped: Date-Like', ru: 'Discovery Dropped: Date-Like' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков в этом discovery-цикле выброшено эвристикой «похоже на ежедневный спортивный/датированный рынок» (по слагу события/рынка и тексту вопроса) — такие рынки вообще не попадают в локальный каталог V4 (catalog_markets_total), ещё до применения ценовых фильтров кандидатов.',
            ru: 'Сколько рынков в этом discovery-цикле выброшено эвристикой «похоже на ежедневный спортивный/датированный рынок» (по слагу события/рынка и тексту вопроса) — такие рынки вообще не попадают в локальный каталог V4 (catalog_markets_total), ещё до применения ценовых фильтров кандидатов.',
          },
        }),
        metric('discovery_duration_ms', {
          label: { en: 'Discovery Duration (ms)', ru: 'Discovery Duration (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд занял весь discovery-цикл целиком — от запроса Gamma-событий до публикации нового снепшота каталога. Выполняется раз в ~30 минут, независимо от reconcile-цикла. Если растёт, смотри discovery_gamma_ms/discovery_collect_ms/discovery_prices_ms/discovery_merge_ms по отдельности, чтобы понять, какой шаг замедлился.',
            ru: 'Сколько миллисекунд занял весь discovery-цикл целиком — от запроса Gamma-событий до публикации нового снепшота каталога. Выполняется раз в ~30 минут, независимо от reconcile-цикла. Если растёт, смотри discovery_gamma_ms/discovery_collect_ms/discovery_prices_ms/discovery_merge_ms по отдельности, чтобы понять, какой шаг замедлился.',
          },
        }),
        metric('discovery_gamma_ms', {
          label: { en: 'Discovery Gamma Duration (ms)', ru: 'Discovery Gamma Duration (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд заняла загрузка всех активных событий с Gamma API в этом discovery-цикле — обычно самый тяжёлый шаг, чаще всего доминирует в discovery_duration_ms.',
            ru: 'Сколько миллисекунд заняла загрузка всех активных событий с Gamma API в этом discovery-цикле — обычно самый тяжёлый шаг, чаще всего доминирует в discovery_duration_ms.',
          },
        }),
        metric('discovery_collect_ms', {
          label: { en: 'Discovery Collect Duration (ms)', ru: 'Discovery Collect Duration (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд заняли разбор полученных Gamma-событий и построение списка рынков (включая отсев date-like спортивных рынков) в этом discovery-цикле.',
            ru: 'Сколько миллисекунд заняли разбор полученных Gamma-событий и построение списка рынков (включая отсев date-like спортивных рынков) в этом discovery-цикле.',
          },
        }),
        metric('discovery_prices_ms', {
          label: { en: 'Discovery Prices Duration (ms)', ru: 'Discovery Prices Duration (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд занял первый полный проход котировок (параллельные price-запросы батчами по всем токенам нового каталога) в этом discovery-цикле Live Books Fetcher-а.',
            ru: 'Сколько миллисекунд занял первый полный проход котировок (параллельные price-запросы батчами по всем токенам нового каталога) в этом discovery-цикле Live Books Fetcher-а.',
          },
        }),
        metric('discovery_merge_ms', {
          label: { en: 'Discovery Merge Duration (ms)', ru: 'Discovery Merge Duration (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд заняло слияние полученных цен bid/ask с рядами рынков перед публикацией нового снепшота каталога — последний шаг discovery-цикла.',
            ru: 'Сколько миллисекунд заняло слияние полученных цен bid/ask с рядами рынков перед публикацией нового снепшота каталога — последний шаг discovery-цикла.',
          },
        }),
        metric('discovery_errors', {
          label: { en: 'Discovery Errors', ru: 'Discovery Errors' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько новых сбоев discovery-цикла Live Books Fetcher-а произошло с прошлого обновления кандидатов: Gamma недоступна, не удалось сохранить каталог или первый проход котировок по новому каталогу сорвался. Это счётчик сбоев, а не серия подряд. При сбое торговля продолжается по последнему успешному каталогу — ноль означает, что discovery работает исправно.',
            ru: 'Сколько новых сбоев discovery-цикла Live Books Fetcher-а произошло с прошлого обновления кандидатов: Gamma недоступна, не удалось сохранить каталог или первый проход котировок по новому каталогу сорвался. Это счётчик сбоев, а не серия подряд. При сбое торговля продолжается по последнему успешному каталогу — ноль означает, что discovery работает исправно.',
          },
        }),
      ],
    },
    {
      id: 'candidate-feed',
      label: { en: 'Candidate Feed', ru: 'Candidate Feed' },
      metrics: [
        metric('candidate_source_remote', {
          label: { en: 'Candidate Source: Remote', ru: 'Candidate Source: Remote' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Флаг режима: 1, если бот берёт кандидатов у внешнего Live Books Fetcher-сервиса (задан адрес кандидатов), и 0, если считает их локальным discovery. На боевом всегда 1.',
            ru: 'Флаг режима: 1, если бот берёт кандидатов у внешнего Live Books Fetcher-сервиса (задан адрес кандидатов), и 0, если считает их локальным discovery. На боевом всегда 1.',
          },
        }),
        metric('candidate_feed_refresh_ms', {
          label: { en: 'Candidate Feed Refresh (ms)', ru: 'Candidate Feed Refresh (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд заняло последнее обновление списка кандидатов от Live Books Fetcher-а — HTTP-запрос и разбор ответа. Обновление идёт раз в ~30 минут.',
            ru: 'Сколько миллисекунд заняло последнее обновление списка кандидатов от Live Books Fetcher-а — HTTP-запрос и разбор ответа. Обновление идёт раз в ~30 минут.',
          },
        }),
        metric('candidate_feed_generation', {
          label: { en: 'Candidate Feed Generation', ru: 'Candidate Feed Generation' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Номер поколения (generation) снепшота Live Books Fetcher-а, по которому собран текущий список кандидатов. Меняется, когда fetcher отдаёт боту новый отбор; при ответах «не изменилось» остаётся прежним.',
            ru: 'Номер поколения (generation) снепшота Live Books Fetcher-а, по которому собран текущий список кандидатов. Меняется, когда fetcher отдаёт боту новый отбор; при ответах «не изменилось» остаётся прежним.',
          },
        }),
        metric('candidate_feed_age_ms', {
          label: { en: 'Candidate Feed Age (ms)', ru: 'Candidate Feed Age (ms)' },
          color: MetricColor.Cyan700,
          aggregation: 'avg',
          description: {
            en: 'Возраст текущего снепшота кандидатов на момент обновления: сколько миллисекунд прошло с его публикации fetcher-ом. При ответах «не изменилось» растёт вместе со временем — высокое значение значит, что fetcher давно не публиковал новый отбор и бот торгует по устаревшему.',
            ru: 'Возраст текущего снепшота кандидатов на момент обновления: сколько миллисекунд прошло с его публикации fetcher-ом. При ответах «не изменилось» растёт вместе со временем — высокое значение значит, что fetcher давно не публиковал новый отбор и бот торгует по устаревшему.',
          },
        }),
        metric('candidate_feed_tokens', {
          label: { en: 'Candidate Feed Tokens', ru: 'Candidate Feed Tokens' },
          color: MetricColor.Cyan700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов (сторон рынков) в списке кандидатов, который бот получил от Live Books Fetcher-а. Ожидаемо совпадает с candidates_stage1_total (тот же отбор, но по числу реально полученных токенов) — расхождение указывало бы на рассинхрон ответа fetcher-а.',
            ru: 'Сколько токенов (сторон рынков) в списке кандидатов, который бот получил от Live Books Fetcher-а. Ожидаемо совпадает с candidates_stage1_total (тот же отбор, но по числу реально полученных токенов) — расхождение указывало бы на рассинхрон ответа fetcher-а.',
          },
        }),
        metric('candidate_feed_unchanged', {
          label: { en: 'Candidate Feed Unchanged', ru: 'Candidate Feed Unchanged' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Флаг: 1, если при последнем обновлении fetcher ответил «не изменилось» (HTTP 304 по ETag) и бот оставил прежний список кандидатов, 0 — пришёл новый список.',
            ru: 'Флаг: 1, если при последнем обновлении fetcher ответил «не изменилось» (HTTP 304 по ETag) и бот оставил прежний список кандидатов, 0 — пришёл новый список.',
          },
        }),
        metric('candidate_feed_errors', {
          label: { en: 'Candidate Feed Errors', ru: 'Candidate Feed Errors' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту обновление списка кандидатов от Live Books Fetcher-а закончилось ошибкой (сервис недоступен, таймаут, невалидный ответ). Бот при этом продолжает работать по последнему успешно полученному списку, но он стареет — смотри candidate_feed_age_ms.',
            ru: 'Сколько раз за эту минуту обновление списка кандидатов от Live Books Fetcher-а закончилось ошибкой (сервис недоступен, таймаут, невалидный ответ). Бот при этом продолжает работать по последнему успешно полученному списку, но он стареет — смотри candidate_feed_age_ms.',
          },
        }),
      ],
    },
    {
      id: 'redeem',
      label: { en: 'Redeem', ru: 'Redeem' },
      metrics: [
        metric('redeem_sweep_redeemable_found', {
          label: { en: 'Redeem: Redeemable Found', ru: 'Redeem: Redeemable Found' },
          color: MetricColor.Teal700,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько позиций на закрытых (resolved) рынках нашёл последний redeem-проход и попытался закрыть через relayer. Проход идёт раз в несколько минут; если закрывать нечего, метрика не публикуется.',
            ru: 'Сколько позиций на закрытых (resolved) рынках нашёл последний redeem-проход и попытался закрыть через relayer. Проход идёт раз в несколько минут; если закрывать нечего, метрика не публикуется.',
          },
        }),
        metric('redeem_sweep_redeemed_total', {
          label: { en: 'Redeem: Redeemed', ru: 'Redeem: Redeemed' },
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько позиций redeem-проход успешно закрыл за эту минуту — деньги по ним вернулись на счёт.',
            ru: 'Сколько позиций redeem-проход успешно закрыл за эту минуту — деньги по ним вернулись на счёт.',
          },
        }),
        metric('redeem_sweep_failed_total', {
          label: { en: 'Redeem: Failed', ru: 'Redeem: Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько позиций redeem-проход не смог закрыть за эту минуту. Позиция остаётся и будет повторена следующим проходом.',
            ru: 'Сколько позиций redeem-проход не смог закрыть за эту минуту. Позиция остаётся и будет повторена следующим проходом.',
          },
        }),
        metric('redeem_sweep_fetch_failed_total', {
          label: { en: 'Redeem: Fetch Failed', ru: 'Redeem: Fetch Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту redeem-проход не смог получить список позиций из Data API — в этом проходе ничего не закрывалось.',
            ru: 'Сколько раз за эту минуту redeem-проход не смог получить список позиций из Data API — в этом проходе ничего не закрывалось.',
          },
        }),
        metric('redeem_sweep_ms', {
          label: { en: 'Redeem Sweep Duration (ms)', ru: 'Redeem Sweep Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд занял последний redeem-проход, у которого были позиции на закрытие. Позиции закрываются строго по одной, поэтому время растёт пропорционально их числу.',
            ru: 'Сколько миллисекунд занял последний redeem-проход, у которого были позиции на закрытие. Позиции закрываются строго по одной, поэтому время растёт пропорционально их числу.',
          },
        }),
      ],
    },
    {
      id: 'candidates',
      label: { en: 'Candidates and Worklist', ru: 'Candidates and Worklist' },
      metrics: [
        metric('candidates_stage1_total', {
          label: { en: 'Candidates: Stage 1 Total', ru: 'Candidates: Stage 1 Total' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько пар «рынок+сторона» (Yes и No считаются отдельно) из текущего каталога (catalog_markets_total) проходят грубый фильтр уровня 1 — диапазон бида, наивный спред топ-бид/топ-аск, объём, сроки до резолва и возраст рынка. Считается внешним Live Books Fetcher-сервисом на его собственном ~30-минутном цикле отбора, бот только публикует присланное значение. Разбивка по причинам отсева — в группе Drop Reasons.',
            ru: 'Сколько пар «рынок+сторона» (Yes и No считаются отдельно) из текущего каталога (catalog_markets_total) проходят грубый фильтр уровня 1 — диапазон бида, наивный спред топ-бид/топ-аск, объём, сроки до резолва и возраст рынка. Считается внешним Live Books Fetcher-сервисом на его собственном ~30-минутном цикле отбора, бот только публикует присланное значение. Разбивка по причинам отсева — в группе Drop Reasons.',
          },
        }),
        metric('candidates_stage2_total', {
          label: { en: 'Candidates: Stage 2 Total', ru: 'Candidates: Stage 2 Total' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько кандидатов уровня 1 за последний полный проход циклического round-robin обхода (plans/44) прошли живую проверку эффективного спреда — реальную разницу между ценой продажи и ценой покупки на том же стакане, что бот использует для размещения ордеров, а не наивный топ-бид/топ-аск. До plans/44 считалось по одному событийному hot-batch (частичная, нерепрезентативная выборка); теперь — по всей вселенной токенов за проход целиком, публикуется одним гейджем по завершении прохода.',
            ru: 'Сколько кандидатов уровня 1 за последний полный проход циклического round-robin обхода (plans/44) прошли живую проверку эффективного спреда — реальную разницу между ценой продажи и ценой покупки на том же стакане, что бот использует для размещения ордеров, а не наивный топ-бид/топ-аск. До plans/44 считалось по одному событийному hot-batch (частичная, нерепрезентативная выборка); теперь — по всей вселенной токенов за проход целиком, публикуется одним гейджем по завершении прохода.',
          },
        }),
        metric('candidates_stage2_effective_spread_avg_pts', {
          label: { en: 'Effective Spread: Avg (pts)', ru: 'Effective Spread: Avg (pts)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Средний реальный (эффективный) спред в пунктах по кандидатам уровня 1 за последний полный проход round-robin обхода — диагностика, не влияет на торговые решения. Кандидаты, у которых спред не измерить (нет стакана или очередь перед ценой слишком глубокая), в среднее не входят. Публикуется, только если в проходе был хотя бы один кандидат с измеримым спредом.',
            ru: 'Средний реальный (эффективный) спред в пунктах по кандидатам уровня 1 за последний полный проход round-robin обхода — диагностика, не влияет на торговые решения. Кандидаты, у которых спред не измерить (нет стакана или очередь перед ценой слишком глубокая), в среднее не входят. Публикуется, только если в проходе был хотя бы один кандидат с измеримым спредом.',
          },
        }),
        metric('candidates_stage2_effective_spread_min_pts', {
          label: { en: 'Effective Spread: Min (pts)', ru: 'Effective Spread: Min (pts)' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Минимальный реальный (эффективный) спред в пунктах по кандидатам уровня 1 за последний полный проход round-robin обхода — худший случай за проход. Кандидаты, у которых спред не измерить (нет стакана или слишком глубокая очередь), не учитываются. Публикуется, только если в проходе был хотя бы один кандидат с измеримым спредом.',
            ru: 'Минимальный реальный (эффективный) спред в пунктах по кандидатам уровня 1 за последний полный проход round-robin обхода — худший случай за проход. Кандидаты, у которых спред не измерить (нет стакана или слишком глубокая очередь), не учитываются. Публикуется, только если в проходе был хотя бы один кандидат с измеримым спредом.',
          },
        }),
        metric('legacy_positions', {
          label: { en: 'Legacy Positions', ru: 'Legacy Positions' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков за последний полный проход round-robin обхода (plans/44) больше НЕ входят в кандидаты уровня 1 (не проходят фильтры на новый вход), но у бота там либо открытая позиция, либо открытый ордер — и поэтому их всё равно нужно сопровождать, например выставить продажу, чтобы выйти из позиции. Это нормально и ожидаемо: бот не бросает уже купленное только потому, что рынок перестал быть «привлекательным» для новых покупок.',
            ru: 'Сколько рынков за последний полный проход round-robin обхода (plans/44) больше НЕ входят в кандидаты уровня 1 (не проходят фильтры на новый вход), но у бота там либо открытая позиция, либо открытый ордер — и поэтому их всё равно нужно сопровождать, например выставить продажу, чтобы выйти из позиции. Это нормально и ожидаемо: бот не бросает уже купленное только потому, что рынок перестал быть «привлекательным» для новых покупок.',
          },
        }),
        metric('books_missing', {
          label: { en: 'Missing Books', ru: 'Missing Books' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько рынков за последний полный проход round-robin обхода не удалось получить «стакан» (книгу заявок — текущие цены покупки/продажи других участников). Без стакана бот физически не может принять решение по такому рынку — он просто пропускается в этом проходе. Большое, но СТАБИЛЬНОЕ значение — это не авария (часть рынков в рабочем списке уже неактивна или малоликвидна); внимания заслуживает только резкий внезапный рост.',
            ru: 'Сколько рынков за последний полный проход round-robin обхода не удалось получить «стакан» (книгу заявок — текущие цены покупки/продажи других участников). Без стакана бот физически не может принять решение по такому рынку — он просто пропускается в этом проходе. Большое, но СТАБИЛЬНОЕ значение — это не авария (часть рынков в рабочем списке уже неактивна или малоликвидна); внимания заслуживает только резкий внезапный рост.',
          },
        }),
        metric('filtered_out', {
          label: { en: 'Filtered Out', ru: 'Filtered Out' },
          color: MetricColor.Slate500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько рынков за последнюю минуту бот пропустил из-за отладочной настройки — она включается вручную, чтобы временно погонять бота только на нескольких выбранных рынках, а не на всём списке кандидатов. Ноль означает, что настройка выключена и бот работает как обычно, по всему списку.',
            ru: 'Сколько рынков за последнюю минуту бот пропустил из-за отладочной настройки — она включается вручную, чтобы временно погонять бота только на нескольких выбранных рынках, а не на всём списке кандидатов. Ноль означает, что настройка выключена и бот работает как обычно, по всему списку.',
          },
        }),
        metric('sell_coverage_covered_shares', {
          label: { en: 'Sell Coverage: Covered (shares)', ru: 'Sell Coverage: Covered (shares)' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          description: {
            en: 'За последний полный проход round-robin обхода: сколько купленных контрактов сейчас реально защищено живой заявкой на продажу (полностью или частично покрывает объём позиции). Не требует стакана и не стоит дополнительных REST-запросов — считается по уже загруженным данным об ордерах и позициях.',
            ru: 'За последний полный проход round-robin обхода: сколько купленных контрактов сейчас реально защищено живой заявкой на продажу (полностью или частично покрывает объём позиции). Не требует стакана и не стоит дополнительных REST-запросов — считается по уже загруженным данным об ордерах и позициях.',
          },
        }),
        metric('sell_coverage_uncovered_shares', {
          label: { en: 'Sell Coverage: Uncovered (shares)', ru: 'Sell Coverage: Uncovered (shares)' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          description: {
            en: 'За последний полный проход round-robin обхода: сколько купленных контрактов сейчас НЕ покрыто живой заявкой на продажу — либо заявки нет вообще, либо её размер меньше объёма позиции. Устойчиво ненулевое значение стоит проверить — обычно это временное состояние сразу после покупки, до того как sell-заявка выставлена.',
            ru: 'За последний полный проход round-robin обхода: сколько купленных контрактов сейчас НЕ покрыто живой заявкой на продажу — либо заявки нет вообще, либо её размер меньше объёма позиции. Устойчиво ненулевое значение стоит проверить — обычно это временное состояние сразу после покупки, до того как sell-заявка выставлена.',
          },
        }),
      ],
    },
    {
      id: 'drop-reasons',
      label: { en: 'Drop Reasons', ru: 'Drop Reasons' },
      metrics: [
        metric('candidates_stage1_dropped_no_price', {
          label: { en: 'Dropped: No Price', ru: 'Dropped: No Price' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что по ним нет валидной цены — цена покупки или продажи отсутствует, либо цена покупки оказалась выше цены продажи. Без корректной цены оценить рынок невозможно.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что по ним нет валидной цены — цена покупки или продажи отсутствует, либо цена покупки оказалась выше цены продажи. Без корректной цены оценить рынок невозможно.',
          },
        }),
        metric('candidates_stage1_dropped_bid_range', {
          label: { en: 'Dropped: Bid Range', ru: 'Dropped: Bid Range' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что текущая цена покупки находится за пределами разрешённого диапазона входа V4 — рынок либо слишком дорогой, либо слишком дешёвый по текущим настройкам стратегии.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что текущая цена покупки находится за пределами разрешённого диапазона входа V4 — рынок либо слишком дорогой, либо слишком дешёвый по текущим настройкам стратегии.',
          },
        }),
        metric('candidates_stage1_dropped_spread', {
          label: { en: 'Dropped: Spread', ru: 'Dropped: Spread' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что наивный спред (разница между топ-ценой покупки и топ-ценой продажи) меньше минимального порога. Это только грубая предварительная отсечка — окончательное решение по факту принимает живая проверка эффективного спреда уровня 2 (candidates_stage2_total).',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что наивный спред (разница между топ-ценой покупки и топ-ценой продажи) меньше минимального порога. Это только грубая предварительная отсечка — окончательное решение по факту принимает живая проверка эффективного спреда уровня 2 (candidates_stage2_total).',
          },
        }),
        metric('candidates_stage1_dropped_volume', {
          label: { en: 'Dropped: Volume', ru: 'Dropped: Volume' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что объём торгов по ним меньше минимально допустимого — слишком тихий рынок, чтобы безопасно входить и выходить из позиции.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что объём торгов по ним меньше минимально допустимого — слишком тихий рынок, чтобы безопасно входить и выходить из позиции.',
          },
        }),
        metric('candidates_stage1_dropped_days_to_end', {
          label: { en: 'Dropped: Days to End', ru: 'Dropped: Days to End' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что до завершения события осталось меньше минимально нужного количества дней. Рынки без даты завершения вообще сюда не попадают — для них отдельная причина, candidates_stage1_dropped_missing_dates.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что до завершения события осталось меньше минимально нужного количества дней. Рынки без даты завершения вообще сюда не попадают — для них отдельная причина, candidates_stage1_dropped_missing_dates.',
          },
        }),
        metric('candidates_stage1_dropped_missing_dates', {
          label: { en: 'Dropped: Missing Dates', ru: 'Dropped: Missing Dates' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что у рынка вообще нет даты начала или даты завершения. Раньше такие рынки тихо смешивались с «резолвится слишком скоро» под одной меткой — теперь видно отдельно.',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что у рынка вообще нет даты начала или даты завершения. Раньше такие рынки тихо смешивались с «резолвится слишком скоро» под одной меткой — теперь видно отдельно.',
          },
        }),
        metric('candidates_stage1_dropped_market_age', {
          label: { en: 'Dropped: Market Age', ru: 'Dropped: Market Age' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что сам рынок слишком молодой, создан совсем недавно — у новых рынков обычно ещё нестабильные цены, и бот выжидает, пока рынок «устоится».',
            ru: 'Сколько сторон рынка было отброшено уровнем 1 в последнем цикле отбора (~30 минут), потому что сам рынок слишком молодой, создан совсем недавно — у новых рынков обычно ещё нестабильные цены, и бот выжидает, пока рынок «устоится».',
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
            en: 'Сколько ордеров (заявок на покупку или продажу) бот сейчас считает открытыми на бирже Polymarket. Это память бота, а не ответ биржи: она меняется по WS-событиям, по точным ответам биржи на постановку/отмену и по точечной проверке; периодический REST-обход её только сверяет (см. orders_audit_extra_in_cache и orders_audit_missing_in_cache). Разбивка на покупку и продажу — в orders_buy и orders_sell.',
            ru: 'Сколько ордеров (заявок на покупку или продажу) бот сейчас считает открытыми на бирже Polymarket. Это память бота, а не ответ биржи: она меняется по WS-событиям, по точным ответам биржи на постановку/отмену и по точечной проверке; периодический REST-обход её только сверяет (см. orders_audit_extra_in_cache и orders_audit_missing_in_cache). Разбивка на покупку и продажу — в orders_buy и orders_sell.',
          },
        }),
        metric('orders_buy', {
          label: { en: 'Buy Orders', ru: 'Buy Orders' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько именно заявок на покупку сейчас стоит открытыми на бирже. Каждая такая заявка — это попытка бота купить контракты на каком-то рынке по конкретной цене, которая ещё не исполнилась.',
            ru: 'Сколько именно заявок на покупку сейчас стоит открытыми на бирже. Каждая такая заявка — это попытка бота купить контракты на каком-то рынке по конкретной цене, которая ещё не исполнилась.',
          },
        }),
        metric('orders_sell', {
          label: { en: 'Sell Orders', ru: 'Sell Orders' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько именно заявок на продажу стоит открытыми на бирже. На минутном графике — текущее значение, на 5-минутных карточках, часовом и дневном — максимум за период. Каждая такая заявка защищает уже купленную ботом позицию — она выставлена, чтобы при подходящей цене продать то, что уже куплено.',
            ru: 'Сколько именно заявок на продажу стоит открытыми на бирже. На минутном графике — текущее значение, на 5-минутных карточках, часовом и дневном — максимум за период. Каждая такая заявка защищает уже купленную ботом позицию — она выставлена, чтобы при подходящей цене продать то, что уже куплено.',
          },
        }),
        metric('orders_buy_shares', {
          label: { en: 'Buy Orders: Shares', ru: 'Buy Orders: Shares' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Суммарный объём в контрактах по всем открытым заявкам на покупку прямо сейчас.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на покупку прямо сейчас.',
          },
        }),
        metric('orders_sell_shares', {
          label: { en: 'Sell Orders: Shares', ru: 'Sell Orders: Shares' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          description: {
            en: 'Суммарный объём в контрактах по всем открытым заявкам на продажу прямо сейчас.',
            ru: 'Суммарный объём в контрактах по всем открытым заявкам на продажу прямо сейчас.',
          },
        }),
        metric('orders_buy_unique', {
          label: { en: 'Buy Orders: Unique Markets', ru: 'Buy Orders: Unique Markets' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разных рынков сейчас покрыто хотя бы одной заявкой на покупку (без учёта дублей — см. orders_buy_duplicates).',
            ru: 'Сколько разных рынков сейчас покрыто хотя бы одной заявкой на покупку (без учёта дублей — см. orders_buy_duplicates).',
          },
        }),
        metric('orders_sell_unique', {
          label: { en: 'Sell Orders: Unique Markets', ru: 'Sell Orders: Unique Markets' },
          color: MetricColor.Blue400,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разных рынков сейчас покрыто хотя бы одной заявкой на продажу (без учёта дублей — см. orders_sell_duplicates).',
            ru: 'Сколько разных рынков сейчас покрыто хотя бы одной заявкой на продажу (без учёта дублей — см. orders_sell_duplicates).',
          },
        }),
        metric('orders_buy_duplicates', {
          label: { en: 'Buy Orders: Duplicates', ru: 'Buy Orders: Duplicates' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько лишних заявок на покупку сверх одной на рынок сейчас стоит открытыми (orders_buy минус orders_buy_unique) — не ошибка сама по себе, дубли ещё предстоит обнаружить и отменить (см. duplicate_orders_canceled), это просто текущий снэпшот их количества.',
            ru: 'Сколько лишних заявок на покупку сверх одной на рынок сейчас стоит открытыми (orders_buy минус orders_buy_unique) — не ошибка сама по себе, дубли ещё предстоит обнаружить и отменить (см. duplicate_orders_canceled), это просто текущий снэпшот их количества.',
          },
        }),
        metric('orders_sell_duplicates', {
          label: { en: 'Sell Orders: Duplicates', ru: 'Sell Orders: Duplicates' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'То же самое, что orders_buy_duplicates, но для заявок на продажу.',
            ru: 'То же самое, что orders_buy_duplicates, но для заявок на продажу.',
          },
        }),
        metric('trade_post', {
          label: { en: 'Post Actions', ru: 'Post Actions' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку или продажу бот реально успешно выставил на биржу — запрос принят биржей. Считает и совсем новые заявки, и те, что появились после переустановки уже стоящей заявки. Это факт выполнения, в отличие от решений buy_place/sell_place (они считают намерение); раздельно по сторонам — в buy_place_confirmed и sell_place_confirmed.',
            ru: 'Сколько заявок на покупку или продажу бот реально успешно выставил на биржу — запрос принят биржей. Считает и совсем новые заявки, и те, что появились после переустановки уже стоящей заявки. Это факт выполнения, в отличие от решений buy_place/sell_place (они считают намерение); раздельно по сторонам — в buy_place_confirmed и sell_place_confirmed.',
          },
        }),
        metric('trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Cancel Actions' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько заявок бот реально успешно отменил на бирже одной отдельной отменой (решение stop) либо отменой sell-заявки без выставления замены. Переустановка заявки (отмена и новая постановка), доведённая до конца, считается одним trade_post, а не отменой; раздельно по сторонам — в buy_cancel_confirmed и sell_cancel_confirmed.',
            ru: 'Сколько заявок бот реально успешно отменил на бирже одной отдельной отменой (решение stop) либо отменой sell-заявки без выставления замены. Переустановка заявки (отмена и новая постановка), доведённая до конца, считается одним trade_post, а не отменой; раздельно по сторонам — в buy_cancel_confirmed и sell_cancel_confirmed.',
          },
        }),
        metric('duplicate_orders_canceled', {
          label: { en: 'Duplicate Orders Canceled', ru: 'Duplicate Orders Canceled' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько дублирующих ордеров (несколько живых заявок на одну и ту же сторону одного рынка) бот сам обнаружил и успешно отменил за эту минуту. Ноль — дублей не было. Само наличие дублей — признак гонки между параллельными обработками или сбоя API биржи, а не штатное поведение.',
            ru: 'Сколько дублирующих ордеров (несколько живых заявок на одну и ту же сторону одного рынка) бот сам обнаружил и успешно отменил за эту минуту. Ноль — дублей не было. Само наличие дублей — признак гонки между параллельными обработками или сбоя API биржи, а не штатное поведение.',
          },
        }),
        metric('duplicate_orders_not_confirmed', {
          label: { en: 'Duplicate Orders Cancel Not Confirmed', ru: 'Duplicate Orders Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить обнаруженный дублирующий ордер биржа не подтвердила (запрос прошёл, но статус остался неясен). Токен в этом случае временно приостанавливается до WS-события по этому ордеру или точечной проверки на бирже (см. account_state_pending_confirmation_total) — реальное состояние неизвестно, полагаться на локальный кэш нельзя.',
            ru: 'Сколько попыток отменить обнаруженный дублирующий ордер биржа не подтвердила (запрос прошёл, но статус остался неясен). Токен в этом случае временно приостанавливается до WS-события по этому ордеру или точечной проверки на бирже (см. account_state_pending_confirmation_total) — реальное состояние неизвестно, полагаться на локальный кэш нельзя.',
          },
        }),
        metric('duplicate_orders_cancel_refused', {
          label: { en: 'Duplicate Orders Cancel Refused', ru: 'Duplicate Orders Cancel Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить дублирующий ордер биржа явно отклонила (HTTP 4xx/429, 503 «cancels are disabled») либо отмена была придержана локальными воротами на время остановки отмен. Это точное «нет»: ордер остался как был, токен не паузится. Дубль будет отменён при ближайшей возможности.',
            ru: 'Сколько попыток отменить дублирующий ордер биржа явно отклонила (HTTP 4xx/429, 503 «cancels are disabled») либо отмена была придержана локальными воротами на время остановки отмен. Это точное «нет»: ордер остался как был, токен не паузится. Дубль будет отменён при ближайшей возможности.',
          },
        }),
        metric('duplicate_orders_already_gone', {
          label: { en: 'Duplicate Orders Already Gone', ru: 'Duplicate Orders Already Gone' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько «дублей» биржа назвала уже несуществующими («order can\'t be found» — отменён или исполнен раньше). Запись просто убирается из кэша: это была устаревшая запись в памяти бота, а не реальный второй ордер.',
            ru: 'Сколько «дублей» биржа назвала уже несуществующими («order can\'t be found» — отменён или исполнен раньше). Запись просто убирается из кэша: это была устаревшая запись в памяти бота, а не реальный второй ордер.',
          },
        }),
        metric('orders_audit_extra_in_cache', {
          label: { en: 'Orders Audit: Extra In Cache', ru: 'Orders Audit: Extra In Cache' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Итог последнего REST-аудита (раз в 4 часа и после реконнекта WS): сколько ордеров бот держит в памяти всё время обхода, а биржа в списке открытых их не показала. Аудит только сверяет и ничего не меняет. Устойчиво ненулевое значение — потерянные WS-события; такой ордер уйдёт при первой отмене по нему («can\'t be found»).',
            ru: 'Итог последнего REST-аудита (раз в 4 часа и после реконнекта WS): сколько ордеров бот держит в памяти всё время обхода, а биржа в списке открытых их не показала. Аудит только сверяет и ничего не меняет. Устойчиво ненулевое значение — потерянные WS-события; такой ордер уйдёт при первой отмене по нему («can\'t be found»).',
          },
        }),
        metric('orders_audit_missing_in_cache', {
          label: { en: 'Orders Audit: Missing In Cache', ru: 'Orders Audit: Missing In Cache' },
          color: MetricColor.Red600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Итог последнего REST-аудита: сколько ордеров биржа показала открытыми, а в памяти бота их не было. Ноль — норма. Ненулевое значение — бот не знает о части своих ордеров (потерянное WS-событие или потерянный ответ на постановку); ID-примеры пишутся в лог (orders_audited, missing_sample). Список биржи под нагрузкой отстаёт, поэтому единичные значения — не повод для тревоги.',
            ru: 'Итог последнего REST-аудита: сколько ордеров биржа показала открытыми, а в памяти бота их не было. Ноль — норма. Ненулевое значение — бот не знает о части своих ордеров (потерянное WS-событие или потерянный ответ на постановку); ID-примеры пишутся в лог (orders_audited, missing_sample). Список биржи под нагрузкой отстаёт, поэтому единичные значения — не повод для тревоги.',
          },
        }),
        metric('duplicate_orders_cancel_failed', {
          label: { en: 'Duplicate Orders Cancel Failed', ru: 'Duplicate Orders Cancel Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько попыток отменить обнаруженный дублирующий ордер закончились транспортной ошибкой (запрос ушёл, но внятного ответа нет: обрыв, таймаут). Токен при этом ставится на паузу до WS-события по ордеру или точечной проверки (см. account_state_pending_confirmation_total); лишняя заявка может остаться, пока исход не прояснится.',
            ru: 'Сколько попыток отменить обнаруженный дублирующий ордер закончились транспортной ошибкой (запрос ушёл, но внятного ответа нет: обрыв, таймаут). Токен при этом ставится на паузу до WS-события по ордеру или точечной проверки (см. account_state_pending_confirmation_total); лишняя заявка может остаться, пока исход не прояснится.',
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
            en: 'Сколько раз за эту минуту бот принял решение поставить новую заявку на покупку на рынке, где открытой заявки на покупку не было. Это счётчик решений: считается в момент решения, даже если биржа потом отказала (фактически выставленные — buy_place_confirmed). Ноль — нормально, если все целевые позиции уже набраны или подходящих новых рынков нет.',
            ru: 'Сколько раз за эту минуту бот принял решение поставить новую заявку на покупку на рынке, где открытой заявки на покупку не было. Это счётчик решений: считается в момент решения, даже если биржа потом отказала (фактически выставленные — buy_place_confirmed). Ноль — нормально, если все целевые позиции уже набраны или подходящих новых рынков нет.',
          },
        }),
        metric('buy_keep', {
          label: { en: 'Buy Keep', ru: 'Buy Keep' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот при проверке токена оставил стоящую заявку на покупку без изменений, потому что цена и размер всё ещё подходящие. Одна и та же заявка считается при каждой проверке (каждый проход round-robin), поэтому число зависит от размера вселенной. Большое значение — признак стабильности рынка, а не проблема.',
            ru: 'Сколько раз за эту минуту бот при проверке токена оставил стоящую заявку на покупку без изменений, потому что цена и размер всё ещё подходящие. Одна и та же заявка считается при каждой проверке (каждый проход round-robin), поэтому число зависит от размера вселенной. Большое значение — признак стабильности рынка, а не проблема.',
          },
        }),
        metric('buy_replace', {
          label: { en: 'Buy Replace', ru: 'Buy Replace' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот решил отменить и переставить стоящую заявку на покупку заново — по новой цене или с новым размером (подробности — в группе Buy: Reasons). Как и buy_place, считает решения, а не завершённые переустановки.',
            ru: 'Сколько раз за эту минуту бот решил отменить и переставить стоящую заявку на покупку заново — по новой цене или с новым размером (подробности — в группе Buy: Reasons). Как и buy_place, считает решения, а не завершённые переустановки.',
          },
        }),
        metric('buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Buy Blocked' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот хотел поставить или поддержать заявку на покупку, но не смог — конкретная причина в группе Buy: Reasons.',
            ru: 'Сколько раз за эту минуту бот хотел поставить или поддержать заявку на покупку, но не смог — конкретная причина в группе Buy: Reasons.',
          },
        }),
        metric('buy_stop', {
          label: { en: 'Buy Stop', ru: 'Buy Stop' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот решил не покупать на токене и снять его заявку на покупку, если она есть: нужный размер уже набран, рынок выпал из кандидатов, токен в чёрном списке, спред схлопнулся, очередь слишком глубокая или включён cash-floor guard. Считает решения по каждому токену при каждой проверке, а не только реальные отмены. Точная причина — в группе Buy: Reasons.',
            ru: 'Сколько раз за эту минуту бот решил не покупать на токене и снять его заявку на покупку, если она есть: нужный размер уже набран, рынок выпал из кандидатов, токен в чёрном списке, спред схлопнулся, очередь слишком глубокая или включён cash-floor guard. Считает решения по каждому токену при каждой проверке, а не только реальные отмены. Точная причина — в группе Buy: Reasons.',
          },
        }),
        metric('buy_place_refused', {
          label: { en: 'Buy Place Refused', ru: 'Buy Place Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз биржа явно отказала в постановке заявки на покупку (HTTP 4xx/429, 503 с известным телом про остановку торгов) — точное «нет»: ничего не выставлено, токен не паузится и не уходит в backoff, торговля продолжится сразу после сбоя. Отличается от buy_place_not_confirmed, где ответа нет вовсе.',
            ru: 'Сколько раз биржа явно отказала в постановке заявки на покупку (HTTP 4xx/429, 503 с известным телом про остановку торгов) — точное «нет»: ничего не выставлено, токен не паузится и не уходит в backoff, торговля продолжится сразу после сбоя. Отличается от buy_place_not_confirmed, где ответа нет вовсе.',
          },
        }),
        metric('buy_place_not_confirmed', {
          label: { en: 'Buy Place Not Confirmed', ru: 'Buy Place Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз постановка заявки на покупку закончилась без внятного ответа биржи (обрыв, таймаут, голая 500) — ордер мог быть принят. Токен ставится на паузу до WS-события или точечной проверки на бирже (см. account_state_pending_confirmation_total).',
            ru: 'Сколько раз постановка заявки на покупку закончилась без внятного ответа биржи (обрыв, таймаут, голая 500) — ордер мог быть принят. Токен ставится на паузу до WS-события или точечной проверки на бирже (см. account_state_pending_confirmation_total).',
          },
        }),
        metric('buy_cancel_refused', {
          label: { en: 'Buy Cancel Refused', ru: 'Buy Cancel Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз биржа явно отказала в отмене заявки на покупку, либо отмена была придержана локальными воротами на время «cancels are disabled». Ордер остался как был, токен не паузится.',
            ru: 'Сколько раз биржа явно отказала в отмене заявки на покупку, либо отмена была придержана локальными воротами на время «cancels are disabled». Ордер остался как был, токен не паузится.',
          },
        }),
        metric('buy_cancel_not_confirmed', {
          label: { en: 'Buy Cancel Not Confirmed', ru: 'Buy Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз отмена заявки на покупку не получила внятного ответа (обрыв, таймаут, голая 500, отмена не подтверждена по ID) — ордер мог остаться живым. Токен ставится на паузу до WS-события или точечной проверки на бирже.',
            ru: 'Сколько раз отмена заявки на покупку не получила внятного ответа (обрыв, таймаут, голая 500, отмена не подтверждена по ID) — ордер мог остаться живым. Токен ставится на паузу до WS-события или точечной проверки на бирже.',
          },
        }),
        metric('buy_cancel_already_gone', {
          label: { en: 'Buy Cancel Already Gone', ru: 'Buy Cancel Already Gone' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз при отмене заявки на покупку биржа ответила «order can\'t be found» — ордер уже отменён или исполнен. Запись убирается из кэша, а замена (если она была) ставится дальше.',
            ru: 'Сколько раз при отмене заявки на покупку биржа ответила «order can\'t be found» — ордер уже отменён или исполнен. Запись убирается из кэша, а замена (если она была) ставится дальше.',
          },
        }),
        metric('buy_place_confirmed', {
          label: { en: 'Buy Place Confirmed', ru: 'Buy Place Confirmed' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку биржа реально приняла за эту минуту — новая постановка или постановка после переустановки. Факт выполнения, в отличие от решения buy_place.',
            ru: 'Сколько заявок на покупку биржа реально приняла за эту минуту — новая постановка или постановка после переустановки. Факт выполнения, в отличие от решения buy_place.',
          },
        }),
        metric('buy_place_rejected', {
          label: { en: 'Buy Place Rejected', ru: 'Buy Place Rejected' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз биржа отклонила постановку заявки на покупку по понятной причине: не хватило баланса, дубликат ордера, нарушение tick size или неизвестный токен. Каждый такой отказ запускает backoff для токена (buy_backoff_active), а tick size и неизвестный токен ещё и отправляют его в чёрный список (blacklisted_entries). Нехватка баланса отдельно — в buy_exchange_rejected_insufficient_balance.',
            ru: 'Сколько раз биржа отклонила постановку заявки на покупку по понятной причине: не хватило баланса, дубликат ордера, нарушение tick size или неизвестный токен. Каждый такой отказ запускает backoff для токена (buy_backoff_active), а tick size и неизвестный токен ещё и отправляют его в чёрный список (blacklisted_entries). Нехватка баланса отдельно — в buy_exchange_rejected_insufficient_balance.',
          },
        }),
        metric('buy_place_blocked_invalid_request', {
          label: { en: 'Buy Place Blocked: Invalid Request', ru: 'Buy Place Blocked: Invalid Request' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз постановка заявки на покупку упала ещё в самом боте, до обращения к бирже: некорректный token ID, цена или объём, не приводимые к допустимым значениям, или ошибка подписи. Ордер заведомо не выставлен, токен не паузится.',
            ru: 'Сколько раз постановка заявки на покупку упала ещё в самом боте, до обращения к бирже: некорректный token ID, цена или объём, не приводимые к допустимым значениям, или ошибка подписи. Ордер заведомо не выставлен, токен не паузится.',
          },
        }),
        metric('buy_cancel_confirmed', {
          label: { en: 'Buy Cancel Confirmed', ru: 'Buy Cancel Confirmed' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку биржа подтвердила отменёнными отдельной отменой (решение stop, в том числе массовая отмена cash-floor guard). Отмена внутри переустановки сюда не входит — такая переустановка считается в buy_place_confirmed.',
            ru: 'Сколько заявок на покупку биржа подтвердила отменёнными отдельной отменой (решение stop, в том числе массовая отмена cash-floor guard). Отмена внутри переустановки сюда не входит — такая переустановка считается в buy_place_confirmed.',
          },
        }),
        metric('buy_cancel_transport_error', {
          label: { en: 'Buy Cancel Transport Error', ru: 'Buy Cancel Transport Error' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз запрос отмены заявки на покупку (отдельной или внутри переустановки) закончился транспортной ошибкой — обрыв или таймаут без ответа биржи. Ордер мог остаться живым, токен ставится на паузу до WS-события или точечной проверки.',
            ru: 'Сколько раз запрос отмены заявки на покупку (отдельной или внутри переустановки) закончился транспортной ошибкой — обрыв или таймаут без ответа биржи. Ордер мог остаться живым, токен ставится на паузу до WS-события или точечной проверки.',
          },
        }),
        metric('buy_backoff_active', {
          label: { en: 'Buy Backoff Active', ru: 'Buy Backoff Active' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разных рынков прямо сейчас находятся под активным backoff на стороне покупки — бот временно ничего там не ставит после отказов биржи (buy_place_rejected). Каждый новый отказ подряд удлиняет паузу по ряду Фибоначчи в минутах (до суток), успешная постановка сбрасывает счёт; пауза истекает сама.',
            ru: 'Сколько разных рынков прямо сейчас находятся под активным backoff на стороне покупки — бот временно ничего там не ставит после отказов биржи (buy_place_rejected). Каждый новый отказ подряд удлиняет паузу по ряду Фибоначчи в минутах (до суток), успешная постановка сбрасывает счёт; пауза истекает сама.',
          },
        }),
        metric('blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Blacklisted Entries' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько токенов сейчас в «чёрном списке» на покупку — биржа ответила на ордер по ним нарушением tick size или «неизвестный токен». Из списка токен не выходит до перезапуска бота: для него покупки (а при invalid token — и продажи) остановлены насовсем. Защитный механизм; растущее число значит, что в кандидатах появляются токены, с которыми биржа не работает.',
            ru: 'Сколько токенов сейчас в «чёрном списке» на покупку — биржа ответила на ордер по ним нарушением tick size или «неизвестный токен». Из списка токен не выходит до перезапуска бота: для него покупки (а при invalid token — и продажи) остановлены насовсем. Защитный механизм; растущее число значит, что в кандидатах появляются токены, с которыми биржа не работает.',
          },
        }),
        metric('capital_preservation_active', {
          label: { en: 'Capital Preservation Active', ru: 'Capital Preservation Active' },
          color: MetricColor.Orange600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Флаг cash-floor guard: 1, если баланс (collateral_balance) упал до нулевой ступени лестницы CASH_PRICE_LADDER, на которой цена входа равна 0, — новые покупки заблокированы, а при каждом обновлении account-state бот снимает все стоящие BUY-ордера. 0 в норме. Возврат на ступень выше — только когда баланс превысит её порог на буфер CASH_LADDER_RESUME_BUFFER_USD.',
            ru: 'Флаг cash-floor guard: 1, если баланс (collateral_balance) упал до нулевой ступени лестницы CASH_PRICE_LADDER, на которой цена входа равна 0, — новые покупки заблокированы, а при каждом обновлении account-state бот снимает все стоящие BUY-ордера. 0 в норме. Возврат на ступень выше — только когда баланс превысит её порог на буфер CASH_LADDER_RESUME_BUFFER_USD.',
          },
        }),
      ],
    },
    {
      id: 'buy-reasons',
      label: { en: 'Buy: Reasons', ru: 'Buy: Reasons' },
      metrics: [
        metric('buy_blocked_no_book', {
          label: { en: 'Buy Blocked: No Book', ru: 'Buy Blocked: No Book' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз бот не смог поставить или обновить заявку на покупку, потому что не было доступного стакана продавцов по этому рынку — без него непонятно, по какой цене безопасно покупать.',
            ru: 'Сколько раз бот не смог поставить или обновить заявку на покупку, потому что не было доступного стакана продавцов по этому рынку — без него непонятно, по какой цене безопасно покупать.',
          },
        }),
        metric('buy_blocked_below_min', {
          label: { en: 'Buy Blocked: Below Min', ru: 'Buy Blocked: Below Min' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз бот не стал ставить заявку на покупку, потому что нужный объём докупки оказался меньше минимального размера заявки, разрешённого биржей.',
            ru: 'Сколько раз бот не стал ставить заявку на покупку, потому что нужный объём докупки оказался меньше минимального размера заявки, разрешённого биржей.',
          },
        }),
        metric('buy_blocked_backoff', {
          label: { en: 'Buy Blocked: Backoff', ru: 'Buy Blocked: Backoff' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту заявка на покупку не была поставлена или обновлена, потому что рынок сейчас под активным backoff (buy_backoff_active) — биржа недавно отказывала по нему, и бот выжидает вместо того, чтобы сразу пробовать снова.',
            ru: 'Сколько раз за эту минуту заявка на покупку не была поставлена или обновлена, потому что рынок сейчас под активным backoff (buy_backoff_active) — биржа недавно отказывала по нему, и бот выжидает вместо того, чтобы сразу пробовать снова.',
          },
        }),
        metric('buy_blocked_trading_halted', {
          label: { en: 'Buy Blocked: Trading Halted', ru: 'Buy Blocked: Trading Halted' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз бот не стал ставить или поддерживать заявку на покупку, потому что глобальный стоп-гейт торговли сейчас активен (биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы приостановить новые ордера).',
            ru: 'Сколько раз бот не стал ставить или поддерживать заявку на покупку, потому что глобальный стоп-гейт торговли сейчас активен (биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы приостановить новые ордера).',
          },
        }),
        metric('buy_exchange_rejected_insufficient_balance', {
          label: { en: 'Buy Rejected: Insufficient Balance', ru: 'Buy Rejected: Insufficient Balance' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько buy-ордеров биржа отклонила именно с кодом insufficient_balance — бот пытался купить, но на балансе не хватило свободных денег на момент размещения. Частые значения здесь — сигнал, что бот претендует на больший объём, чем реально может себе позволить прямо сейчас.',
            ru: 'Сколько buy-ордеров биржа отклонила именно с кодом insufficient_balance — бот пытался купить, но на балансе не хватило свободных денег на момент размещения. Частые значения здесь — сигнал, что бот претендует на больший объём, чем реально может себе позволить прямо сейчас.',
          },
        }),
        metric('buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Buy Replace: Reprice' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку бот переставил за эту минуту только из-за изменения цены — желаемый размер позиции не менялся, просто появилась более выгодная цена для входа.',
            ru: 'Сколько заявок на покупку бот переставил за эту минуту только из-за изменения цены — желаемый размер позиции не менялся, просто появилась более выгодная цена для входа.',
          },
        }),
        metric('buy_replace_size_change', {
          label: { en: 'Buy Replace: Size Change', ru: 'Buy Replace: Size Change' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку бот переставил за эту минуту из-за изменения нужного объёма докупки — например, часть заявки уже исполнилась, или целевой размер позиции изменился, а цена осталась прежней.',
            ru: 'Сколько заявок на покупку бот переставил за эту минуту из-за изменения нужного объёма докупки — например, часть заявки уже исполнилась, или целевой размер позиции изменился, а цена осталась прежней.',
          },
        }),
        metric('buy_stop_no_deficit', {
          label: { en: 'Buy Stop: No Deficit', ru: 'Buy Stop: No Deficit' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку бот отменил за эту минуту, потому что нужный размер позиции уже набран целиком — докупать больше не требуется. Это хороший, ожидаемый исход.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что нужный размер позиции уже набран целиком — докупать больше не требуется. Это хороший, ожидаемый исход.',
          },
        }),
        metric('buy_stop_market_dropped_out', {
          label: { en: 'Buy Stop: Market Dropped Out', ru: 'Buy Stop: Market Dropped Out' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку бот отменил за эту минуту, потому что рынок, где уже стояла заявка, перестал проходить фильтры на новый вход — например, спред сузился, объём упал или рынок больше не кандидат уровня 1. Продолжать наращивать позицию там больше нельзя, хотя уже купленное при этом не трогается.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что рынок, где уже стояла заявка, перестал проходить фильтры на новый вход — например, спред сузился, объём упал или рынок больше не кандидат уровня 1. Продолжать наращивать позицию там больше нельзя, хотя уже купленное при этом не трогается.',
          },
        }),
        metric('buy_stop_no_candidate', {
          label: { en: 'Buy Stop: No Candidate', ru: 'Buy Stop: No Candidate' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Похоже на buy_stop_market_dropped_out, но для случая, когда заявки на покупку нет: токен не входит в кандидаты уровня 1 (бот ведёт его только из-за позиции или чужого ордера), поэтому покупку по нему даже не рассматривают. Считается при каждой проверке такого токена, поэтому масштаб — legacy_positions, умноженное на число проходов за минуту.',
            ru: 'Похоже на buy_stop_market_dropped_out, но для случая, когда заявки на покупку нет: токен не входит в кандидаты уровня 1 (бот ведёт его только из-за позиции или чужого ордера), поэтому покупку по нему даже не рассматривают. Считается при каждой проверке такого токена, поэтому масштаб — legacy_positions, умноженное на число проходов за минуту.',
          },
        }),
        metric('buy_stop_entry_blacklisted', {
          label: { en: 'Buy Stop: Entry Blacklisted', ru: 'Buy Stop: Entry Blacklisted' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот отказался покупать на токене из чёрного списка (blacklisted_entries) — биржа ответила по нему нарушением tick size или «неизвестный токен»; стоящая заявка при этом снимается. Считается при каждой проверке такого токена.',
            ru: 'Сколько раз за эту минуту бот отказался покупать на токене из чёрного списка (blacklisted_entries) — биржа ответила по нему нарушением tick size или «неизвестный токен»; стоящая заявка при этом снимается. Считается при каждой проверке такого токена.',
          },
        }),
        metric('buy_stop_queue_too_deep', {
          label: { en: 'Buy Stop: Queue Too Deep', ru: 'Buy Stop: Queue Too Deep' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку бот отменил за эту минуту, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок на покупку (больше разрешённого лимита в USD) — войти по разумной цене сейчас не получится.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок на покупку (больше разрешённого лимита в USD) — войти по разумной цене сейчас не получится.',
          },
        }),
        metric('buy_stop_effective_spread_too_tight', {
          label: { en: 'Buy Stop: Effective Spread Too Tight', ru: 'Buy Stop: Effective Spread Too Tight' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на покупку бот отменил за эту минуту, потому что живая проверка эффективного спреда (candidates_stage2_total) прямо сейчас не проходит порог — реальный спред между ценой покупки и продажи на актуальном стакане схлопнулся. Сторону SELL это не касается: уже купленную позицию бот продолжает закрывать независимо от текущего спреда.',
            ru: 'Сколько заявок на покупку бот отменил за эту минуту, потому что живая проверка эффективного спреда (candidates_stage2_total) прямо сейчас не проходит порог — реальный спред между ценой покупки и продажи на актуальном стакане схлопнулся. Сторону SELL это не касается: уже купленную позицию бот продолжает закрывать независимо от текущего спреда.',
          },
        }),
        metric('buy_stop_capital_preservation', {
          label: { en: 'Buy Stop: Capital Preservation', ru: 'Buy Stop: Capital Preservation' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту решение о покупке по токену было остановлено cash-floor guard (capital_preservation_active): пока он включён, каждая проверка любого токена заканчивается этим решением, а стоящая заявка снимается. Значение пропорционально числу проверок, а не числу отменённых ордеров — реальные отмены массовой чисткой при обновлении account-state считаются в buy_cancel_confirmed.',
            ru: 'Сколько раз за эту минуту решение о покупке по токену было остановлено cash-floor guard (capital_preservation_active): пока он включён, каждая проверка любого токена заканчивается этим решением, а стоящая заявка снимается. Значение пропорционально числу проверок, а не числу отменённых ордеров — реальные отмены массовой чисткой при обновлении account-state считаются в buy_cancel_confirmed.',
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
            en: 'Сколько раз за эту минуту бот принял решение поставить заявку на продажу по купленной позиции, у которой не было ни одной заявки на продажу (включая ликвидацию «пыли»). Это счётчик решений: считается в момент решения, даже если биржа потом отказала (фактически выставленные — sell_place_confirmed). Ноль — нормально, если все позиции и так уже сопровождаются заявками на продажу.',
            ru: 'Сколько раз за эту минуту бот принял решение поставить заявку на продажу по купленной позиции, у которой не было ни одной заявки на продажу (включая ликвидацию «пыли»). Это счётчик решений: считается в момент решения, даже если биржа потом отказала (фактически выставленные — sell_place_confirmed). Ноль — нормально, если все позиции и так уже сопровождаются заявками на продажу.',
          },
        }),
        metric('sell_dust_liquidation_attempted_shares', {
          label: { en: 'Sell Dust Liquidation Attempted (shares)', ru: 'Sell Dust Liquidation Attempted (shares)' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          description: {
            en: 'Суммарный объём в контрактах, который бот за эту минуту решил продать как «пыль» — остаток позиции на рынке, который больше не кандидат, настолько мал, что не пройдёт как обычная заявка, поэтому его продают сразу по рынку (FAK). Такие хвосты ищет отдельный часовой dust-sweep проход (см. dust_sweep_batches_total); решение входит и в sell_place.',
            ru: 'Суммарный объём в контрактах, который бот за эту минуту решил продать как «пыль» — остаток позиции на рынке, который больше не кандидат, настолько мал, что не пройдёт как обычная заявка, поэтому его продают сразу по рынку (FAK). Такие хвосты ищет отдельный часовой dust-sweep проход (см. dust_sweep_batches_total); решение входит и в sell_place.',
          },
        }),
        metric('sell_keep', {
          label: { en: 'Sell Keep', ru: 'Sell Keep' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот при проверке токена оставил стоящую заявку на продажу без изменений, потому что её цена и размер всё ещё оптимальны (или заявку нельзя улучшить из-за слишком глубокой очереди либо мелкого остатка). Одна и та же заявка считается при каждой проверке — каждом проходе round-robin. Большое число — признак стабильности: бот не дёргает заявки без нужды.',
            ru: 'Сколько раз за эту минуту бот при проверке токена оставил стоящую заявку на продажу без изменений, потому что её цена и размер всё ещё оптимальны (или заявку нельзя улучшить из-за слишком глубокой очереди либо мелкого остатка). Одна и та же заявка считается при каждой проверке — каждом проходе round-robin. Большое число — признак стабильности: бот не дёргает заявки без нужды.',
          },
        }),
        metric('sell_replace', {
          label: { en: 'Sell Replace', ru: 'Sell Replace' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот решил отменить и переставить стоящую заявку на продажу заново — по новой цене или с другим размером (подробная причина — в группе Sell: Reasons). Как и sell_place, считает решения, а не завершённые переустановки. Сама переустановка — нормальная рабочая активность, а не ошибка.',
            ru: 'Сколько раз за эту минуту бот решил отменить и переставить стоящую заявку на продажу заново — по новой цене или с другим размером (подробная причина — в группе Sell: Reasons). Как и sell_place, считает решения, а не завершённые переустановки. Сама переустановка — нормальная рабочая активность, а не ошибка.',
          },
        }),
        metric('sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Sell Blocked' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот хотел поставить или поддержать заявку на продажу, но не смог — конкретная причина в группе Sell: Reasons.',
            ru: 'Сколько раз за эту минуту бот хотел поставить или поддержать заявку на продажу, но не смог — конкретная причина в группе Sell: Reasons.',
          },
        }),
        metric('sell_stop', {
          label: { en: 'Sell Stop', ru: 'Sell Stop' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот при проверке токена решил не продавать, потому что продавать нечего (нет позиции) или токен в чёрном списке на продажу (invalid token / tick size); стоящая заявка, если она есть, снимается. Считает решения при каждой проверке каждого токена без позиции, поэтому значение большое и ожидаемое, а не число отменённых ордеров.',
            ru: 'Сколько раз за эту минуту бот при проверке токена решил не продавать, потому что продавать нечего (нет позиции) или токен в чёрном списке на продажу (invalid token / tick size); стоящая заявка, если она есть, снимается. Считает решения при каждой проверке каждого токена без позиции, поэтому значение большое и ожидаемое, а не число отменённых ордеров.',
          },
        }),
        metric('sell_place_refused', {
          label: { en: 'Sell Place Refused', ru: 'Sell Place Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз биржа явно отказала в постановке заявки на продажу (HTTP 4xx/429, 503 с известным телом про остановку торгов) — точное «нет»: ничего не выставлено, токен не паузится и не уходит в backoff. Отличается от sell_place_not_confirmed, где ответа нет вовсе.',
            ru: 'Сколько раз биржа явно отказала в постановке заявки на продажу (HTTP 4xx/429, 503 с известным телом про остановку торгов) — точное «нет»: ничего не выставлено, токен не паузится и не уходит в backoff. Отличается от sell_place_not_confirmed, где ответа нет вовсе.',
          },
        }),
        metric('sell_place_not_confirmed', {
          label: { en: 'Sell Place Not Confirmed', ru: 'Sell Place Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз постановка заявки на продажу закончилась без внятного ответа биржи (обрыв, таймаут, голая 500) — ордер мог быть принят. Токен ставится на паузу до WS-события или точечной проверки на бирже (см. account_state_pending_confirmation_total).',
            ru: 'Сколько раз постановка заявки на продажу закончилась без внятного ответа биржи (обрыв, таймаут, голая 500) — ордер мог быть принят. Токен ставится на паузу до WS-события или точечной проверки на бирже (см. account_state_pending_confirmation_total).',
          },
        }),
        metric('sell_cancel_refused', {
          label: { en: 'Sell Cancel Refused', ru: 'Sell Cancel Refused' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз биржа явно отказала в отмене заявки на продажу, либо отмена была придержана локальными воротами на время «cancels are disabled». Ордер остался как был, токен не паузится.',
            ru: 'Сколько раз биржа явно отказала в отмене заявки на продажу, либо отмена была придержана локальными воротами на время «cancels are disabled». Ордер остался как был, токен не паузится.',
          },
        }),
        metric('sell_cancel_not_confirmed', {
          label: { en: 'Sell Cancel Not Confirmed', ru: 'Sell Cancel Not Confirmed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз отмена заявки на продажу не получила внятного ответа (обрыв, таймаут, голая 500, отмена не подтверждена по ID) — ордер мог остаться живым. Токен ставится на паузу до WS-события или точечной проверки на бирже.',
            ru: 'Сколько раз отмена заявки на продажу не получила внятного ответа (обрыв, таймаут, голая 500, отмена не подтверждена по ID) — ордер мог остаться живым. Токен ставится на паузу до WS-события или точечной проверки на бирже.',
          },
        }),
        metric('sell_cancel_already_gone', {
          label: { en: 'Sell Cancel Already Gone', ru: 'Sell Cancel Already Gone' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз при отмене заявки на продажу биржа ответила «order can\'t be found» — ордер уже отменён или исполнен (в том числе снят биржей при закрытии рынка). Запись убирается из кэша, а замена (если она была) ставится дальше.',
            ru: 'Сколько раз при отмене заявки на продажу биржа ответила «order can\'t be found» — ордер уже отменён или исполнен (в том числе снят биржей при закрытии рынка). Запись убирается из кэша, а замена (если она была) ставится дальше.',
          },
        }),
        metric('sell_place_confirmed', {
          label: { en: 'Sell Place Confirmed', ru: 'Sell Place Confirmed' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на продажу биржа реально приняла за эту минуту — новая постановка или постановка после переустановки. Факт выполнения, в отличие от решения sell_place.',
            ru: 'Сколько заявок на продажу биржа реально приняла за эту минуту — новая постановка или постановка после переустановки. Факт выполнения, в отличие от решения sell_place.',
          },
        }),
        metric('sell_place_rejected', {
          label: { en: 'Sell Place Rejected', ru: 'Sell Place Rejected' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз биржа отклонила постановку заявки на продажу по понятной причине: не хватило баланса токенов, дубликат ордера, нарушение tick size или неизвестный токен. Каждый такой отказ запускает backoff для токена (sell_backoff_active), а tick size и неизвестный токен ещё и отправляют его в чёрный список на продажу. Нехватка баланса отдельно — в sell_exchange_rejected_insufficient_balance.',
            ru: 'Сколько раз биржа отклонила постановку заявки на продажу по понятной причине: не хватило баланса токенов, дубликат ордера, нарушение tick size или неизвестный токен. Каждый такой отказ запускает backoff для токена (sell_backoff_active), а tick size и неизвестный токен ещё и отправляют его в чёрный список на продажу. Нехватка баланса отдельно — в sell_exchange_rejected_insufficient_balance.',
          },
        }),
        metric('sell_place_blocked_invalid_request', {
          label: { en: 'Sell Place Blocked: Invalid Request', ru: 'Sell Place Blocked: Invalid Request' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз постановка заявки на продажу упала ещё в самом боте, до обращения к бирже: некорректный token ID, цена или объём, не приводимые к допустимым значениям, или ошибка подписи. Ордер заведомо не выставлен, токен не паузится.',
            ru: 'Сколько раз постановка заявки на продажу упала ещё в самом боте, до обращения к бирже: некорректный token ID, цена или объём, не приводимые к допустимым значениям, или ошибка подписи. Ордер заведомо не выставлен, токен не паузится.',
          },
        }),
        metric('sell_cancel_confirmed', {
          label: { en: 'Sell Cancel Confirmed', ru: 'Sell Cancel Confirmed' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на продажу биржа подтвердила отменёнными отдельной отменой (решение stop). Отмена внутри переустановки сюда не входит — такая переустановка считается в sell_place_confirmed.',
            ru: 'Сколько заявок на продажу биржа подтвердила отменёнными отдельной отменой (решение stop). Отмена внутри переустановки сюда не входит — такая переустановка считается в sell_place_confirmed.',
          },
        }),
        metric('sell_cancel_transport_error', {
          label: { en: 'Sell Cancel Transport Error', ru: 'Sell Cancel Transport Error' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз запрос отмены заявки на продажу (отдельной или внутри переустановки) закончился транспортной ошибкой — обрыв или таймаут без ответа биржи. Ордер мог остаться живым, токен ставится на паузу до WS-события или точечной проверки.',
            ru: 'Сколько раз запрос отмены заявки на продажу (отдельной или внутри переустановки) закончился транспортной ошибкой — обрыв или таймаут без ответа биржи. Ордер мог остаться живым, токен ставится на паузу до WS-события или точечной проверки.',
          },
        }),
        metric('sell_backoff_active', {
          label: { en: 'Sell Backoff Active', ru: 'Sell Backoff Active' },
          color: MetricColor.Pink600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Сколько разных рынков прямо сейчас находятся под активным backoff на стороне продажи — бот временно ничего там не переставляет после отказов биржи (sell_place_rejected). Каждый новый отказ подряд удлиняет паузу по ряду Фибоначчи в минутах (до суток), успешная постановка сбрасывает счёт; пауза истекает сама.',
            ru: 'Сколько разных рынков прямо сейчас находятся под активным backoff на стороне продажи — бот временно ничего там не переставляет после отказов биржи (sell_place_rejected). Каждый новый отказ подряд удлиняет паузу по ряду Фибоначчи в минутах (до суток), успешная постановка сбрасывает счёт; пауза истекает сама.',
          },
        }),
      ],
    },
    {
      id: 'sell-reasons',
      label: { en: 'Sell: Reasons', ru: 'Sell: Reasons' },
      metrics: [
        metric('sell_blocked_no_book', {
          label: { en: 'Sell Blocked: No Book', ru: 'Sell Blocked: No Book' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот не смог поставить или обновить заявку на продажу, потому что не было доступного стакана покупателей по этому рынку — без него непонятно, по какой цене продавать безопасно. Ноль — значит со стаканами для продажи всё было в порядке.',
            ru: 'Сколько раз за эту минуту бот не смог поставить или обновить заявку на продажу, потому что не было доступного стакана покупателей по этому рынку — без него непонятно, по какой цене продавать безопасно. Ноль — значит со стаканами для продажи всё было в порядке.',
          },
        }),
        metric('sell_blocked_below_min', {
          label: { en: 'Sell Blocked: Below Min', ru: 'Sell Blocked: Below Min' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз бот не стал ставить заявку на продажу, потому что объём, который нужно продать, оказался меньше минимального размера заявки, разрешённого биржей. Обычно касается совсем небольших остатков позиции — это нормальная защита от заявки, которую биржа просто не примет.',
            ru: 'Сколько раз бот не стал ставить заявку на продажу, потому что объём, который нужно продать, оказался меньше минимального размера заявки, разрешённого биржей. Обычно касается совсем небольших остатков позиции — это нормальная защита от заявки, которую биржа просто не примет.',
          },
        }),
        metric('sell_blocked_queue_too_deep', {
          label: { en: 'Sell Blocked: Queue Too Deep', ru: 'Sell Blocked: Queue Too Deep' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз бот не стал ставить новую заявку на продажу, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок (больше разрешённого лимита в USD) — очередь на продажу слишком глубокая, и заявка бота простояла бы там почти без шансов исполниться по адекватной цене. Если заявка на продажу уже стоит, при глубокой очереди она остаётся как есть и считается в sell_keep.',
            ru: 'Сколько раз бот не стал ставить новую заявку на продажу, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок (больше разрешённого лимита в USD) — очередь на продажу слишком глубокая, и заявка бота простояла бы там почти без шансов исполниться по адекватной цене. Если заявка на продажу уже стоит, при глубокой очереди она остаётся как есть и считается в sell_keep.',
          },
        }),
        metric('sell_blocked_backoff', {
          label: { en: 'Sell Blocked: Backoff', ru: 'Sell Blocked: Backoff' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту заявка на продажу не была поставлена или обновлена, потому что рынок сейчас под активным backoff (sell_backoff_active) на этой стороне — биржа недавно отказывала по нему, бот временно выжидает.',
            ru: 'Сколько раз за эту минуту заявка на продажу не была поставлена или обновлена, потому что рынок сейчас под активным backoff (sell_backoff_active) на этой стороне — биржа недавно отказывала по нему, бот временно выжидает.',
          },
        }),
        metric('sell_blocked_trading_halted', {
          label: { en: 'Sell Blocked: Trading Halted', ru: 'Sell Blocked: Trading Halted' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько раз бот не стал ставить или поддерживать заявку на продажу, потому что глобальный стоп-гейт торговли сейчас активен (биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы приостановить новые ордера).',
            ru: 'Сколько раз бот не стал ставить или поддерживать заявку на продажу, потому что глобальный стоп-гейт торговли сейчас активен (биржа недавно отвечала 503 или похожей ошибкой достаточно часто, чтобы приостановить новые ордера).',
          },
        }),
        metric('sell_exchange_rejected_insufficient_balance', {
          label: { en: 'Sell Rejected: Insufficient Balance', ru: 'Sell Rejected: Insufficient Balance' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько sell-ордеров биржа отклонила из-за нехватки баланса — бот пытался продать больше контрактов, чем биржа считает доступными. Каждый такой отказ запускает backoff токена (sell_backoff_active). Ненулевое значение редкое и стоит разбора по логам.',
            ru: 'Сколько sell-ордеров биржа отклонила из-за нехватки баланса — бот пытался продать больше контрактов, чем биржа считает доступными. Каждый такой отказ запускает backoff токена (sell_backoff_active). Ненулевое значение редкое и стоит разбора по логам.',
          },
        }),
        metric('sell_replace_reprice', {
          label: { en: 'Sell Replace: Reprice', ru: 'Sell Replace: Reprice' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько заявок на продажу бот переставил за эту минуту только из-за изменения цены — размер заявки остался тот же, просто рынок изменился и появилась более выгодная или более безопасная цена для продажи. У V4 нет нижней границы цены выхода, поэтому репрайс может уводить цену продажи вниз вслед за рынком без ограничения снизу.',
            ru: 'Сколько заявок на продажу бот переставил за эту минуту только из-за изменения цены — размер заявки остался тот же, просто рынок изменился и появилась более выгодная или более безопасная цена для продажи. У V4 нет нижней границы цены выхода, поэтому репрайс может уводить цену продажи вниз вслед за рынком без ограничения снизу.',
          },
        }),
        metric('sell_replace_expand', {
          label: { en: 'Sell Replace: Expand', ru: 'Sell Replace: Expand' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на продажу бот переставил за эту минуту, увеличив размер. Это происходит, когда позиция выросла — например, докупили ещё контрактов — и старая заявка на продажу покрывала только часть позиции, а новая покрывает больше.',
            ru: 'Сколько заявок на продажу бот переставил за эту минуту, увеличив размер. Это происходит, когда позиция выросла — например, докупили ещё контрактов — и старая заявка на продажу покрывала только часть позиции, а новая покрывает больше.',
          },
        }),
        metric('sell_replace_reduce', {
          label: { en: 'Sell Replace: Reduce', ru: 'Sell Replace: Reduce' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько заявок на продажу бот переставил за эту минуту, уменьшив размер. Обычно это значит, что часть позиции уже была продана ранее, и заявку нужно скорректировать под то, что осталось.',
            ru: 'Сколько заявок на продажу бот переставил за эту минуту, уменьшив размер. Обычно это значит, что часть позиции уже была продана ранее, и заявку нужно скорректировать под то, что осталось.',
          },
        }),
        metric('sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Sell Stop: No Inventory' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту бот при проверке токена решил не продавать, потому что продавать нечего — позиции по рынку нет или она полностью распродана (стоящая заявка, если есть, снимается). Считается при каждой проверке каждого токена без позиции, включая кандидатов на покупку, поэтому значение большое и ожидаемое. Остальная часть sell_stop — токены из чёрного списка на продажу — отдельной метрики не имеет.',
            ru: 'Сколько раз за эту минуту бот при проверке токена решил не продавать, потому что продавать нечего — позиции по рынку нет или она полностью распродана (стоящая заявка, если есть, снимается). Считается при каждой проверке каждого токена без позиции, включая кандидатов на покупку, поэтому значение большое и ожидаемое. Остальная часть sell_stop — токены из чёрного списка на продажу — отдельной метрики не имеет.',
          },
        }),
      ],
    },
    {
      id: 'removed',
      label: { en: 'Removed', ru: 'Removed' },
      metrics: [
        metric('export_fetch_ms', {
          label: { en: 'V3 Export Fetch Duration (ms)', ru: 'V3 Export Fetch Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Замены нет — шаг убран вместе с V3 `/export`, время discovery теперь в discovery_duration_ms',
            ru: 'Замены нет — шаг убран вместе с V3 `/export`, время discovery теперь в discovery_duration_ms',
          },
          description: {
            en: 'Сколько миллисекунд заняли запрос и разбор ответа роута /export у V3 в начале цикла — оттуда V4 получал список рынков с ценами и множество занятых V3 маркет-сайдов. Убрано вместе с переходом V4 на собственный локальный discovery.',
            ru: 'Сколько миллисекунд заняли запрос и разбор ответа роута /export у V3 в начале цикла — оттуда V4 получал список рынков с ценами и множество занятых V3 маркет-сайдов. Убрано вместе с переходом V4 на собственный локальный discovery.',
          },
        }),
        metric('v3_occupied_total', {
          label: { en: 'V3 Occupied Total', ru: 'V3 Occupied Total' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Замены нет — понятие «занято V3» ушло вместе с V3-зависимостью',
            ru: 'Замены нет — понятие «занято V3» ушло вместе с V3-зависимостью',
          },
          description: {
            en: 'Сколько маркет-сайдов числились занятыми V3 (по данным снепшота /export) — туда V4 не заходил новыми покупками, чтобы не конкурировать с V3 на своей же стратегии.',
            ru: 'Сколько маркет-сайдов числились занятыми V3 (по данным снепшота /export) — туда V4 не заходил новыми покупками, чтобы не конкурировать с V3 на своей же стратегии.',
          },
        }),
        metric('dropped_v3_occupied', {
          label: { en: 'Dropped: V3 Occupied', ru: 'Dropped: V3 Occupied' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Замены нет, то же', ru: 'Замены нет, то же' },
          description: {
            en: 'Сколько сторон рынка было отброшено из кандидатов, потому что маркет-сайд был занят V3 (входил в v3_occupied_total).',
            ru: 'Сколько сторон рынка было отброшено из кандидатов, потому что маркет-сайд был занят V3 (входил в v3_occupied_total).',
          },
        }),
        metric('catalog_candidates', {
          label: { en: 'Catalog Candidates', ru: 'Catalog Candidates' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Теперь candidates_stage1_total', ru: 'Теперь candidates_stage1_total' },
          description: {
            en: 'Сколько рынков (сторон рынка) из снэпшота в этом цикле проходят все фильтры уровня 1 и считаются подходящими для новой покупки.',
            ru: 'Сколько рынков (сторон рынка) из снэпшота в этом цикле проходят все фильтры уровня 1 и считаются подходящими для новой покупки.',
          },
        }),
        metric('dropped_no_price', {
          label: { en: 'Dropped: No Price', ru: 'Dropped: No Price' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь candidates_stage1_dropped_no_price',
            ru: 'Теперь candidates_stage1_dropped_no_price',
          },
          description: {
            en: 'Сколько сторон рынка было отброшено, потому что по ним не пришли нормальные цены покупки/продажи.',
            ru: 'Сколько сторон рынка было отброшено, потому что по ним не пришли нормальные цены покупки/продажи.',
          },
        }),
        metric('dropped_bid_range', {
          label: { en: 'Dropped: Bid Range', ru: 'Dropped: Bid Range' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь candidates_stage1_dropped_bid_range',
            ru: 'Теперь candidates_stage1_dropped_bid_range',
          },
          description: {
            en: 'Сколько сторон рынка было отброшено, потому что текущая цена покупки вне разрешённого диапазона входа.',
            ru: 'Сколько сторон рынка было отброшено, потому что текущая цена покупки вне разрешённого диапазона входа.',
          },
        }),
        metric('dropped_spread', {
          label: { en: 'Dropped: Spread', ru: 'Dropped: Spread' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Теперь candidates_stage1_dropped_spread', ru: 'Теперь candidates_stage1_dropped_spread' },
          description: {
            en: 'Сколько сторон рынка было отброшено, потому что спред покупки/продажи слишком маленький по порогу V4.',
            ru: 'Сколько сторон рынка было отброшено, потому что спред покупки/продажи слишком маленький по порогу V4.',
          },
        }),
        metric('dropped_volume', {
          label: { en: 'Dropped: Volume', ru: 'Dropped: Volume' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Теперь candidates_stage1_dropped_volume', ru: 'Теперь candidates_stage1_dropped_volume' },
          description: {
            en: 'Сколько сторон рынка было отброшено, потому что объём торгов по ним меньше минимально допустимого для V4.',
            ru: 'Сколько сторон рынка было отброшено, потому что объём торгов по ним меньше минимально допустимого для V4.',
          },
        }),
        metric('dropped_days_to_end', {
          label: { en: 'Dropped: Days to End', ru: 'Dropped: Days to End' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь candidates_stage1_dropped_days_to_end — но уже: рынки без даты вообще выделены в отдельную candidates_stage1_dropped_missing_dates',
            ru: 'Теперь candidates_stage1_dropped_days_to_end — но уже: рынки без даты вообще выделены в отдельную candidates_stage1_dropped_missing_dates',
          },
          description: {
            en: 'Сколько сторон рынка было отброшено, потому что до завершения события осталось меньше минимально нужного количества дней.',
            ru: 'Сколько сторон рынка было отброшено, потому что до завершения события осталось меньше минимально нужного количества дней.',
          },
        }),
        metric('dropped_market_age', {
          label: { en: 'Dropped: Market Age', ru: 'Dropped: Market Age' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь candidates_stage1_dropped_market_age',
            ru: 'Теперь candidates_stage1_dropped_market_age',
          },
          description: {
            en: 'Сколько сторон рынка было отброшено, потому что сам рынок слишком молодой, создан совсем недавно.',
            ru: 'Сколько сторон рынка было отброшено, потому что сам рынок слишком молодой, создан совсем недавно.',
          },
        }),
        metric('worklist_candidates', {
          label: { en: 'Worklist Candidates', ru: 'Worklist Candidates' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь candidates_stage2_total — смысл другой: раньше зеркалило catalog_candidates, теперь live-проверка эффективного спреда прямо сейчас',
            ru: 'Теперь candidates_stage2_total — смысл другой: раньше зеркалило catalog_candidates, теперь live-проверка эффективного спреда прямо сейчас',
          },
          description: {
            en: 'Сколько рынков из текущего списка кандидатов бот реально обрабатывает в этом конкретном торговом цикле.',
            ru: 'Сколько рынков из текущего списка кандидатов бот реально обрабатывает в этом конкретном торговом цикле.',
          },
        }),
        metric('worklist_ex_candidates', {
          label: { en: 'Worklist Ex-Candidates', ru: 'Worklist Ex-Candidates' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: { en: 'Теперь legacy_positions', ru: 'Теперь legacy_positions' },
          description: {
            en: 'Сколько рынков в текущем рабочем списке бота больше не входят в список кандидатов, но у бота там либо открытая позиция, либо открытый ордер.',
            ru: 'Сколько рынков в текущем рабочем списке бота больше не входят в список кандидатов, но у бота там либо открытая позиция, либо открытый ордер.',
          },
        }),
        metric('hot_batch_max_wait_fired_total', {
          label: { en: 'Hot Batch Max-Wait Fired', ru: 'Hot Batch Max-Wait Fired' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Механизм HOT_BATCH_MAX_WAIT убран целиком (см. plans/43) — новый взвешенный выбор со старением гарантировал отсутствие голодания без отдельного предохранителя-таймера; с plans/44 и сам hot-batch триггер заменён циклическим round-robin, заменять нечем',
            ru: 'Механизм HOT_BATCH_MAX_WAIT убран целиком (см. plans/43) — новый взвешенный выбор со старением гарантировал отсутствие голодания без отдельного предохранителя-таймера; с plans/44 и сам hot-batch триггер заменён циклическим round-robin, заменять нечем',
          },
          description: {
            en: 'Сколько раз за эту минуту сработал предохранитель HOT_BATCH_MAX_WAIT — dirty-set не набрал полный размер батча вовремя, и накопленное отправили на reconcile неполным. На активном боевом аккаунте практически не должно срабатывать вообще (см. plans/31 component 2); частое ненулевое значение — сигнал, что universe заметно поредел.',
            ru: 'Сколько раз за эту минуту сработал предохранитель HOT_BATCH_MAX_WAIT — dirty-set не набрал полный размер батча вовремя, и накопленное отправили на reconcile неполным. На активном боевом аккаунте практически не должно срабатывать вообще (см. plans/31 component 2); частое ненулевое значение — сигнал, что universe заметно поредел.',
          },
        }),
        metric('hot_batch_queue_depth', {
          label: { en: 'Hot Batch Queue Depth', ru: 'Hot Batch Queue Depth' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Замены нет (plans/43, plans/44) — очередь готовых hot-batch и её потолок HOT_BATCH_QUEUE_CAP убраны вместе с hot-batch триггером, round-robin обход строго последовательный',
            ru: 'Замены нет (plans/43, plans/44) — очередь готовых hot-batch и её потолок HOT_BATCH_QUEUE_CAP убраны вместе с hot-batch триггером, round-robin обход строго последовательный',
          },
          description: {
            en: "Сколько уже готовых, но ещё не взятых в обработку hot-batch'ей стояло в очереди перед тем, как консьюмер забрал очередной (потолок — HOT_BATCH_QUEUE_CAP). Консьюмер строго однопоточный (см. plans/31 component 4) — устойчиво растущее значение означает, что WS-поток набирает батчи быстрее, чем бот успевает их отторговывать, и это уже реальный бэкпрешер на приём новых сообщений.",
            ru: "Сколько уже готовых, но ещё не взятых в обработку hot-batch'ей стояло в очереди перед тем, как консьюмер забрал очередной (потолок — HOT_BATCH_QUEUE_CAP). Консьюмер строго однопоточный (см. plans/31 component 4) — устойчиво растущее значение означает, что WS-поток набирает батчи быстрее, чем бот успевает их отторговывать, и это уже реальный бэкпрешер на приём новых сообщений.",
          },
        }),
        metric('no_mutation_streak', {
          label: { en: 'No-Mutation Streak', ru: 'No-Mutation Streak' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь ms_since_last_mutation (Pulse, plans/44) — «число циклов без мутации» плохо определено, когда сам цикл (round-robin проход) стал переменной, непредсказуемой длины; время с последней реальной мутации в мс не зависит от границ прохода вообще',
            ru: 'Теперь ms_since_last_mutation (Pulse, plans/44) — «число циклов без мутации» плохо определено, когда сам цикл (round-robin проход) стал переменной, непредсказуемой длины; время с последней реальной мутации в мс не зависит от границ прохода вообще',
          },
          description: {
            en: 'Сколько торговых циклов подряд бот не сделал ни одного реального изменения ордеров.',
            ru: 'Сколько торговых циклов подряд бот не сделал ни одного реального изменения ордеров.',
          },
        }),
        metric('reconcile_failures_fetch_account', {
          label: { en: 'Reconcile Failures: Fetch Account', ru: 'Reconcile Failures: Fetch Account' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь reconcile_failures_account_state_balance и reconcile_failures_account_state_positions',
            ru: 'Теперь reconcile_failures_account_state_balance и reconcile_failures_account_state_positions',
          },
          description: {
            en: 'Сколько раз цикл сорвался именно на шаге получения базового состояния счёта с биржи.',
            ru: 'Сколько раз цикл сорвался именно на шаге получения базового состояния счёта с биржи.',
          },
        }),
        metric('reconcile_failures_fetch_books', {
          label: { en: 'Reconcile Failures: Fetch Books', ru: 'Reconcile Failures: Fetch Books' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь reconcile_failures_cycle_chunk (и reconcile_failures_dust_sweep_reconcile для dust-sweep)',
            ru: 'Теперь reconcile_failures_cycle_chunk (и reconcile_failures_dust_sweep_reconcile для dust-sweep)',
          },
          description: {
            en: 'Сколько раз цикл сорвался именно на шаге загрузки стаканов по рабочему списку.',
            ru: 'Сколько раз цикл сорвался именно на шаге загрузки стаканов по рабочему списку.',
          },
        }),
        metric('reconcile_failures_hot_batch_reconcile', {
          label: { en: 'Reconcile Failures: Hot Batch', ru: 'Reconcile Failures: Hot Batch' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь reconcile_failures_cycle_chunk (Pulse, plans/44) — WS market-канал и hot-batch триггер убраны целиком, market-side reconcile идёт по циклическому REST round-robin',
            ru: 'Теперь reconcile_failures_cycle_chunk (Pulse, plans/44) — WS market-канал и hot-batch триггер убраны целиком, market-side reconcile идёт по циклическому REST round-robin',
          },
          description: {
            en: 'Из reconcile_failures — сколько раз сорвалась попытка обработать событийный hot-batch (загрузка стаканов по набранному dirty-set и последующий reconcile).',
            ru: 'Из reconcile_failures — сколько раз сорвалась попытка обработать событийный hot-batch (загрузка стаканов по набранному dirty-set и последующий reconcile).',
          },
        }),
        metric('reconcile_failures_account_state_refresh', {
          label: { en: 'Reconcile Failures: Account State', ru: 'Reconcile Failures: Account State' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь reconcile_failures_account_state_balance и reconcile_failures_account_state_positions (Pulse, plans/50 бота) — баланс и позиции читаются и падают независимо, общий счётчик не говорил, какой из источников сломан',
            ru: 'Теперь reconcile_failures_account_state_balance и reconcile_failures_account_state_positions (Pulse, plans/50 бота) — баланс и позиции читаются и падают независимо, общий счётчик не говорил, какой из источников сломан',
          },
          description: {
            en: 'Из reconcile_failures — сколько раз сорвалось событийное обновление account-state (баланс и позиции вместе) — после исчерпания встроенных ретраев.',
            ru: 'Из reconcile_failures — сколько раз сорвалось событийное обновление account-state (баланс и позиции вместе) — после исчерпания встроенных ретраев.',
          },
        }),
        metric('fetch_ms', {
          label: { en: 'Fetch Duration (ms)', ru: 'Fetch Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Теперь account_state_refresh_ms (Performance)',
            ru: 'Теперь account_state_refresh_ms (Performance)',
          },
          description: {
            en: 'Сколько миллисекунд заняло получение базового состояния счёта с биржи в начале цикла.',
            ru: 'Сколько миллисекунд заняло получение базового состояния счёта с биржи в начале цикла.',
          },
        }),
        metric('books_ms', {
          label: { en: 'Books Duration (ms)', ru: 'Books Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Теперь cycle_chunk_books_ms_avg/_max (Performance, plans/44) — та же фаза (время на REST /books), но на масштабе одного round-robin чанка, а не всего цикла целиком',
            ru: 'Теперь cycle_chunk_books_ms_avg/_max (Performance, plans/44) — та же фаза (время на REST /books), но на масштабе одного round-robin чанка, а не всего цикла целиком',
          },
          description: {
            en: 'Сколько миллисекунд заняла загрузка стаканов по всем рынкам из рабочего списка.',
            ru: 'Сколько миллисекунд заняла загрузка стаканов по всем рынкам из рабочего списка.',
          },
        }),
        metric('reconcile_ms', {
          label: { en: 'Reconcile Duration (ms)', ru: 'Reconcile Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Теперь cycle_chunk_reconcile_ms_avg/_max (Performance, plans/44) — та же фаза, на масштабе одного round-robin чанка',
            ru: 'Теперь cycle_chunk_reconcile_ms_avg/_max (Performance, plans/44) — та же фаза, на масштабе одного round-robin чанка',
          },
          description: {
            en: 'Сколько миллисекунд заняло принятие и исполнение всех торговых решений в цикле.',
            ru: 'Сколько миллисекунд заняло принятие и исполнение всех торговых решений в цикле.',
          },
        }),
        metric('hot_batch_ms', {
          label: { en: 'Hot Batch Duration (ms)', ru: 'Hot Batch Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Теперь cycle_chunk_ms_avg/_max (Performance, plans/44) — WS market-канал и hot-batch триггер убраны целиком, та же метрика теперь на масштабе одного REST round-robin чанка',
            ru: 'Теперь cycle_chunk_ms_avg/_max (Performance, plans/44) — WS market-канал и hot-batch триггер убраны целиком, та же метрика теперь на масштабе одного REST round-robin чанка',
          },
          description: {
            en: 'Сколько миллисекунд занял один событийный hot-batch — от загрузки стаканов по набранному dirty-set до исполнения всех торговых решений по нему.',
            ru: 'Сколько миллисекунд занял один событийный hot-batch — от загрузки стаканов по набранному dirty-set до исполнения всех торговых решений по нему.',
          },
        }),
        metric('hot_batches_total', {
          label: { en: 'Hot Batches', ru: 'Hot Batches' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь cycle_chunks_total (Event Layer Health, plans/44) — единица работы сменилась с событийного WS-батча на REST-чанк циклического обхода',
            ru: 'Теперь cycle_chunks_total (Event Layer Health, plans/44) — единица работы сменилась с событийного WS-батча на REST-чанк циклического обхода',
          },
          description: {
            en: 'Сколько раз за эту минуту событийный market-триггер набрал полный dirty-set токенов (обычно 500, см. hot_batch_size) и запустил их reconcile.',
            ru: 'Сколько раз за эту минуту событийный market-триггер набрал полный dirty-set токенов (обычно 500, см. hot_batch_size) и запустил их reconcile.',
          },
        }),
        metric('hot_batch_size', {
          label: { en: 'Hot Batch Size', ru: 'Hot Batch Size' },
          color: MetricColor.Blue600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Теперь cycle_chunk_size_avg/_max (Event Layer Health, plans/44) — тот же смысл, но публикуется усреднённым avg/max за минуту, а не сырым гейджем на каждый батч',
            ru: 'Теперь cycle_chunk_size_avg/_max (Event Layer Health, plans/44) — тот же смысл, но публикуется усреднённым avg/max за минуту, а не сырым гейджем на каждый батч',
          },
          description: {
            en: 'Сколько токенов было в последнем обработанном hot-batch. Обычно равно BOOKS_CHUNK_SIZE (500).',
            ru: 'Сколько токенов было в последнем обработанном hot-batch. Обычно равно BOOKS_CHUNK_SIZE (500).',
          },
        }),
        metric('hot_batch_pending_tokens', {
          label: { en: 'Hot Batch Pending Tokens', ru: 'Hot Batch Pending Tokens' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Замены нет (plans/44) — round-robin обходит все токены каждый проход циклически, у него нет очереди/набора ожидания взвешенного выбора',
            ru: 'Замены нет (plans/44) — round-robin обходит все токены каждый проход циклически, у него нет очереди/набора ожидания взвешенного выбора',
          },
          description: {
            en: 'Сколько токенов остались ожидать взвешенного выбора сразу после того, как консьюмер забрал очередной hot-batch (см. plans/43).',
            ru: 'Сколько токенов остались ожидать взвешенного выбора сразу после того, как консьюмер забрал очередной hot-batch (см. plans/43).',
          },
        }),
        metric('hot_batch_oldest_pending_ms', {
          label: { en: 'Hot Batch Oldest Pending (ms)', ru: 'Hot Batch Oldest Pending (ms)' },
          color: MetricColor.Amber600,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'Замены нет, см. hot_batch_pending_tokens',
            ru: 'Замены нет, см. hot_batch_pending_tokens',
          },
          description: {
            en: 'Сколько миллисекунд самый долгождущий из ещё не выбранных токенов уже ждёт своей очереди, на момент последнего hot-batch (см. plans/43).',
            ru: 'Сколько миллисекунд самый долгождущий из ещё не выбранных токенов уже ждёт своей очереди, на момент последнего hot-batch (см. plans/43).',
          },
        }),
        metric('hot_batch_drawn_tickets_avg', {
          label: { en: 'Hot Batch Drawn Tickets (avg)', ru: 'Hot Batch Drawn Tickets (avg)' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          removed: true,
          removedNote: {
            en: 'Замены нет (plans/44) — взвешенный выбор с билетиками убран вместе с hot-batch триггером, round-robin обходит все токены с равным приоритетом',
            ru: 'Замены нет (plans/44) — взвешенный выбор с билетиками убран вместе с hot-batch триггером, round-robin обходит все токены с равным приоритетом',
          },
          description: {
            en: 'Средний счётчик "билетиков" (сигналов с последнего выбора) среди токенов, попавших в последний hot-batch (см. plans/43).',
            ru: 'Средний счётчик "билетиков" (сигналов с последнего выбора) среди токенов, попавших в последний hot-batch (см. plans/43).',
          },
        }),
        metric('hot_batch_drawn_tickets_max', {
          label: { en: 'Hot Batch Drawn Tickets (max)', ru: 'Hot Batch Drawn Tickets (max)' },
          color: MetricColor.Blue600,
          aggregation: 'max',
          removed: true,
          removedNote: {
            en: 'Замены нет, см. hot_batch_drawn_tickets_avg',
            ru: 'Замены нет, см. hot_batch_drawn_tickets_avg',
          },
          description: {
            en: 'Наибольший счётчик "билетиков" среди токенов, попавших в последний hot-batch (см. plans/43).',
            ru: 'Наибольший счётчик "билетиков" среди токенов, попавших в последний hot-batch (см. plans/43).',
          },
        }),
        metric('ws_market_connected_total', {
          label: { en: 'Market WS Connected', ru: 'Market WS Connected' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Замены нет (plans/44) — WS market-канал убран целиком, весь market-side reconcile идёт по циклическому REST round-robin обходу',
            ru: 'Замены нет (plans/44) — WS market-канал убран целиком, весь market-side reconcile идёт по циклическому REST round-robin обходу',
          },
          description: {
            en: 'Сколько раз за эту минуту одно из WS-соединений market-канала (книги заявок, до 500 токенов на соединение) успешно подключилось.',
            ru: 'Сколько раз за эту минуту одно из WS-соединений market-канала (книги заявок, до 500 токенов на соединение) успешно подключилось.',
          },
        }),
        metric('ws_market_dropped_total', {
          label: { en: 'Market WS Dropped', ru: 'Market WS Dropped' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Замены нет, см. ws_market_connected_total',
            ru: 'Замены нет, см. ws_market_connected_total',
          },
          description: {
            en: 'Сколько раз за эту минуту одно из WS-соединений market-канала оборвалось.',
            ru: 'Сколько раз за эту минуту одно из WS-соединений market-канала оборвалось.',
          },
        }),
        metric('ws_market_universe_rebuilds_total', {
          label: { en: 'Market WS Universe Rebuilds', ru: 'Market WS Universe Rebuilds' },
          color: MetricColor.Cyan700,
          aggregation: 'sum',
          integerValued: true,
          removed: true,
          removedNote: {
            en: 'Замены нет, см. ws_market_connected_total',
            ru: 'Замены нет, см. ws_market_connected_total',
          },
          description: {
            en: 'Сколько раз за эту минуту весь пул market WS-соединений был полностью пересобран из-за изменения желаемого множества токенов.',
            ru: 'Сколько раз за эту минуту весь пул market WS-соединений был полностью пересобран из-за изменения желаемого множества токенов.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Bot Process', ru: 'Bot Process' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Bot CPU Avg', ru: 'Bot CPU Avg' },
          color: MetricColor.Red600,
          aggregation: 'avg',
          description: {
            en: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс бота.',
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс бота.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Bot CPU Peak', ru: 'Bot CPU Peak' },
          color: MetricColor.Red500,
          aggregation: 'max',
          description: {
            en: 'Пиковая доля CPU сервера, которую занимал процесс бота в одном из 5-секундных замеров этой минуты.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс бота в одном из 5-секундных замеров этой минуты.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Bot RSS', ru: 'Bot RSS' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Текущий RSS процесса бота: сколько физической памяти реально держит сам сервис прямо сейчас.',
            ru: 'Текущий RSS процесса бота: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
        metric('process_goroutines', {
          label: { en: 'Bot Goroutines', ru: 'Bot Goroutines' },
          color: MetricColor.Violet400,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'Сколько горутин живёт в процессе бота (последний замер минуты). Всплески совпадают с обработкой чанков round-robin — на каждый токен чанка запускается своя горутина (см. cycle_chunk_size_avg); устойчиво растущий «пол» между чанками указывает на утечку.',
            ru: 'Сколько горутин живёт в процессе бота (последний замер минуты). Всплески совпадают с обработкой чанков round-robin — на каждый токен чанка запускается своя горутина (см. cycle_chunk_size_avg); устойчиво растущий «пол» между чанками указывает на утечку.',
          },
        }),
      ],
    },
  ],
};
