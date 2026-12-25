// The contract between the holiday core and a theme. A theme imports from the core only: it knows
// nothing about the screen it decorates.
import { Type } from '@angular/core';
import { Season } from '@app/holidays/core/season';
import { Language } from '@app/shared/i18n/language';

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type Rect = Point & Size;

// The places of a screen that a theme can decorate. The screen marks them with [holidayAnchor].
export const HolidayAnchor = {
  // The two texts of the date row; the room between them is free.
  DateRowStart: 'date-row-start',
  DateRowEnd: 'date-row-end',
  DayCard: 'day-card',
  EntryList: 'entry-list',
  ButtonAdd: 'button-add',
  ButtonStats: 'button-stats',
  ButtonMenu: 'button-menu',
  ButtonCalendar: 'button-calendar',
  ButtonPreviousDay: 'button-previous-day',
  ButtonNextDay: 'button-next-day',
} as const;

export type HolidayAnchor = (typeof HolidayAnchor)[keyof typeof HolidayAnchor];

// The anchors a decoration can be drawn around. The buttons are restyled with CSS instead.
export const MEASURED_ANCHORS = [
  HolidayAnchor.DateRowStart,
  HolidayAnchor.DateRowEnd,
  HolidayAnchor.DayCard,
  HolidayAnchor.EntryList,
] as const;

export type MeasuredAnchor = (typeof MEASURED_ANCHORS)[number];

export const StageLayer = {
  // Behind the cards, fixed to the screen.
  Back: 'back',
  // Over the cards, scrolls with them.
  Middle: 'middle',
  // Over the content and under the round buttons, fixed to the screen.
  Front: 'front',
} as const;

export type StageLayer = (typeof StageLayer)[keyof typeof StageLayer];

export interface StageFacts {
  dayIso: string;
  // Null while the day is not loaded yet.
  entryCount: number | null;
  // The saved share of the daily norm, 100 = the norm is reached.
  goalPercent: number;
  isDark: boolean;
  // The calendar day of the device, not the day selected on the screen.
  today: Date;
}

export const StageEventType = {
  // Another day is shown, or its entries have just been loaded.
  EntriesReplaced: 'entries-replaced',
  EntriesAdded: 'entries-added',
  EntriesRemoved: 'entries-removed',
  GoalReached: 'goal-reached',
  // A tap that hit neither a working element of the screen nor a decoration.
  BackgroundTapped: 'background-tapped',
} as const;

export type StageEventType = (typeof StageEventType)[keyof typeof StageEventType];

export type StageEvent =
  | { type: Exclude<StageEventType, typeof StageEventType.BackgroundTapped> }
  | { type: typeof StageEventType.BackgroundTapped; point: Point };

// What a decoration can see. Always read it at the time of use: every value changes on the go.
export interface Stage {
  // The size of a fixed layer.
  readonly size: Size;
  // In the coordinates of the middle layer.
  readonly anchors: Readonly<Record<MeasuredAnchor, Rect>>;
  readonly facts: StageFacts;
  // The finger or the cursor, in the coordinates of the middle layer.
  readonly pointer: Point | null;
  // The areas taken by the decorations, in the coordinates of the middle layer.
  readonly takenAreas: readonly Rect[];
}

// One self-contained decoration. Points and areas are in the coordinates of its own layer.
export interface Decoration {
  readonly layer: StageLayer;
  // Has no still picture, so it is left out when the system asks to reduce motion.
  readonly isMotionOnly?: boolean;
  step?: (seconds: number) => void;
  draw: (brush: CanvasRenderingContext2D) => void;
  onEvent?: (event: StageEvent) => void;
  // True = the tap is handled here and goes no further.
  onTap?: (point: Point) => boolean;
  // The room other decorations should keep clear.
  takenArea?: () => Rect | null;
}

export type DecorationFactory = (stage: Stage) => Decoration;

// The part that is downloaded only while the theme is on. Every field is optional.
export interface HolidayTheme {
  // In the drawing order: a later one lies above an earlier one of the same layer.
  readonly decorations?: readonly DecorationFactory[];
  // A component with global styles and no content: Angular adds its styles with it and removes them with it.
  readonly styles?: Type<unknown>;
  // The text that takes turns with the day card's own one; null = nothing to say now. Asked again every minute.
  readonly dayCardMessage?: (now: Date, language: Language) => string | null;
}

// The part that is always in the app.
export interface HolidayPassport {
  readonly id: string;
  readonly season: Season;
  readonly isDisabled?: boolean;
  readonly load: () => Promise<HolidayTheme>;
}
