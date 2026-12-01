import { makeEvents } from '@/test/fixtures/events';

import { editDistance, searchEvents, wordMatches } from '../search';

const events = makeEvents([
  {
    id: 'zrh',
    type: 'run',
    zone: {
      id: 40,
      name: 'Kreis 4',
      city: { id: 14, name: 'Zürich', country: { id: 10, name: 'Switzerland' } },
    },
  },
  {
    id: 'sp',
    type: 'drink',
    zone: {
      id: 31,
      name: 'Vila Madalena',
      city: { id: 9, name: 'São Paulo', country: { id: 6, name: 'Brazil' } },
    },
  },
  {
    id: 'mad',
    type: 'dinner',
    zone: {
      id: 10,
      name: 'Malasaña',
      city: { id: 2, name: 'Madrid', country: { id: 2, name: 'Spain' } },
    },
  },
  {
    id: 'lis',
    type: 'dinner',
    zone: {
      id: 21,
      name: 'Príncipe Real',
      city: { id: 7, name: 'Lisboa', country: { id: 5, name: 'Portugal' } },
    },
  },
  { id: 'par', type: 'run' }, // 11th, Paris
]);

const ids = (query: string) => searchEvents(events, query).map((e) => e.id);

describe('searchEvents', () => {
  it('returns everything for an empty or blank query', () => {
    expect(ids('')).toHaveLength(5);
    expect(ids('   ')).toHaveLength(5);
  });

  it.each([
    ['ZURICH', ['zrh']], // case
    ['zürich', ['zrh']], // accents typed
    ['sao paulo', ['sp']], // accents not typed
    ['malasana', ['mad']],
    ['principe', ['lis']],
    ['zurik', ['zrh']], // typo
    ['dinenr', ['mad', 'lis']], // transposition
    ['lisbon', ['lis']], // English spelling of Lisboa (1 edit)
    ['dîner', ['mad', 'lis']], // French
    ['madri', ['mad']], // prefix ("madr" would also fuzzy-match Madalena: 1 edit)
    ['mad', ['sp', 'mad']], // substring also hits Vila *Mad*alena
    ['drinks', ['sp']], // the label is "Drinks"
    ['brazil', ['sp']], // country
    ['run paris', ['par']], // AND across words
    ['run', ['zrh', 'par']],
    ['  RUN   zurich  ', ['zrh']],
  ])('%p → %p', (query, expected) => {
    expect(ids(query)).toEqual(expected);
  });

  it('does not go fuzzy on very short words (avoids noise)', () => {
    expect(ids('rux')).toEqual([]);
  });

  it('returns nothing when one of the words matches nothing', () => {
    expect(ids('run tokyo')).toEqual([]);
  });
});

describe('wordMatches / editDistance', () => {
  it('allows two edits for long words', () => {
    expect(wordMatches('switzerlnd', 'switzerland')).toBe(true);
    expect(wordMatches('swizterlnd', 'switzerland')).toBe(true);
  });

  it('computes optimal string alignment distance', () => {
    expect(editDistance('dinner', 'dinner')).toBe(0);
    expect(editDistance('dinenr', 'dinner')).toBe(1);
    expect(editDistance('kitten', 'sitting')).toBe(3);
    expect(editDistance('abc', 'abcdefgh', 1)).toBe(2); // early exit: max + 1
  });
});
