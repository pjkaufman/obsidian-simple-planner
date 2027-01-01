import {generateMarkStyles, isValidSpecialEventIdentifier} from '../src/mark-styles';

describe('Generated mark styles', () => {
  it('generates calendar colors and one shared border-radius rule', () => {
    expect(generateMarkStyles(
        [{name: 'personal', color: '#800080'}],
        [],
    )).toBe([
      'mark[class~="personal"] { background-color: #800080; }',
      'mark[class] { border-radius: 5px; }',
    ].join('\n'));
  });

  it('applies the most-specific matching combination last and preserves settings order for ties', () => {
    const css = generateMarkStyles(
        [
          {name: 'personal', color: '#800080'},
          {name: 'work', color: '#36454f'},
        ],
        [
          {calendars: ['personal'], identifiers: ['important'], color: '#bb088b'},
          {calendars: ['personal', 'work'], identifiers: [], color: '#000036'},
          {calendars: ['personal'], identifiers: ['important', 'leading'], color: '#ff5733'},
          {calendars: ['personal'], identifiers: ['important'], color: '#53370d'},
        ],
    );

    expect(css.indexOf('background-color: #800080')).toBeLessThan(
        css.indexOf('background-color: #bb088b'),
    );
    expect(css.indexOf('background-color: #bb088b')).toBeLessThan(
        css.indexOf('background-color: #53370d'),
    );
    expect(css.indexOf('background-color: #53370d')).toBeLessThan(
        css.indexOf('background-color: #ff5733'),
    );
    expect(css).toContain(
        'mark[class~="personal"][class~="important"][class~="leading"] { background-color: #ff5733; }',
    );
    expect(css.indexOf('background-color: #000036')).toBeLessThan(
        css.indexOf('background-color: #ff5733'),
    );
    expect(css.match(/border-radius: 5px;/g)).toHaveLength(1);
  });

  it('ignores invalid identifiers and invalid color values', () => {
    expect(isValidSpecialEventIdentifier('faith-leading')).toBe(true);
    expect(isValidSpecialEventIdentifier('two words')).toBe(false);
    expect(isValidSpecialEventIdentifier('leading.dot')).toBe(false);
    expect(generateMarkStyles(
        [{name: 'personal', color: 'red; } body { color: red'}],
        [{calendars: ['personal'], identifiers: ['leading.dot'], color: 'blue'}],
    )).toBe('mark[class] { border-radius: 5px; }');
  });
});
