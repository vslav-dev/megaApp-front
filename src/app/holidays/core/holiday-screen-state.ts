import { StageFacts } from '@app/holidays/core/theme';

// What the decorated screen tells about itself.
export interface HolidayScreenState extends Pick<StageFacts, 'dayIso' | 'entryCount' | 'goalPercent'> {
  // A section is open: a tap on the background closes it and does nothing else.
  isSectionOpen: boolean;
  // A modal covers the screen: the motion stops.
  isCovered: boolean;
}
