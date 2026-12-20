import { MetricColor } from '@app/shared/metric-colors';
import {
  metric,
  MetricConfig,
  MetricsGroupDefinition,
  MetricsServiceDefinition,
} from '@app/shared/metrics-catalog-metric';

// Strategy instances of polyprices-paper-bot (its plans/04): one Flatline service per instance,
// `paper:<instance ID>`, every instance sending the same names. The catalog is resolved by the
// prefix, like `hardware:`; the only per-kind difference is which filters of the strategy can
// drop a candidate — the kind is the instance ID up to the first dash (h02-d40-w6h-t7d → h02).
export const PAPER_SERVICE_PREFIX = 'paper:';

interface SkipReason {
  id: string;
  en: string;
  ru: string;
}

const SKIP_REASONS: Record<string, SkipReason> = {
  spread: { id: 'spread', en: 'spread wider than 6¢ right now', ru: 'спред сейчас шире 6 ¢' },
  dense: {
    id: 'dense',
    en: 'a quote (own, a ladder step or a basket) is not dense: a side is missing or the spread is over 10¢',
    ru: 'котировка (своя, ступени лестницы или корзины) не плотная: нет стороны или спред больше 10 ¢',
  },
  days_to_end: {
    id: 'days_to_end',
    en: 'too little time left to the planned end',
    ru: 'до планового конца рынка слишком мало',
  },
  age: { id: 'age', en: 'the market is younger than a day', ru: 'рынок моложе суток' },
  gap: { id: 'gap', en: 'data gaps inside the signal window', ru: 'дыры в данных внутри окна сигнала' },
  window: {
    id: 'window',
    en: 'the move did not fit in the window: the price had already left the level before it started',
    ru: 'движение не уложилось в окно: цена ушла от уровня ещё до его начала',
  },
  confirm: { id: 'confirm', en: 'the deviation did not hold for 10 minutes', ru: 'отклонение не удержалось 10 минут' },
  shock_path: {
    id: 'shock_path',
    en: 'the drop path is not clean (net move / path < 0.7)',
    ru: 'путь обвала не чистый (чистый ход / путь < 0.7)',
  },
  shock_calm: {
    id: 'shock_calm',
    en: 'the drop did not start from calm (±10 pp over 3 days)',
    ru: 'обвал не из штиля (±10 п.п. за 3 дня)',
  },
  shock_size: {
    id: 'shock_size',
    en: 'the drop is small against the usual volatility (< 10×)',
    ru: 'обвал мал относительно обычной изменчивости (< 10×)',
  },
  shock_history: {
    id: 'shock_history',
    en: 'fewer than 5 volatility windows in 14 days to judge the shock',
    ru: 'меньше 5 окон изменчивости за 14 дней — шок не оценить',
  },
  min_price: { id: 'min_price', en: 'the entry price is below the minimum', ru: 'цена входа ниже минимальной' },
  cooldown: {
    id: 'cooldown',
    en: 'a signal on this market or key was already given',
    ru: 'сигнал по этому рынку или ключу уже был',
  },
};

// Filters each kind applies, in the order of its card in the bot's plans/00 §4.
const KIND_SKIPS: Record<string, string[]> = {
  h02: ['spread', 'days_to_end', 'age', 'gap', 'window', 'min_price', 'cooldown'],
  h02f: ['spread', 'days_to_end', 'age', 'gap', 'window', 'confirm', 'min_price', 'cooldown'],
  h10s: [
    'spread',
    'days_to_end',
    'age',
    'gap',
    'window',
    'shock_path',
    'shock_calm',
    'shock_size',
    'shock_history',
    'min_price',
    'cooldown',
  ],
  h26: ['dense', 'days_to_end', 'age', 'min_price', 'cooldown'],
  h27: ['dense', 'days_to_end', 'age', 'min_price', 'cooldown'],
  h80: ['dense', 'days_to_end', 'min_price', 'cooldown'],
  h42: ['days_to_end', 'min_price', 'cooldown'],
  h20: ['dense', 'days_to_end', 'min_price'],
};

export function paperInstanceKind(service: string): string {
  return service.slice(PAPER_SERVICE_PREFIX.length).split('-')[0] ?? '';
}

function money(name: string, en: string, ru: string, descEn: string, descRu: string, color: MetricColor): MetricConfig {
  return metric(name, {
    label: { en, ru },
    unit: 'money',
    aggregation: 'last',
    color,
    description: { en: descEn, ru: descRu },
  });
}

function events(
  name: string,
  en: string,
  ru: string,
  descEn: string,
  descRu: string,
  color: MetricColor,
): MetricConfig {
  return metric(name, {
    label: { en, ru },
    aggregation: 'sum',
    integerValued: true,
    color,
    description: { en: descEn, ru: descRu },
  });
}

const ACCOUNT: MetricsGroupDefinition = {
  id: 'account',
  label: { en: 'Account', ru: 'Счёт' },
  metrics: [
    money(
      'paper_equity_usd',
      'Equity (bid)',
      'Стоимость счёта (бид)',
      'The main curve: free cash plus open positions valued at the bid of their book — what the account would fetch if everything were sold now. Starts at $10,000.',
      'Главная кривая: свободные деньги плюс открытые позиции по биду их стакана — сколько счёт выручил бы, продав всё сейчас. Старт — $10 000.',
      MetricColor.Green600,
    ),
    money(
      'paper_equity_mid_usd',
      'Equity (mid)',
      'Стоимость счёта (середина)',
      'The same at the dense mid price. The gap to the bid equity is what thin books cost on liquidation; it matters for hold-to-outcome strategies.',
      'То же по плотной середине. Разрыв с кривой по биду — цена тонких стаканов при ликвидации; важно для стратегий «до исхода».',
      MetricColor.Lime600,
    ),
    money(
      'paper_cash_usd',
      'Free Cash',
      'Свободные деньги',
      'Cash not tied up in positions. At zero, signals are rejected (reject: cash).',
      'Деньги вне позиций. На нуле сигналы отклоняются (отказ: деньги).',
      MetricColor.Teal700,
    ),
    money(
      'paper_exposure_usd',
      'Invested',
      'Вложено',
      'Money in open positions at their entry price.',
      'Деньги в открытых позициях по цене входа.',
      MetricColor.Cyan700,
    ),
    money(
      'paper_realized_pnl_usd',
      'Realized PnL',
      'Реализованный результат',
      'Cumulative result of closed positions since the instance started.',
      'Нарастающий результат закрытых позиций с запуска экземпляра.',
      MetricColor.Green600,
    ),
    money(
      'paper_unrealized_pnl_usd',
      'Unrealized PnL',
      'Нереализованный результат',
      'Open positions at the bid minus what was invested in them.',
      'Открытые позиции по биду минус вложенное в них.',
      MetricColor.Amber600,
    ),
    metric('paper_open_positions', {
      label: { en: 'Open Positions', ru: 'Открытых позиций' },
      aggregation: 'last',
      integerValued: true,
      color: MetricColor.Blue600,
      description: {
        en: 'Positions held right now, one per market at most.',
        ru: 'Позиций сейчас, не больше одной на рынок.',
      },
    }),
    metric('paper_awaiting_outcome', {
      label: { en: 'Awaiting Outcome', ru: 'Ждут исхода' },
      aggregation: 'last',
      integerValued: true,
      color: MetricColor.Blue400,
      description: {
        en: 'Open positions whose market has ended but whose outcome is not announced yet.',
        ru: 'Открытые позиции, рынок которых закончился, а исход ещё не объявлен.',
      },
    }),
    metric('paper_closed_events', {
      label: { en: 'Closed Events', ru: 'Закрытых событий' },
      aggregation: 'last',
      integerValued: true,
      color: MetricColor.Violet600,
      description: {
        en: 'Distinct events with a closed position, cumulative: the verdict unit. Before 30 it is too early; 50 and a positive lower bound confirm the strategy (bot plans/00 §1.2).',
        ru: 'Разных событий с закрытой позицией, нарастающий итог — единица вердикта. До 30 — рано; 50 и нижняя граница > 0 — стратегия подтверждена (бот, plans/00 §1.2).',
      },
    }),
    metric('paper_closed_roi_ratio', {
      label: { en: 'ROI (closed)', ru: 'Доход (закрытые)' },
      aggregation: 'last',
      color: MetricColor.Violet400,
      description: {
        en: 'Return per invested dollar over closed positions: Σ PnL / Σ invested. The verdict measure, compared with the lab holdout.',
        ru: 'Доход на вложенный доллар по закрытым позициям: Σ PnL / Σ вложено. Мера вердикта, сравнивается с holdout лаборатории.',
      },
    }),
    metric('paper_marked_roi_ratio', {
      label: { en: 'ROI (marked)', ru: 'Доход (с открытыми)' },
      aggregation: 'last',
      color: MetricColor.Pink600,
      description: {
        en: 'The same including open positions at the bid — the interim estimate for strategies that hold to the outcome for months.',
        ru: 'То же вместе с открытыми позициями по биду — промежуточная оценка для стратегий, держащих до исхода месяцами.',
      },
    }),
    metric('paper_win_ratio', {
      label: { en: 'Win Rate', ru: 'Доля в плюсе' },
      aggregation: 'last',
      color: MetricColor.Pink500,
      description: {
        en: 'Share of closed positions with a positive result.',
        ru: 'Доля закрытых позиций с положительным результатом.',
      },
    }),
    metric('paper_status', {
      label: { en: 'Status', ru: 'Статус' },
      aggregation: 'last',
      integerValued: true,
      color: MetricColor.Slate500,
      description: {
        en: '1 active (new entries), 2 drain (no new entries, positions run to exit), 3 failed (the strategy crashed and was drained by the bot).',
        ru: '1 активен (новые входы), 2 слив (входов нет, позиции ведутся до выхода), 3 сбой (стратегия упала, бот перевёл её в слив).',
      },
    }),
  ],
};

const MARKET_VIEW: MetricsGroupDefinition = {
  id: 'market-view',
  label: { en: 'How It Sees the Market', ru: 'Как видит рынок' },
  metrics: [
    metric('paper_watched', {
      label: { en: 'Watched', ru: 'Под наблюдением' },
      aggregation: 'last',
      integerValued: true,
      color: MetricColor.Cyan600,
      description: {
        en: 'Markets (for ladders and baskets — groups) that passed the preconditions and are checked for the signal.',
        ru: 'Рынков (у лестниц и корзин — групп), прошедших предусловия и проверяемых на сигнал.',
      },
    }),
    metric('paper_trigger_strength_max', {
      label: { en: 'Trigger Strength', ru: 'Сила срабатывания' },
      aggregation: 'max',
      color: MetricColor.Orange600,
      description: {
        en: 'How close the market came to the strategy trigger this minute, the best market: 1 = the threshold (H02: rise / Δ; H10: drop / Δ; H42: drop / 20 pp; ladders: violation / threshold; H80: peaks / (R × mid); H20: daily rise / 20 pp). 0.3 — the market is calm; 0.9 — almost a signal; above 1 without candidates — a bug.',
        ru: 'Насколько близко лучший рынок подошёл к порогу стратегии за минуту: 1 = порог (H02: подъём / Δ; H10: обвал / Δ; H42: падение / 20 п.п.; лестницы: нарушение / порог; H80: пики / (R × середина); H20: суточный подъём / 20 п.п.). 0.3 — рынок спокоен; 0.9 — почти сигнал; больше 1 без кандидатов — ошибка.',
      },
    }),
    events(
      'paper_candidates_n',
      'Candidates',
      'Кандидатов',
      'The main trigger fired, before the strategy filters. Candidates = skips + signals.',
      'Основное условие сработало, до фильтров стратегии. Кандидаты = пропуски + сигналы.',
      MetricColor.Orange600,
    ),
  ],
};

function skipsGroup(kind: string): MetricsGroupDefinition {
  const ids = KIND_SKIPS[kind] ?? Object.keys(SKIP_REASONS);
  return {
    id: 'skips',
    label: { en: 'Dropped by Strategy Filters', ru: 'Отброшено фильтрами стратегии' },
    metrics: ids.map((id) => {
      const reason = SKIP_REASONS[id] ?? { id, en: id, ru: id };
      return events(
        `paper_skip_${reason.id}_n`,
        `Skip: ${reason.id}`,
        `Пропуск: ${reason.id}`,
        `Candidates dropped because ${reason.en}. Counted by the first filter that failed.`,
        `Кандидатов отброшено: ${reason.ru}. Считается по первому несработавшему фильтру.`,
        MetricColor.Amber500,
      );
    }),
  };
}

const DECISIONS: MetricsGroupDefinition = {
  id: 'decisions',
  label: { en: 'Signals and Engine Decisions', ru: 'Сигналы и решения движка' },
  metrics: [
    events(
      'paper_signals_n',
      'Signals',
      'Сигналов',
      'Candidates that passed every filter. Signals = rejects + entries.',
      'Кандидатов, прошедших все фильтры. Сигналы = отказы + входы.',
      MetricColor.Green600,
    ),
    events(
      'paper_reject_cash_n',
      'Reject: cash',
      'Отказ: деньги',
      'Signal rejected: not enough free cash for the nominal.',
      'Сигнал отклонён: не хватает свободных денег на номинал.',
      MetricColor.Red500,
    ),
    events(
      'paper_reject_position_n',
      'Reject: position',
      'Отказ: позиция',
      'Signal rejected: the instance already holds this market.',
      'Сигнал отклонён: позиция по этому рынку уже есть.',
      MetricColor.Red500,
    ),
    events(
      'paper_reject_drain_n',
      'Reject: drain',
      'Отказ: слив',
      'Signal rejected: the instance is draining.',
      'Сигнал отклонён: экземпляр в сливе.',
      MetricColor.Red500,
    ),
    events(
      'paper_reject_stale_n',
      'Reject: stale data',
      'Отказ: несвежие данные',
      'Signal rejected: the data are stale.',
      'Сигнал отклонён: данные несвежие.',
      MetricColor.Red500,
    ),
    events(
      'paper_reject_depth_n',
      'Reject: no depth',
      'Отказ: нет глубины',
      'Signal rejected: the book has nothing to buy at the signal price.',
      'Сигнал отклонён: в стакане нечего купить по цене сигнала.',
      MetricColor.Red600,
    ),
    events(
      'paper_panics_n',
      'Strategy Crashes',
      'Падения стратегии',
      'The strategy panicked; the bot drains the instance.',
      'Стратегия упала; бот переводит экземпляр в слив.',
      MetricColor.Red600,
    ),
  ],
};

const TRADES: MetricsGroupDefinition = {
  id: 'trades',
  label: { en: 'Entries and Exits', ru: 'Входы и выходы' },
  metrics: [
    events(
      'paper_entries_n',
      'Entries',
      'Входов',
      'Paper buys filled against the book.',
      'Бумажных покупок, исполненных по стакану.',
      MetricColor.Blue600,
    ),
    events(
      'paper_entries_partial_n',
      'Partial Entries',
      'Частичных входов',
      'Entries where the book depth did not cover the $50 nominal at the signal price.',
      'Входов, где глубины стакана не хватило на номинал $50 по цене сигнала.',
      MetricColor.Amber600,
    ),
    events(
      'paper_entries_no_book_n',
      'Entries Without Book',
      'Входов без стакана',
      'Entries priced from the quote without a book: depth unknown.',
      'Входов по котировке без стакана: глубина неизвестна.',
      MetricColor.Amber700,
    ),
    events(
      'paper_exit_time_n',
      'Exit: time',
      'Выход: срок',
      'Positions sold at the bid when their holding time ran out.',
      'Позиций продано по биду по истечении срока.',
      MetricColor.Teal500,
    ),
    events(
      'paper_exit_condition_n',
      'Exit: condition',
      'Выход: условие',
      'Positions sold when the strategy exit condition held (H27 fix).',
      'Позиций продано по условию стратегии (H27 fix).',
      MetricColor.Teal500,
    ),
    events(
      'paper_exit_outcome_won_n',
      'Outcome: won',
      'Исход: за нас',
      'Positions settled by the outcome in their favor.',
      'Позиций закрыто исходом в их пользу.',
      MetricColor.Green600,
    ),
    events(
      'paper_exit_outcome_lost_n',
      'Outcome: lost',
      'Исход: против',
      'Positions settled by the outcome against them.',
      'Позиций закрыто исходом против них.',
      MetricColor.Red600,
    ),
  ],
};

const EXECUTION: MetricsGroupDefinition = {
  id: 'execution',
  label: { en: 'Execution Quality', ru: 'Качество исполнения' },
  metrics: [
    metric('paper_entry_fill_ratio_avg', {
      label: { en: 'Entry Fill', ru: 'Исполнено от номинала' },
      aggregation: 'avg',
      color: MetricColor.Blue600,
      description: {
        en: 'Filled share of the $50 nominal, average over the minute entries.',
        ru: 'Исполненная доля номинала $50, среднее по входам минуты.',
      },
    }),
    metric('paper_entry_slippage_ratio_avg', {
      label: { en: 'Entry Slippage', ru: 'Проскальзывание входа' },
      aggregation: 'avg',
      color: MetricColor.Amber600,
      description: {
        en: 'Average fill price through the book over the best ask, minus 1.',
        ru: 'Средняя цена прохода по стакану к лучшему аску минус 1.',
      },
    }),
    metric('paper_entry_price_avg', {
      label: { en: 'Entry Price', ru: 'Цена входа' },
      unit: 'money',
      aggregation: 'avg',
      color: MetricColor.Cyan700,
      description: {
        en: 'Average fill price per share. Cheap entries (H80 at 3–10¢) need hundreds to thousands of shares.',
        ru: 'Средняя цена акции на входе. Дешёвые входы (H80 по 3–10 ¢) — сотни и тысячи акций.',
      },
    }),
    metric('paper_entry_delay_ms_avg', {
      unit: 'durationMs',
      label: { en: 'Entry Delay Avg', ru: 'Задержка входа: средн.' },
      aggregation: 'avg',
      color: MetricColor.Violet600,
      description: {
        en: 'From the fetcher observing the quote to the decision. The main risk of H02 and H10: half of the reversion happens in the first hour.',
        ru: 'От наблюдения котировки фетчером до решения. Главный риск H02 и H10: половина отката — в первый час.',
      },
    }),
    metric('paper_entry_delay_ms_max', {
      unit: 'durationMs',
      label: { en: 'Entry Delay Peak', ru: 'Задержка входа: пик' },
      aggregation: 'max',
      color: MetricColor.Violet400,
      description: { en: 'The slowest entry of the period.', ru: 'Самый медленный вход за период.' },
    }),
    metric('paper_entry_book_age_ms_max', {
      unit: 'durationMs',
      label: { en: 'Book Age at Entry', ru: 'Возраст стакана на входе' },
      aggregation: 'max',
      color: MetricColor.Slate500,
      description: {
        en: 'Oldest book an entry was filled against.',
        ru: 'Самый старый стакан, по которому исполнен вход.',
      },
    }),
    metric('paper_exit_slippage_ratio_avg', {
      label: { en: 'Exit Slippage', ru: 'Проскальзывание выхода' },
      aggregation: 'avg',
      color: MetricColor.Amber500,
      description: {
        en: 'Best bid over the average sale price through the book, minus 1; sales only, not outcomes.',
        ru: 'Лучший бид к средней цене продажи по стакану минус 1; только продажи, не исходы.',
      },
    }),
  ],
};

const COST: MetricsGroupDefinition = {
  id: 'cost',
  label: { en: 'Cost', ru: 'Стоимость' },
  metrics: [
    metric('paper_strategy_ms_avg', {
      unit: 'durationMs',
      label: { en: 'Strategy Time Avg', ru: 'Время стратегии: средн.' },
      aggregation: 'avg',
      color: MetricColor.Slate500,
      description: { en: 'One strategy call, average.', ru: 'Один вызов стратегии, среднее.' },
    }),
    metric('paper_strategy_ms_max', {
      unit: 'durationMs',
      label: { en: 'Strategy Time Peak', ru: 'Время стратегии: пик' },
      aggregation: 'max',
      color: MetricColor.Slate500,
      description: { en: 'The slowest strategy call.', ru: 'Самый медленный вызов стратегии.' },
    }),
    metric('heartbeat', {
      label: { en: 'Heartbeat', ru: 'Пульс' },
      aggregation: 'max',
      integerValued: true,
      color: MetricColor.Green600,
      description: {
        en: '1 in every minute the bot ran the instance.',
        ru: '1 в каждой минуте, когда бот вёл экземпляр.',
      },
    }),
  ],
};

export function paperInstanceDefinition(kind: string): MetricsServiceDefinition {
  return {
    service: PAPER_SERVICE_PREFIX,
    groups: [ACCOUNT, MARKET_VIEW, skipsGroup(kind), DECISIONS, TRADES, EXECUTION, COST],
  };
}
