import {Calendar, SpecialEventStyle} from './types';

export function isValidSpecialEventIdentifier(value: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_-]*$/.test(value);
}

export function generateMarkStyles(
    calendars: Calendar[],
    specialEventIdentifiers: string[],
    specialEventStyles: SpecialEventStyle[],
): string {
  const styles: string[] = [];
  const calendarTokens = new Set<string>();

  for (const calendar of calendars) {
    for (const token of getCalendarTokens(calendar.name)) {
      calendarTokens.add(token);
      if (isValidCssColor(calendar.color)) {
        styles.push(`${getMarkSelector([token])} { background-color: ${calendar.color}; }`);
      }
    }
  }

  const styleRules = specialEventStyles
      .map((style, index) => ({
        style,
        index,
        tokens: getStyleTokens(style),
      }))
      .filter(({style, tokens}) => tokens.length > 0 && isValidCssColor(style.color))
      .sort((first, second) =>
        first.tokens.length - second.tokens.length || first.index - second.index,
      );

  for (const {style, tokens} of styleRules) {
    styles.push(`${getMarkSelector(tokens)} { background-color: ${style.color}; }`);
  }

  for (const identifier of specialEventIdentifiers) {
    if (isValidSpecialEventIdentifier(identifier)) {
      calendarTokens.add(identifier);
    }
  }

  for (const token of calendarTokens) {
    styles.push(`${getMarkSelector([token])} { border-radius: 5px; }`);
  }

  return styles.join('\n');
}

export function getCalendarTokens(calendarValue: string): string[] {
  return [...new Set(calendarValue.replaceAll('|', ' ').split(/\s+/).filter(Boolean))];
}

function getStyleTokens(style: SpecialEventStyle): string[] {
  const tokens = style.calendars.flatMap(getCalendarTokens);
  const identifiers = style.identifiers.filter(isValidSpecialEventIdentifier);

  return [...new Set([...tokens, ...identifiers])];
}

function getMarkSelector(tokens: string[]): string {
  return `mark${tokens.map((token) => `[class~="${escapeCssString(token)}"]`).join('')}`;
}

function escapeCssString(value: string): string {
  return Array.from(value).map((character) => {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f || character === '"' || character === '\\') {
      return `\\${code.toString(16)} `;
    }

    return character;
  }).join('');
}

function isValidCssColor(color: string): boolean {
  return /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color);
}
