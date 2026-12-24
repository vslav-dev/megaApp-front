import { MetricColor } from '@app/shared/metric-colors';
import {
  LocalizedText,
  metric,
  MetricConfig,
  MetricsGroupDefinition,
  MetricsServiceDefinition,
} from '@app/shared/metrics-catalog-metric';
import { CompositeMetricDefinition, CompositeMetricSource } from '@app/shared/types';

// The paper bot since 23.12.2026 (polyprices-paper-bot plans/10): one service, one group per
// strategy, only its money. Everything else the bot counts is in its own database. The
// strategies, their rules and yardsticks are listed in its plans/00 §3.

interface Strategy {
  id: string; // the bot's instance ID; metric names carry it with _ for -
  label: LocalizedText;
  rule: LocalizedText;
}

const ONE_OFF: LocalizedText = {
  en: 'Only one-off questions: no price levels to touch, no series asked ten times before, a week or more to the end.',
  ru: 'Только разовые вопросы: без касания уровня цены, без серий от десяти похожих вопросов, до конца неделя и больше.',
};

const STRATEGIES: readonly [Strategy, ...Strategy[]] = [
  {
    id: 'h02-d30',
    label: { en: 'H02 Jump 30¢', ru: 'H02 Скачок 30¢' },
    rule: {
      en: 'YES jumped by 30¢ or more within 6 hours: buy NO, sell in 7 days. Lab: +13.3% per dollar after the fee.',
      ru: 'YES подскочил на 30¢ и больше за 6 часов: купить NO, продать через 7 дней. Лаборатория: +13.3 % на доллар после комиссии.',
    },
  },
  {
    id: 'h02-d40',
    label: { en: 'H02 Jump 40¢', ru: 'H02 Скачок 40¢' },
    rule: {
      en: 'YES jumped by 40¢ or more within 6 hours: buy NO, sell in 7 days. Lab: +20.5% per dollar after the fee.',
      ru: 'YES подскочил на 40¢ и больше за 6 часов: купить NO, продать через 7 дней. Лаборатория: +20.5 % на доллар после комиссии.',
    },
  },
  {
    id: 'h02f-d30',
    label: { en: 'H02f Burst 30¢', ru: 'H02f Рывок 30¢' },
    rule: {
      en: 'YES jumped by 30¢ or more within an hour and held it for 10 minutes: buy NO, sell in 7 days. Lab: +25.1% per dollar after the fee.',
      ru: 'YES подскочил на 30¢ и больше за час и продержался 10 минут: купить NO, продать через 7 дней. Лаборатория: +25.1 % на доллар после комиссии.',
    },
  },
  {
    id: 'h10-d20',
    label: { en: 'H10 Crash 20¢', ru: 'H10 Обвал 20¢' },
    rule: {
      en: 'YES fell by 20¢ or more within an hour on a calm market: buy YES, sell in 7 days. Lab: +10.5% per dollar after the fee.',
      ru: 'YES рухнул на 20¢ и больше за час на спокойном рынке: купить YES, продать через 7 дней. Лаборатория: +10.5 % на доллар после комиссии.',
    },
  },
  {
    id: 'h10-d30',
    label: { en: 'H10 Crash 30¢', ru: 'H10 Обвал 30¢' },
    rule: {
      en: 'YES fell by 30¢ or more within an hour on a calm market: buy YES, sell in 7 days. Lab: +18.8% per dollar after the fee.',
      ru: 'YES рухнул на 30¢ и больше за час на спокойном рынке: купить YES, продать через 7 дней. Лаборатория: +18.8 % на доллар после комиссии.',
    },
  },
  {
    id: 'h02-d30-one',
    label: { en: 'H02 30¢ one-off', ru: 'H02 30¢ разовые' },
    rule: {
      en: `H02 Jump 30¢ on a narrower set. ${ONE_OFF.en} Lab: +31.1% per dollar after the fee, on training data only.`,
      ru: `H02 Скачок 30¢ на узком наборе. ${ONE_OFF.ru} Лаборатория: +31.1 % на доллар после комиссии, только на обучении.`,
    },
  },
  {
    id: 'h02-d30-one-half',
    label: { en: 'H02 30¢ half way', ru: 'H02 30¢ полпути' },
    rule: {
      en: `H02 Jump 30¢ on a narrower set, sold as soon as NO gains 15¢, in 7 days at the latest. ${ONE_OFF.en} Lab: +24.3% per dollar after the fee, on training data only, in 1.9 days on average.`,
      ru: `H02 Скачок 30¢ на узком наборе, продажа, как только NO подорожал на 15¢, самое позднее через 7 дней. ${ONE_OFF.ru} Лаборатория: +24.3 % на доллар после комиссии, только на обучении, в среднем за 1.9 дня.`,
    },
  },
  {
    id: 'h02f-d30-one',
    label: { en: 'H02f 30¢ one-off', ru: 'H02f 30¢ разовые' },
    rule: {
      en: `H02f Burst 30¢ on a narrower set. ${ONE_OFF.en} Lab: +34.4% per dollar after the fee, on training data only.`,
      ru: `H02f Рывок 30¢ на узком наборе. ${ONE_OFF.ru} Лаборатория: +34.4 % на доллар после комиссии, только на обучении.`,
    },
  },
  {
    id: 'h10-d20-one',
    label: { en: 'H10 20¢ one-off', ru: 'H10 20¢ разовые' },
    rule: {
      en: `H10 Crash 20¢ on a narrower set. ${ONE_OFF.en} Lab: +23.7% per dollar after the fee, on training data only.`,
      ru: `H10 Обвал 20¢ на узком наборе. ${ONE_OFF.ru} Лаборатория: +23.7 % на доллар после комиссии, только на обучении.`,
    },
  },
  {
    id: 'h26-dates',
    label: { en: 'H26 Deadlines', ru: 'H26 Сроки' },
    rule: {
      en: '"By June" costs more than "by July" for the same event: buy NO on the earlier date, hold to the outcome. Lab: +14.0% per dollar after the fee. Under observation: few trades.',
      ru: '«До июня» дороже, чем «до июля», про одно событие: купить NO на раннюю дату, держать до исхода. Лаборатория: +14.0 % на доллар после комиссии. Наблюдение: сделок мало.',
    },
  },
  {
    id: 'h80-p20',
    label: { en: 'H80 Valley 20¢', ru: 'H80 Провал 20¢' },
    rule: {
      en: 'A numeric range costs at least 3 times less than both neighbours, which are 20¢ or more: buy YES, sell in 7 days. Lab: +29.5% per dollar after the fee. Under observation: few trades.',
      ru: 'Числовой диапазон минимум втрое дешевле обоих соседей, а соседи от 20¢: купить YES, продать через 7 дней. Лаборатория: +29.5 % на доллар после комиссии. Наблюдение: сделок мало.',
    },
  },
  {
    id: 'h80-p15',
    label: { en: 'H80 Valley 15¢', ru: 'H80 Провал 15¢' },
    rule: {
      en: 'A numeric range costs at least 2 times less than both neighbours, which are 15¢ or more: buy YES, sell in 7 days. Lab: +8.2% per dollar after the fee. Under observation.',
      ru: 'Числовой диапазон минимум вдвое дешевле обоих соседей, а соседи от 15¢: купить YES, продать через 7 дней. Лаборатория: +8.2 % на доллар после комиссии. Наблюдение.',
    },
  },
];

function strategyMetricName(id: string, what: string): string {
  return `paper_${id.replaceAll('-', '_')}_${what}`;
}

function strategyMetrics({ id, rule }: Strategy): MetricConfig[] {
  const m = (
    what: string,
    en: string,
    ru: string,
    descEn: string,
    descRu: string,
    options: { color: MetricColor; unit: MetricConfig['unit'] },
  ): MetricConfig =>
    metric(strategyMetricName(id, what), {
      label: { en, ru },
      description: { en: `${descEn}\n\n${rule.en}`, ru: `${descRu}\n\n${rule.ru}` },
      aggregation: 'last',
      ...options,
    });

  return [
    m(
      'equity_usd',
      'Account Value',
      'Стоимость счёта',
      'Free cash plus what the open positions would sell for right now, after the fee. Started at $10,000.',
      'Свободные деньги плюс то, за сколько прямо сейчас продались бы открытые позиции, после комиссии. Начало — $10 000.',
      { color: MetricColor.Green600, unit: 'money' },
    ),
    m(
      'cash_usd',
      'Free Cash',
      'Свободные деньги',
      'Money not tied up in positions. Each trade takes up to $50 plus the fee.',
      'Деньги, не занятые в позициях. Одна сделка берёт до $50 и комиссию.',
      { color: MetricColor.Blue600, unit: 'money' },
    ),
    m(
      'realized_pnl_usd',
      'Closed Result',
      'Результат закрытых',
      'Profit or loss of all closed trades since the start, after the fee.',
      'Прибыль или убыток всех закрытых сделок с начала, после комиссии.',
      { color: MetricColor.Teal700, unit: 'money' },
    ),
    m(
      'unrealized_pnl_usd',
      'Open Result',
      'Результат открытых',
      'Profit or loss of the open positions if sold right now, after the fee.',
      'Прибыль или убыток открытых позиций, если продать их прямо сейчас, после комиссии.',
      { color: MetricColor.Amber600, unit: 'money' },
    ),
    m(
      'roi_ratio',
      'Return per Dollar',
      'Доход на доллар',
      'Result of all trades, closed and open, divided by the money put into them. Close to the lab number, but the lab gives every trade the same weight, whatever its size.',
      'Результат всех сделок, закрытых и открытых, делённый на вложенные в них деньги. Близко к числу лаборатории, но там все сделки весят одинаково, независимо от размера.',
      { color: MetricColor.Violet600, unit: 'ratio' },
    ),
  ];
}

const SERVICE = 'polyprices-paper-bot-v2';

export const POLYPRICES_PAPER_BOT_V2_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: SERVICE,
  groups: STRATEGIES.map((strategy): MetricsGroupDefinition => ({
    id: strategy.id,
    label: strategy.label,
    metrics: strategyMetrics(strategy),
  })),
};

const [FIRST_STRATEGY, ...OTHER_STRATEGIES] = STRATEGIES;

// One metric summed over every strategy. The bot sends all accounts in one snapshot, so a minute
// has either every source or none.
function strategySum(what: string, label: LocalizedText, description: LocalizedText): CompositeMetricDefinition {
  const source = ({ id }: Strategy): CompositeMetricSource => ({
    service: SERVICE,
    metricName: strategyMetricName(id, what),
  });
  return {
    id: `paper_${what}`,
    sources: [source(FIRST_STRATEGY), ...OTHER_STRATEGIES.map(source)],
    label,
    description,
  };
}

export const PAPER_SUM_DEFINITIONS: readonly CompositeMetricDefinition[] = [
  strategySum(
    'equity_usd',
    { en: 'PaperBot Account Value', ru: 'Стоимость счетов PaperBot' },
    {
      en: `Account value of all ${STRATEGIES.length} paper bot strategies together: free cash plus what the open positions would sell for right now, after the fee. Each strategy started at $10,000, so above $${STRATEGIES.length * 10},000 the bot as a whole is in profit.`,
      ru: `Стоимость счетов всех стратегий бумажного бота вместе (${STRATEGIES.length}): свободные деньги плюс то, за сколько прямо сейчас продались бы открытые позиции, после комиссии. Каждая начала с $10 000, поэтому выше $${STRATEGIES.length * 10} 000 бот в целом в плюсе.`,
    },
  ),
  strategySum(
    'cash_usd',
    { en: 'PaperBot Free Cash', ru: 'Свободные деньги PaperBot' },
    {
      en: `Money not tied up in positions, all ${STRATEGIES.length} paper bot strategies together. They started with $${STRATEGIES.length * 10},000.`,
      ru: `Деньги, не занятые в позициях, у всех стратегий бумажного бота вместе (${STRATEGIES.length}). Начало — $${STRATEGIES.length * 10} 000.`,
    },
  ),
  strategySum(
    'realized_pnl_usd',
    { en: 'PaperBot Closed Result', ru: 'Результат закрытых PaperBot' },
    {
      en: `Profit or loss of all closed trades since the start, after the fee, all ${STRATEGIES.length} paper bot strategies together.`,
      ru: `Прибыль или убыток всех закрытых сделок с начала, после комиссии, у всех стратегий бумажного бота вместе (${STRATEGIES.length}).`,
    },
  ),
  strategySum(
    'unrealized_pnl_usd',
    { en: 'PaperBot Open Result', ru: 'Результат открытых PaperBot' },
    {
      en: `Profit or loss of the open positions if sold right now, after the fee, all ${STRATEGIES.length} paper bot strategies together.`,
      ru: `Прибыль или убыток открытых позиций, если продать их прямо сейчас, после комиссии, у всех стратегий бумажного бота вместе (${STRATEGIES.length}).`,
    },
  ),
  strategySum(
    'roi_ratio',
    { en: 'PaperBot Return per Dollar', ru: 'Доход на доллар PaperBot' },
    {
      en: `The returns per dollar of all ${STRATEGIES.length} paper bot strategies added up. This is not the return of the bot as a whole: divide by ${STRATEGIES.length} for the average strategy. Every strategy weighs the same, however much money it put into trades.`,
      ru: `Сложенные доходы на доллар всех стратегий бумажного бота (${STRATEGIES.length}). Это не доход бота в целом: среднее по стратегиям — разделить на ${STRATEGIES.length}. Все стратегии весят одинаково, сколько бы денег они ни вложили в сделки.`,
    },
  ),
];
