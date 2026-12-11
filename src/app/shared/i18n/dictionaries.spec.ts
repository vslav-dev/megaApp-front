import { en } from './en';
import { ru } from './ru';

// The key paths of a dictionary, with a plural entry as one leaf: languages differ in its forms.
function keyPaths(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]: [string, unknown]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    const isBranch = typeof child === 'object' && child !== null && !('other' in child);
    return isBranch ? keyPaths(child, path) : [path];
  });
}

describe('dictionaries', () => {
  it('Russian has exactly the keys of the English reference', () => {
    expect(keyPaths(ru)).toEqual(keyPaths(en));
  });
});
