import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChartThemeService } from '@app/services/chart-theme.service';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyComputeService } from '@app/services/money-compute.service';
import { MoneyLayoutPrefsService } from '@app/services/money-layout-prefs.service';
import { MoneyService } from '@app/services/money.service';
import { CHART_COLORS_LIGHT } from '@app/shared/chart-colors';
import { BalanceChartData, ExpenseChartData, IncomeChartData } from '@app/shared/types';
import { createI18nFake } from '@app/testing/i18n.fake';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { BalancesChart } from './balances-chart/balances-chart';
import { ExpenseChart } from './expense-chart/expense-chart';
import { IncomeChart } from './income-chart/income-chart';

// As on the money screen: a chart sits in a nested block of a padded card and is there from the first render.
@Component({
  selector: 'charts-host',
  template: `
    <v-card [padding]="3">
      @if (isReady$$()) {
        <expense-chart [dataInput]="expenses" />
      }
    </v-card>
    <v-card [padding]="3">
      @if (isReady$$()) {
        <income-chart [dataInput]="incomes" />
      }
    </v-card>
    <v-card [padding]="3">
      @if (isReady$$()) {
        <balances-chart [dataInput]="balances" />
      }
    </v-card>
  `,
  imports: [BalancesChart, ExpenseChart, IncomeChart, VCard],
})
class ChartsHost {
  protected readonly isReady$$ = signal(true);
  protected readonly expenses: ExpenseChartData = { categories: [], monthRows: [] };
  protected readonly incomes: IncomeChartData = { months: [], categorySeries: [] };
  protected readonly balances: BalanceChartData = { dates: [], totals: [], accountSeries: [] };
}

describe('Money charts', () => {
  it('are created once their card has its padding, so the first frame has the final width', async () => {
    // Chart.js measures the card's content right after it takes the canvas context.
    const paddings: string[] = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      paddings.push(this.closest<HTMLElement>('v-card')!.style.getPropertyValue('--v-card-padding-x'));
      return null;
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: I18nService, useValue: createI18nFake() },
        { provide: DeviceInfoService, useValue: { isCompact$$: signal(false) } },
        { provide: ChartThemeService, useValue: { colors$$: signal(CHART_COLORS_LIGHT) } },
        {
          provide: MoneyComputeService,
          useValue: { expenseSeriesColors$$: signal(new Map()), incomeSeriesColors$$: signal(new Map()) },
        },
        {
          provide: MoneyLayoutPrefsService,
          useValue: {
            expenseChartHeightPx$$: signal(300),
            incomeChartHeightPx$$: signal(300),
            balancesChartHeightPx$$: signal(300),
          },
        },
        {
          provide: MoneyService,
          useValue: {
            enabledExpenseSeriesIds$$: signal(new Set()),
            enabledIncomeSeriesIds$$: signal(new Set()),
            disabledAccountIds$$: signal(new Set()),
            yearlyMode$$: signal(false),
            expenseChartYMax$$: signal(null),
            showByAccount$$: signal(false),
            suspensionFilter$$: signal('all'),
            getRatesForDate: () => ({}),
          },
        },
      ],
    });

    await TestBed.createComponent(ChartsHost).whenStable();

    expect(paddings).toEqual(['var(--unit-3)', 'var(--unit-3)', 'var(--unit-3)']);
  });
});
