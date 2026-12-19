import { allowChunkReload, isChunkLoadError } from '@app/shared/chunk-load-error';

describe('isChunkLoadError', () => {
  it('recognizes the chunk import failures of each browser', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /chunk-A.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module: /chunk-A.js'))).toBe(true);
    expect(isChunkLoadError('Importing a module script failed.')).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isChunkLoadError(new Error('Http failure response'))).toBe(false);
    expect(isChunkLoadError(undefined)).toBe(false);
  });
});

describe('allowChunkReload', () => {
  beforeEach(() => sessionStorage.clear());

  it('allows the first reload', () => {
    expect(allowChunkReload(1_000_000)).toBe(true);
  });

  it('blocks a repeated reload within the loop window', () => {
    allowChunkReload(1_000_000);
    expect(allowChunkReload(1_029_999)).toBe(false);
  });

  it('allows a reload again once the window has passed', () => {
    allowChunkReload(1_000_000);
    expect(allowChunkReload(1_030_000)).toBe(true);
  });
});
