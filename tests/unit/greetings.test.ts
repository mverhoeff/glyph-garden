import { describe, expect, it } from 'vitest';
import { GREETINGS, greetingFor } from '../../src/ui/greetings';

describe('greetingFor', () => {
  it('has five lines for each of the five times of day', () => {
    expect(GREETINGS.map(([from]) => from)).toStrictEqual([5, 9, 12, 17, 22]);
    for (const [, lines] of GREETINGS) expect(lines).toHaveLength(5);
  });

  it.each([
    [4, 'Still up?'],
    [5, 'Morning.'],
    [8, 'Morning.'],
    [9, 'Good morning.'],
    [21, 'Good evening.'],
    [22, 'Still up?'],
  ])('picks the right lines at %i o’clock', (hour, want) => {
    expect(greetingFor(hour, 0, '')).toBe(want);
  });

  it('inserts the name after a comma', () => {
    expect(greetingFor(4, 0, 'Sam')).toBe('Still up, Sam?');
    expect(greetingFor(9, 2, 'Sam')).toBe('Where were we, Sam?');
    expect(greetingFor(21, 3, '  Sam ')).toBe('Long day, Sam?');
  });

  it('leaves the name out when it is empty or blank', () => {
    expect(greetingFor(17, 0, '   ')).toBe('Good evening.');
    expect(greetingFor(5, 1, '')).toBe('Up early?');
  });

  it('keeps lines without a name slot unchanged', () => {
    expect(greetingFor(5, 4, 'Sam')).toBe('The day is still quiet.');
    expect(greetingFor(12, 4, 'Sam')).toBe('One more tab, then.');
  });

  it('wraps the variant around the lines', () => {
    expect(greetingFor(9, 5, '')).toBe(greetingFor(9, 0, ''));
  });
});
