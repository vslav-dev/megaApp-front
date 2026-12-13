import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const SPREAD_CAPTURE_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'spread-capture-bot-v3',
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
            en: 'How much live money (USD) is free in the bot\'s trading account right now: what is not spent on open positions and not needed for already placed orders. This is not the whole account value, only the "live" money ready for new buys. The number grows when the bot sells positions and falls when it buys new ones.',
            ru: 'Сколько живых денег (USD) свободно на торговом счету бота прямо сейчас — то, что не потрачено на открытые позиции и не нужно под уже выставленные ордера. Это не вся ценность счёта, а только «живые» деньги, готовые к новым покупкам. Число растёт, когда бот продаёт позиции, и падает, когда покупает новые.',
          },
        }),
        metric('estimated_open_positions_value', {
          label: { en: 'Estimated Open Positions Value', ru: 'Оценка стоимости открытых позиций' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'How much could actually be received right now if the bot sold all open positions at the current book prices (the same estimate by real demand that goes into estimated_account_value, but separate from free money).',
            ru: 'Сколько реально можно было бы получить прямо сейчас, если бы бот продал все открытые позиции по текущим ценам в стакане (та же оценка по реальному спросу, что участвует в estimated_account_value, но отдельно от свободных денег).',
          },
        }),
        metric('estimated_account_value', {
          label: { en: 'Estimated Account Value', ru: 'Оценка стоимости счёта' },
          color: MetricColor.Green600,
          unit: 'money',
          aggregation: 'last',
          description: {
            en: 'Estimated total trading account value in USD: free money (free_cash) plus how much could actually be received if the bot sold all bought positions right now at the current book prices (estimated_open_positions_value). Not a "paper" estimate by the last trade, but a conservative estimate by real demand in the book, so it shows more honestly how much money can actually be taken out.',
            ru: 'Оценочная полная стоимость торгового счёта в USD: свободные деньги (free_cash) плюс то, сколько реально можно было бы получить, если бы бот сейчас продал все купленные позиции по текущим ценам в стакане (estimated_open_positions_value). Это не «бумажная» оценка по последней сделке, а консервативная оценка по реальному спросу в стакане — поэтому она честнее показывает, сколько денег можно реально достать.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [
        metric('cycle_errors', {
          label: { en: 'Cycle Errors', ru: 'Ошибки цикла' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many times in this cycle an attempt to send, re-place or cancel an order on the exchange ended with an error (the exchange refused). Zero is good: all attempts succeeded. If the number equals the count of all attempts in the cycle, nothing could be sent at all, and the bot's logs are worth a look.",
            ru: 'Сколько раз за этот цикл попытка отправить, переставить или отменить ордер на бирже закончилась ошибкой (биржа отказала). Ноль — это хорошо, значит все попытки прошли успешно. Если число равно количеству всех попыток за цикл — значит вообще ничего не получилось отправить, и стоит посмотреть логи бота.',
          },
        }),
        metric('reconcile_failures', {
          label: { en: 'Reconcile Failures', ru: 'Сбои сверки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the bot\'s whole trading cycle could not start at all, because base account data (open orders, positions) or the order books failed to load. If it is not zero, the bot made no trading decisions in that cycle at all: not "decided to do nothing", but technically could not even try. This is what sets it apart from cycle_errors, where the attempts happened but some of them failed.',
            ru: 'Сколько раз за эту минуту весь торговый цикл бота полностью не смог начаться — потому что не получилось загрузить базовые данные со счёта (открытые ордера, позиции) или книги заявок. Если это не ноль, в соответствующем цикле бот вообще не принимал никаких торговых решений — не «решил ничего не делать», а технически не смог даже попытаться. Этим отличается от cycle_errors, где попытки были, но часть из них не получилась.',
          },
        }),
        metric('no_mutation_streak', {
          label: { en: 'No-Mutation Streak', ru: 'Серия без мутаций' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many trading cycles in a row the bot made no real order changes: did not place, re-place or cancel a single order. Zero means something changed in the last cycle. A large number is not necessarily bad by itself: the market may simply be stable and need no action. But if it keeps growing for a very long time while you expected activity, check whether the bot is stuck.',
            ru: 'Сколько торговых циклов подряд бот не сделал ни одного реального изменения ордеров — не выставил, не переставил и не отменил ни одной заявки. Ноль означает, что в последнем цикле что-то изменилось. Большое число само по себе не обязательно плохо — рынок может быть просто стабильным и не требовать действий. Но если оно растёт без остановки очень долго, а вы ожидали активность, — стоит проверить, не застрял ли бот.',
          },
        }),
      ],
    },
    {
      id: 'performance',
      label: { en: 'Performance', ru: 'Производительность' },
      metrics: [
        metric('fetch_ms', {
          label: { en: 'Fetch Duration (ms)', ru: 'Длительность загрузки (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds fetching the base account state (open orders, positions, balance) from the exchange took at the start of this trading cycle. The lower, the faster the bot sees the current picture. Big jumps more often mean a slow exchange response than a problem in the bot itself.',
            ru: 'Сколько миллисекунд заняло получение базового состояния счёта (открытые ордера, позиции, баланс) с биржи в начале этого торгового цикла. Чем меньше — тем быстрее бот видит актуальную картину. Большие скачки чаще говорят о медленном ответе биржи, а не о проблеме в самом боте.',
          },
        }),
        metric('books_ms', {
          label: { en: 'Books Duration (ms)', ru: 'Длительность стаканов (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds loading the books (order books) for all markets in the worklist took in this cycle. The more markets to track, the longer this step may take; that is not an error by itself.',
            ru: 'Сколько миллисекунд заняла загрузка стаканов (книг заявок) по всем рынкам из рабочего списка в этом цикле. Чем больше рынков нужно отследить, тем дольше может занимать этот шаг — само по себе это не ошибка.',
          },
        }),
        metric('reconcile_ms', {
          label: { en: 'Reconcile Duration (ms)', ru: 'Длительность сверки (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds making and executing all buy and sell decisions in this cycle took, after the account data and books were received. This is the "computation" part of the cycle, without the network delays of loading data.',
            ru: 'Сколько миллисекунд заняло принятие и исполнение всех торговых решений по покупке и продаже в этом цикле, уже после того как данные счёта и стаканы были получены. Это «расчётная» часть цикла без учёта сетевых задержек на загрузку данных.',
          },
        }),
        metric('cycle_duration_ms', {
          label: { en: 'Cycle Duration (ms)', ru: 'Длительность цикла (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: "How many milliseconds the whole trading cycle took, start to finish, including loading account data, books and making decisions. The top-level metric of the bot's speed: if it steadily grows, look at fetch_ms, books_ms and reconcile_ms separately to see which step got slower.",
            ru: 'Сколько миллисекунд занял весь торговый цикл целиком — от начала до конца, включая загрузку данных счёта, стаканов и принятие решений. Это самая верхнеуровневая метрика скорости работы бота: если она стабильно растёт, стоит посмотреть на fetch_ms, books_ms и reconcile_ms по отдельности, чтобы понять, какой именно шаг стал медленнее.',
          },
        }),
      ],
    },
    {
      id: 'discovery',
      label: { en: 'Discovery', ru: 'Discovery' },
      metrics: [
        metric('catalog_markets_total', {
          label: { en: 'Catalog Markets Total', ru: 'Всего рынков в каталоге' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets (prediction events) in total the bot sees and analyzes at the candidate search stage, before the spread, volume and other filters are applied. This is the size of the "raw" market list, which is then filtered down to catalog_candidates. A large number here is normal; it just shows that market data loads at all.',
            ru: 'Сколько всего рынков (предсказательных событий) бот видит и анализирует на этапе поиска кандидатов — ещё до применения фильтров спреда, объёма и прочего. Это размер «сырого» списка рынков, который потом отфильтровывается до catalog_candidates. Большое число тут — это нормально, оно просто показывает, что данные о рынках вообще загружаются.',
          },
        }),
        metric('discovery_dropped_date_like', {
          label: { en: 'Discovery Dropped: Date-Like', ru: 'Отброшено discovery: похожие на дату' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets were dropped entirely (both sides, yes and no, at once) at the last candidate list update because the market looks like a sports event tied to a specific date; the bot deliberately does not consider such markets for its strategy.',
            ru: 'Сколько рынков было отброшено целиком (сразу обеими сторонами — да и нет) при последнем обновлении списка кандидатов, потому что рынок похож на привязанное к конкретной дате спортивное событие — такие рынки бот сознательно не рассматривает для своей стратегии.',
          },
        }),
        metric('discovery_duration_ms', {
          label: { en: 'Discovery Duration (ms)', ru: 'Длительность discovery (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds the whole candidate market list update took, from loading the event list to building the final filtered list. A separate metric from cycle_duration_ms, because the candidate list update and the trading cycle are two independent processes that run at different frequencies.',
            ru: 'Сколько миллисекунд занял весь процесс обновления списка рынков-кандидатов — от загрузки списка событий до построения финального отфильтрованного списка. Это отдельная метрика от cycle_duration_ms, потому что обновление списка кандидатов и торговый цикл — два независимых процесса с разной частотой запуска.',
          },
        }),
        metric('discovery_errors', {
          label: { en: 'Discovery Errors', ru: 'Ошибки discovery' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times in this window the candidate market list update ended entirely with an error. If not zero, the candidate list did not update in that cycle, and the bot keeps working with the old list until the next successful attempt.',
            ru: 'Сколько раз за это окно обновление списка рынков-кандидатов полностью завершилось с ошибкой. Если не ноль — список кандидатов в этом цикле обновления не обновился, и бот продолжает работать со старым списком до следующей успешной попытки.',
          },
        }),
      ],
    },
    {
      id: 'candidates',
      label: { en: 'Candidates and Worklist', ru: 'Кандидаты и рабочий список' },
      metrics: [
        metric('catalog_candidates', {
          label: { en: 'Catalog Candidates', ru: 'Кандидаты каталога' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many markets (more precisely, individual market sides, yes/no) currently pass all of the bot's filters and are considered suitable for a new buy. This is the whole list of what the bot is willing to buy right now in principle, regardless of whether it actually buys there. Updated rarely, only when the bot revises the market list (discovery), not on every trading cycle.",
            ru: 'Сколько рынков (точнее, отдельных сторон рынка — да/нет) сейчас проходят все фильтры бота и считаются подходящими для новой покупки. Это весь список того, что бот в принципе готов покупать прямо сейчас, без привязки к тому, покупает ли он там что-то на самом деле. Обновляется редко — только когда бот пересматривает список рынков (discovery), а не на каждом торговом цикле.',
          },
        }),
        metric('books_missing', {
          label: { en: 'Missing Books', ru: 'Нет стаканов' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'For how many markets in the bot\'s current worklist the "book" (the order book: current buy and sell prices of other participants) could not be fetched in this cycle. Without a book the bot physically cannot make a decision for such a market; it is simply skipped in this cycle. This number may be steadily fairly large by itself: part of the markets in the worklist are already inactive or illiquid and have had no book on the needed side for a long time. A large but STABLE value is not an incident; only a sharp sudden rise deserves attention.',
            ru: 'Сколько рынков из текущего рабочего списка бота не удалось получить «стакан» (книгу заявок — текущие цены покупки/продажи других участников) в этом цикле. Без стакана бот физически не может принять решение по такому рынку — он просто пропускается в этом цикле. Это число может быть стабильно довольно большим само по себе: часть рынков в рабочем списке — это уже неактивные или малоликвидные рынки, у которых стакана на нужной стороне нет уже давно. Большое, но СТАБИЛЬНОЕ значение — это не авария; внимания заслуживает только резкий внезапный рост.',
          },
        }),
        metric('worklist_candidates', {
          label: { en: 'Worklist Candidates', ru: 'Кандидаты рабочего списка' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets from the current candidate list the bot actually processes in this particular trading cycle, that is, buy decisions are being made for them right now. Updated every cycle (often), unlike catalog_candidates, which updates rarely. Normally this number almost always matches catalog_candidates; a difference means the candidate list was recently updated and this trading cycle has not picked it up yet (or the other way around).',
            ru: 'Сколько рынков из текущего списка кандидатов бот реально обрабатывает в этом конкретном торговом цикле — то есть для них прямо сейчас принимаются решения о покупке. Обновляется каждый цикл (часто), в отличие от catalog_candidates, который обновляется редко. В норме это число почти всегда совпадает с catalog_candidates; разница означает, что список кандидатов недавно обновился, а этот торговый цикл ещё не успел его подхватить (или наоборот).',
          },
        }),
        metric('worklist_ex_candidates', {
          label: { en: 'Worklist Ex-Candidates', ru: 'Бывшие кандидаты в рабочем списке' },
          color: MetricColor.Cyan600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many markets in the bot\'s current worklist are NO longer in the candidate list (they no longer pass the new entry filters), but the bot has an open position or an open order there, so they still need to be handled, for example by placing a sell to exit the position. This is normal and expected: the bot does not abandon what it already bought just because the market stopped being "attractive" for new buys.',
            ru: 'Сколько рынков в текущем рабочем списке бота больше НЕ входят в список кандидатов (то есть уже не проходят фильтры на новый вход), но у бота там либо открытая позиция, либо открытый ордер — и поэтому их всё равно нужно сопровождать, например выставить продажу, чтобы выйти из позиции. Это нормально и ожидаемо: бот не бросает уже купленное только потому, что рынок перестал быть «привлекательным» для новых покупок.',
          },
        }),
      ],
    },
    {
      id: 'drop-reasons',
      label: { en: 'Drop Reasons', ru: 'Причины отсева' },
      metrics: [
        metric('discovery_dropped_no_price', {
          label: { en: 'Discovery Dropped: No Price', ru: 'Отброшено discovery: нет цены' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped because no proper buy/sell prices arrived for them: for example, the buy price turned out higher than the sell price, or one of the prices did not arrive at all. A market cannot be assessed without a correct price.',
            ru: 'Сколько сторон рынка было отброшено, потому что по ним не пришли нормальные цены покупки/продажи — например, цена покупки оказалась выше цены продажи или одна из цен вообще не пришла. Без корректной цены оценить рынок невозможно.',
          },
        }),
        metric('discovery_dropped_bid_range', {
          label: { en: 'Discovery Dropped: Bid Range', ru: 'Отброшено discovery: диапазон бида' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped because the current buy price is outside the allowed entry range: the market is either too expensive or too cheap for the current strategy settings.',
            ru: 'Сколько сторон рынка было отброшено, потому что текущая цена покупки находится за пределами разрешённого диапазона входа — рынок либо слишком дорогой, либо слишком дешёвый по текущим настройкам стратегии.',
          },
        }),
        metric('discovery_dropped_spread', {
          label: { en: 'Discovery Dropped: Spread', ru: 'Отброшено discovery: спред' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many market sides were dropped because the difference between the buy and sell price (the spread) is too small: the bot's strategy does not pay off on such a narrow spread.",
            ru: 'Сколько сторон рынка было отброшено, потому что разница между ценой покупки и продажи (спред) слишком маленькая — на таком узком спреде стратегии бота невыгодно работать.',
          },
        }),
        metric('discovery_dropped_volume', {
          label: { en: 'Discovery Dropped: Volume', ru: 'Отброшено discovery: объём' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped because their trading volume is below the minimum allowed: the market is too quiet to enter and exit a position safely.',
            ru: 'Сколько сторон рынка было отброшено, потому что объём торгов по ним меньше минимально допустимого — слишком тихий рынок, чтобы безопасно входить и выходить из позиции.',
          },
        }),
        metric('discovery_dropped_days_to_end', {
          label: { en: 'Discovery Dropped: Days to End', ru: 'Отброшено discovery: дней до конца' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: "How many market sides were dropped because fewer than the minimum required days remain until the event ends: a market too close to resolution does not fit the bot's strategy.",
            ru: 'Сколько сторон рынка было отброшено, потому что до завершения события осталось меньше минимально нужного количества дней — слишком близкий к разрешению рынок не подходит под стратегию бота.',
          },
        }),
        metric('discovery_dropped_market_age', {
          label: { en: 'Discovery Dropped: Market Age', ru: 'Отброшено discovery: возраст рынка' },
          color: MetricColor.Slate500,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many market sides were dropped because the market itself is too young, created very recently. New markets usually still have unstable prices, and the bot waits for the market to "settle".',
            ru: 'Сколько сторон рынка было отброшено, потому что сам рынок слишком молодой, создан совсем недавно — у новых рынков обычно ещё нестабильные цены, и бот выжидает, пока рынок «устоится».',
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
            en: 'How many orders (buy or sell) the bot actually has resting on the Polymarket exchange right now, according to the exchange itself. The total number of open orders right now; the split into buy and sell is in orders_buy and orders_sell.',
            ru: 'Сколько ордеров (заявок на покупку или продажу) сейчас реально стоит у бота на бирже Polymarket, по данным самой биржи. Это общее число открытых заявок прямо сейчас; разбивка на покупку и продажу — в orders_buy и orders_sell.',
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
        metric('trade_post', {
          label: { en: 'Post Actions', ru: 'Действия выставления' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many buy or sell orders the bot actually placed on the exchange in this cycle, that is, the request was accepted by the exchange. Counts both brand-new orders and those that appeared after re-placing a resting order.',
            ru: 'Сколько заявок на покупку или продажу бот реально успешно выставил на биржу в этом цикле — то есть запрос принят биржей. Считает и совсем новые заявки, и те, что появились после переустановки уже стоящей заявки.',
          },
        }),
        metric('trade_cancel', {
          label: { en: 'Cancel Actions', ru: 'Действия отмены' },
          color: MetricColor.Blue600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many orders the bot actually canceled on the exchange in this cycle. Counts both standalone cancels and cancels that were part of re-placing an order.',
            ru: 'Сколько заявок бот реально успешно отменил на бирже в этом цикле. Считает и самостоятельные отмены, и отмены, которые были частью переустановки заявки.',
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
            en: 'How many times in this cycle the bot placed a first new buy order in a market that had no open buy order before. Zero is fine if all target positions are already built or there are no suitable new markets right now.',
            ru: 'Сколько раз в этом цикле бот впервые поставил новую заявку на покупку на рынке, где раньше открытой заявки на покупку не было. Ноль — нормально, если все целевые позиции уже набраны или подходящих новых рынков сейчас нет.',
          },
        }),
        metric('buy_keep', {
          label: { en: 'Buy Keep', ru: 'Покупка: оставить' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many resting buy orders the bot left unchanged in this cycle because their price and size still fit. As with selling, a large number here is a sign of market stability, not a problem.',
            ru: 'Сколько уже стоящих заявок на покупку бот в этом цикле оставил без изменений, потому что цена и размер всё ещё подходящие. Как и с продажей, большое число тут — признак стабильности рынка, а не проблема.',
          },
        }),
        metric('buy_replace', {
          label: { en: 'Buy Replace', ru: 'Покупка: заменить' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many resting buy orders the bot canceled and re-placed in this cycle, at a new price or with a new size (details in buy_replace_reprice and buy_replace_size_change).',
            ru: 'Сколько уже стоящих заявок на покупку бот в этом цикле отменил и переставил заново — по новой цене или с новым размером (подробности — в buy_replace_reprice и buy_replace_size_change).',
          },
        }),
        metric('buy_blocked', {
          label: { en: 'Buy Blocked', ru: 'Покупка заблокирована' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times in this cycle the bot wanted to place or keep a buy order but could not; the specific reason shows in buy_blocked_no_book and buy_blocked_below_min.',
            ru: 'Сколько раз в этом цикле бот хотел поставить или поддержать заявку на покупку, но не смог — конкретная причина видна в buy_blocked_no_book и buy_blocked_below_min.',
          },
        }),
        metric('buy_stop', {
          label: { en: 'Buy Stop', ru: 'Покупка: стоп' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot fully canceled in this cycle because further buying is no longer needed or allowed: for example, the needed position size is already built, the market dropped out of the candidate list or got blacklisted (the exact reason is in buy_stop_no_deficit, buy_stop_market_dropped_out, buy_stop_no_candidate, buy_stop_entry_blacklisted, buy_stop_queue_too_deep).',
            ru: 'Сколько заявок на покупку бот в этом цикле отменил полностью, потому что покупать дальше уже не нужно или нельзя — например, нужный размер позиции уже набран, рынок выпал из списка кандидатов или попал в чёрный список (точная причина — в buy_stop_no_deficit, buy_stop_market_dropped_out, buy_stop_no_candidate, buy_stop_entry_blacklisted, buy_stop_queue_too_deep).',
          },
        }),
        metric('blacklisted_entries', {
          label: { en: 'Blacklisted Entries', ru: 'Записи в блэклисте' },
          color: MetricColor.Amber600,
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'How many different markets are on the buy "blacklist" right now: markets where the exchange refused a buy several times in a row for lack of balance, and the bot temporarily stopped entering them so as not to waste attempts. A market is removed from the list automatically once it stops being a problem. A protective mechanism, not a measure of losses.',
            ru: 'Сколько разных рынков сейчас находятся в «чёрном списке» на покупку — это рынки, где биржа несколько раз подряд отказала в покупке из-за нехватки баланса, и бот временно перестал туда заходить, чтобы не тратить попытки впустую. Рынок убирается из списка автоматически, когда перестаёт быть проблемным. Это защитный механизм, а не показатель размера потерь.',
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
        metric('buy_replace_reprice', {
          label: { en: 'Buy Replace: Reprice', ru: 'Покупка: замена — переоценка' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot re-placed in this cycle only because the price changed: the desired position size stayed the same, there was just a better entry price.',
            ru: 'Сколько заявок на покупку бот переставил в этом цикле только из-за изменения цены — желаемый размер позиции не менялся, просто появилась более выгодная цена для входа.',
          },
        }),
        metric('buy_replace_size_change', {
          label: { en: 'Buy Replace: Size Change', ru: 'Покупка: замена — смена размера' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot re-placed in this cycle because the needed top-up size changed: for example, part of the order already filled, or the target position size changed, while the price stayed the same.',
            ru: 'Сколько заявок на покупку бот переставил в этом цикле из-за изменения нужного объёма докупки — например, часть заявки уже исполнилась, или целевой размер позиции изменился, а цена осталась прежней.',
          },
        }),
        metric('buy_stop_no_deficit', {
          label: { en: 'Buy Stop: No Deficit', ru: 'Покупка: стоп — нет дефицита' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot canceled in this cycle because the needed position size is already fully built and no more buying is required. A good, expected outcome.',
            ru: 'Сколько заявок на покупку бот отменил в этом цикле, потому что нужный размер позиции уже набран целиком — докупать больше не требуется. Это хороший, ожидаемый исход.',
          },
        }),
        metric('buy_stop_market_dropped_out', {
          label: { en: 'Buy Stop: Market Dropped Out', ru: 'Покупка: стоп — рынок выпал' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot canceled in this cycle because the market where the order rested stopped passing the new entry filters: for example, the spread narrowed or the volume fell. The position can no longer be grown there, although what was already bought is left alone.',
            ru: 'Сколько заявок на покупку бот отменил в этом цикле, потому что рынок, где уже стояла заявка, перестал проходить фильтры на новый вход — например, спред сузился или объём упал. Продолжать наращивать позицию там больше нельзя, хотя уже купленное при этом не трогается.',
          },
        }),
        metric('buy_stop_no_candidate', {
          label: { en: 'Buy Stop: No Candidate', ru: 'Покупка: стоп — нет кандидата' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Similar to buy_stop_market_dropped_out, but for the case when there was no buy order yet: by the start of the cycle the market was already out of the candidate list, so a new buy order for it was not even placed.',
            ru: 'Похоже на buy_stop_market_dropped_out, но для случая, когда заявки на покупку ещё не было: рынок к началу цикла уже не входил в список кандидатов, поэтому новую заявку на покупку по нему даже не стали выставлять.',
          },
        }),
        metric('buy_stop_entry_blacklisted', {
          label: { en: 'Buy Stop: Entry Blacklisted', ru: 'Покупка: стоп — вход в блэклисте' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many buy orders the bot canceled or did not place in this cycle because the market got on the buy blacklist: the exchange refused buys there several times in a row for lack of balance, and the bot temporarily stopped entering it.',
            ru: 'Сколько заявок на покупку бот отменил или не стал выставлять в этом цикле из-за того, что рынок попал в чёрный список на покупку — биржа несколько раз подряд отказала там в покупке из-за нехватки баланса, и бот временно перестал туда заходить.',
          },
        }),
        metric('buy_stop_queue_too_deep', {
          label: { en: 'Buy Stop: Queue Too Deep', ru: 'Покупка: стоп — очередь слишком глубокая' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many buy orders the bot canceled in this cycle because too much of other participants' buy size already rests ahead of the good price (more than the allowed USD limit): entering at a reasonable price is not possible right now.",
            ru: 'Сколько заявок на покупку бот отменил в этом цикле, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок на покупку (больше разрешённого лимита в USD) — войти по разумной цене сейчас не получится.',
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
            en: 'How many times in this cycle the bot placed a first sell order for a bought position that had no sell order before. Zero is fine if all bought positions already have sell orders.',
            ru: 'Сколько раз в этом цикле бот впервые поставил заявку на продажу по какой-то купленной позиции, у которой раньше не было ни одной заявки на продажу. Ноль — нормально, если все уже купленные позиции и так уже сопровождаются продающими заявками.',
          },
        }),
        metric('sell_keep', {
          label: { en: 'Sell Keep', ru: 'Продажа: оставить' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many resting sell orders the bot left unchanged in this cycle because their price and size are still optimal. A large number is a good sign of stability: the bot does not touch orders without need.',
            ru: 'Сколько уже стоящих заявок на продажу бот в этом цикле оставил без изменений, потому что их цена и размер всё ещё оптимальны. Большое число — хороший знак стабильности: бот не дёргает заявки без нужды.',
          },
        }),
        metric('sell_replace', {
          label: { en: 'Sell Replace', ru: 'Продажа: заменить' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many resting sell orders the bot canceled and re-placed in this cycle, at a new price or with a different size (the detailed reason is in sell_replace_reprice, sell_replace_expand and sell_replace_reduce). Re-placing as such is normal working activity, not an error.',
            ru: 'Сколько уже стоящих заявок на продажу бот в этом цикле отменил и переставил заново — по новой цене или с другим размером (подробная причина — в sell_replace_reprice, sell_replace_expand и sell_replace_reduce). Сама переустановка — это нормальная рабочая активность, а не ошибка.',
          },
        }),
        metric('sell_blocked', {
          label: { en: 'Sell Blocked', ru: 'Продажа заблокирована' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many times in this cycle the bot wanted to place or keep a sell order but could not, for one of the specific reasons: no book, too small a size, or too long a queue ahead of the needed price (details in sell_blocked_no_book, sell_blocked_below_min and sell_blocked_queue_too_deep).',
            ru: 'Сколько раз в этом цикле бот хотел поставить или поддержать заявку на продажу, но не смог — по одной из конкретных причин: нет стакана, слишком маленький размер или слишком длинная очередь перед нужной ценой (детали — в sell_blocked_no_book, sell_blocked_below_min и sell_blocked_queue_too_deep).',
          },
        }),
        metric('sell_stop', {
          label: { en: 'Sell Stop', ru: 'Продажа: стоп' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many sell orders the bot fully canceled in this cycle, without re-placing, because there is nothing left to sell: the position is already sold out. The expected end of a position's life cycle, not a failure.",
            ru: 'Сколько заявок на продажу бот в этом цикле отменил полностью, без переустановки, потому что продавать больше нечего — позиция уже распродана. Это ожидаемое завершение жизненного цикла позиции, а не сбой.',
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
            en: 'How many times in this cycle the bot could not place or update a sell order because there was no buyer book available for the market; without it, it is unclear at what price selling is safe. Zero means the books for selling were fine.',
            ru: 'Сколько раз в этом цикле бот не смог поставить или обновить заявку на продажу, потому что не было доступного стакана покупателей по этому рынку — без него непонятно, по какой цене продавать безопасно. Ноль — значит со стаканами для продажи всё было в порядке.',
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
            en: "How many times the bot did not place a sell order because too much of other participants' size already rests ahead of the good price (more than the allowed USD limit): the sell queue is too deep, and the bot's order would sit there with almost no chance to fill at a reasonable price.",
            ru: 'Сколько раз бот не стал ставить заявку на продажу, потому что перед выгодной ценой уже стоит слишком большой объём чужих заявок (больше разрешённого лимита в USD) — то есть очередь на продажу слишком глубокая, и заявка бота простояла бы там почти без шансов исполниться по адекватной цене.',
          },
        }),
        metric('sell_replace_reprice', {
          label: { en: 'Sell Replace: Reprice', ru: 'Продажа: замена — переоценка' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot re-placed in this cycle only because the price changed: the order size stayed the same, the market just moved and a better or safer sell price appeared.',
            ru: 'Сколько заявок на продажу бот переставил в этом цикле только из-за изменения цены — размер заявки остался тот же, просто рынок изменился и появилась более выгодная или более безопасная цена для продажи.',
          },
        }),
        metric('sell_replace_expand', {
          label: { en: 'Sell Replace: Expand', ru: 'Продажа: замена — расширение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot re-placed in this cycle with a larger size. This happens when the position grew, for example more contracts were bought, and the old sell order covered only part of the position while the new one covers more.',
            ru: 'Сколько заявок на продажу бот переставил в этом цикле, увеличив размер. Это происходит, когда позиция выросла — например, докупили ещё контрактов — и старая заявка на продажу покрывала только часть позиции, а новая покрывает больше.',
          },
        }),
        metric('sell_replace_reduce', {
          label: { en: 'Sell Replace: Reduce', ru: 'Продажа: замена — сокращение' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot re-placed in this cycle with a smaller size. Usually it means part of the position was already sold earlier, and the order has to be adjusted to what is left.',
            ru: 'Сколько заявок на продажу бот переставил в этом цикле, уменьшив размер. Обычно это значит, что часть позиции уже была продана ранее, и заявку нужно скорректировать под то, что осталось.',
          },
        }),
        metric('sell_stop_no_inventory', {
          label: { en: 'Sell Stop: No Inventory', ru: 'Продажа: стоп — нет инвентаря' },
          color: MetricColor.Pink600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many sell orders the bot canceled in this cycle because there is nothing left to sell: the position in this market is already fully sold out. Currently the only reason selling stops at all.',
            ru: 'Сколько заявок на продажу бот отменил в этом цикле, потому что продавать больше нечего — позиция по этому рынку уже полностью распродана. Сейчас это единственная причина, по которой продажа вообще останавливается.',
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
