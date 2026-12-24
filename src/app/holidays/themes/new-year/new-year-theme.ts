import { HolidayAnchor, HolidayTheme } from '@app/holidays/core/theme';
import { createCardLights } from './card-lights';
import { createCat } from './cat';
import { createFireworks } from './fireworks';
import { newYearMessage } from './new-year-message';
import { NewYearStyles } from './new-year-styles';
import { createSnow } from './snow';
import { createTinsel } from './tinsel';
import { createTree } from './tree';

export const newYearTheme: HolidayTheme = {
  decorations: [
    createTree,
    createSnow,
    createTinsel,
    createCardLights(HolidayAnchor.EntryList),
    createCardLights(HolidayAnchor.DayCard),
    createCat,
    createFireworks,
  ],
  styles: NewYearStyles,
  dayCardMessage: newYearMessage,
};
