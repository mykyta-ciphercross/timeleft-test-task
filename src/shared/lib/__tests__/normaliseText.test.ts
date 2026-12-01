import { normaliseText } from '../normaliseText';

describe('normaliseText', () => {
  it.each([
    ['Zürich', 'zurich'],
    ['São Paulo', 'sao paulo'],
    ['Kraków', 'krakow'],
    ['Malasaña', 'malasana'],
    ['Málaga', 'malaga'],
    ['Lavapiés', 'lavapies'],
    ['Chamberí', 'chamberi'],
    ['Príncipe Real', 'principe real'],
    ["Presqu'île", 'presquile'],
    ['Łódź', 'lodz'], // ł does not decompose with NFD
    ['Straße', 'strasse'],
    ['  DRINK ', 'drink'],
    [' drink ', 'drink'],
    ['Lower   East\tSide', 'lower east side'],
    ['Kreis 4', 'kreis 4'],
  ])('%p → %p', (input, expected) => {
    expect(normaliseText(input)).toBe(expected);
  });

  it.each([null, undefined, ''])('returns an empty string for %p', (input) => {
    expect(normaliseText(input)).toBe('');
  });
});
