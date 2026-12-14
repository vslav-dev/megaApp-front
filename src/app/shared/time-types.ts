export const TimeScreenView = {
  Entry: 'entry',
  Stats: 'stats',
} as const;
export type TimeScreenView = (typeof TimeScreenView)[keyof typeof TimeScreenView];

export interface TimeActivity {
  id: number;
  name: string;
  color: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

// A background variant can also run alongside another entry (Youtube while gaming); it stays a
// variant of its own activity.
export interface TimeVariant {
  id: number;
  activityId: number;
  name: string;
  isBackground: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

// What the picker chooses: a variant (its activity only groups and colors it), optionally a
// background. Every activity has at least one variant, so there is always one to choose.
export interface TimeEntrySelection {
  variantId: number;
  backgroundVariantId: number | null;
}

export interface TimeEntryTime {
  startAt: string;
  endAt: string;
}

export interface TimeEntry extends TimeEntrySelection, TimeEntryTime {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export type TimeEntryCreateInput = TimeEntrySelection & TimeEntryTime;

export interface TimeCatalog {
  activities: TimeActivity[];
  variants: TimeVariant[];
}

export interface TimeActivityInput {
  name: string;
  color: string;
  isArchived: boolean;
}

export interface TimeVariantInput {
  activityId: number;
  name: string;
  isBackground: boolean;
  isArchived: boolean;
}
