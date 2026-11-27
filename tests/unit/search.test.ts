import { describe, expect, it } from 'vitest';
import { ENGINES, resolveQuery } from '../../src/ui/search';

const ENGINE = 'https://duckduckgo.com/?q=';

describe('resolveQuery', () => {
  it('opens a bare domain over https', () => {
    expect(resolveQuery('example.com', ENGINE)).toBe('https://example.com');
  });

  it('opens a full URL as it is', () => {
    expect(resolveQuery('https://example.com/a?b=1', ENGINE)).toBe('https://example.com/a?b=1');
    expect(resolveQuery('HTTP://Example.com', ENGINE)).toBe('HTTP://Example.com');
  });

  it('keeps a port and a path on a domain', () => {
    expect(resolveQuery('example.com:8080/x', ENGINE)).toBe('https://example.com:8080/x');
  });

  it('searches for a host without a dot, such as localhost:3000', () => {
    expect(resolveQuery('localhost:3000', ENGINE)).toBe(ENGINE + 'localhost%3A3000');
  });

  it('searches for anything with a space, URL-encoded', () => {
    expect(resolveQuery('two words', ENGINE)).toBe(ENGINE + 'two%20words');
    expect(resolveQuery('example.com is down', ENGINE)).toBe(ENGINE + 'example.com%20is%20down');
    expect(resolveQuery('a&b=c?', ENGINE)).toBe(ENGINE + 'a%26b%3Dc%3F');
  });

  it('collapses line breaks and runs of whitespace in multi-line input', () => {
    expect(resolveQuery('  first line\n\nsecond\t line  ', ENGINE)).toBe(
      ENGINE + 'first%20line%20second%20line',
    );
    expect(resolveQuery('\n example.com \n', ENGINE)).toBe('https://example.com');
  });

  it('returns null when there is nothing to search for', () => {
    expect(resolveQuery('', ENGINE)).toBeNull();
    expect(resolveQuery(' \n\t ', ENGINE)).toBeNull();
  });

  it('lists the engines in the prototype order', () => {
    expect(ENGINES.map(([name]) => name)).toStrictEqual(['Google', 'DuckDuckGo', 'Kagi', 'Startpage']);
  });
});
