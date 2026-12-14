import { TestBed } from '@angular/core/testing';
import { TimeActivityHighlightService } from './time-activity-highlight.service';

describe('TimeActivityHighlightService', () => {
  it('mutes nothing while no activity is hovered', () => {
    const service = TestBed.inject(TimeActivityHighlightService);
    expect(service.isDimmed(1)).toBe(false);
  });

  it('mutes what has none of the hovered activity', () => {
    const service = TestBed.inject(TimeActivityHighlightService);
    service.setHovered(2);

    expect(service.isDimmed(1)).toBe(true);
    expect(service.isDimmed(2)).toBe(false);
    // A block of another activity with the hovered one running in its background stays lit.
    expect(service.isDimmed(1, 2)).toBe(false);
    expect(service.isDimmed(1, null)).toBe(true);
  });
});
