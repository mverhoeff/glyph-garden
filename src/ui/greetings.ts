// [from hour, lines]; {n} becomes ", Name" when a name is set.
export const GREETINGS: readonly (readonly [from: number, lines: readonly string[]])[] = [
  [
    5,
    ['Morning{n}.', 'Up early{n}?', 'First tab of the day.', 'Easing into it{n}?', 'The day is still quiet.'],
  ],
  [
    9,
    [
      'Good morning{n}.',
      'Back at it{n}?',
      'Where were we{n}?',
      'The morning is getting on.',
      'Plenty of day left{n}.',
    ],
  ],
  [
    12,
    ['Good afternoon{n}.', 'Still going{n}?', 'Afternoon{n}.', 'Halfway there{n}.', 'One more tab, then.'],
  ],
  [17, ['Good evening{n}.', 'Winding down{n}?', 'Evening{n}.', 'Long day{n}?', 'Nearly done{n}?']],
  [
    22,
    ['Still up{n}?', 'Up late again{n}?', 'The night is young{n}.', "Can't sleep{n}?", 'Just one more tab?'],
  ],
];

// The greeting for an hour (0-23). `variant` picks one of the lines (one per tab, so it stays put all day);
// `name` is trimmed, and an empty one leaves the name out.
export function greetingFor(hour: number, variant: number, name: string): string {
  let lines = GREETINGS[GREETINGS.length - 1]?.[1] ?? []; // before 5 it is still night
  for (const [from, l] of GREETINGS) if (hour >= from) lines = l;
  const n = name.trim();
  const line = lines[variant % lines.length] ?? '';
  return line.replace('{n}', n ? ', ' + n : '');
}
