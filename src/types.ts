import {TFile} from 'obsidian';

export type CalendarEvent = {
  name: string,
  description: string | undefined,
  calendar: string,
  specialEventIdentifiers?: string[],
  disabled?: boolean,
  occurrenceInfo: OccurrenceInfo,
  isTask: boolean,
};

export type OccurrenceInfo = {
  time: string | undefined,
  months: number[],
  day: number,
  daysOfWeek: number[],
  weeks: number[],
  isEaster: boolean,
  isElectionDay: boolean,
  isGoodFriday: boolean,
  isPalmSunday: boolean,
};

export type Calendar = {
  name: string,
  color: string,
};

export type SpecialEventStyle = {
  calendars: string[],
  identifiers: string[],
  color: string,
};

export interface SimplePlannerSettings {
  events: CalendarEvent[];
  calendars: Calendar[];
  specialEventIdentifiers: string[];
  specialEventStyles: SpecialEventStyle[];
  plannerBaseFolderPath: string;
}

export const DEFAULT_SETTINGS: SimplePlannerSettings = {
  events: [],
  calendars: [],
  specialEventIdentifiers: [],
  specialEventStyles: [],
  plannerBaseFolderPath: '',
};

export type TemplaterNoteCreateCallbackEntry = {
  content: string,
  file: TFile
}

export type dateFileInfo = {
  folder: string,
  path: string,
}
