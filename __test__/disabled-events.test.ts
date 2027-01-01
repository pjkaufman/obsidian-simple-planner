import {
  getRecurringEventsForDay,
  getWeeklyMonthlyYearlyEventsForDateRange,
} from '../src/dates';
import {CalendarEvent} from '../src/types';

function createEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    name: 'Planner event',
    description: undefined,
    calendar: 'personal',
    isTask: false,
    occurrenceInfo: {
      time: undefined,
      months: [],
      day: 21,
      daysOfWeek: [],
      weeks: [],
      isEaster: false,
      isElectionDay: false,
      isGoodFriday: false,
      isPalmSunday: false,
    },
    ...overrides,
  };
}

describe('Disabled events', () => {
  it('omits disabled events from recurring events for a day', () => {
    const disabledEvent = createEvent({name: 'Disabled event', disabled: true});
    const enabledEvent = createEvent({name: 'Enabled event'});

    expect(getRecurringEventsForDay('20230121', [disabledEvent, enabledEvent]))
        .toBe('- <mark class="personal">Enabled event</mark>');
  });

  it('omits disabled events from weekly, monthly, and yearly date-range events', () => {
    const disabledEvent = createEvent({name: 'Disabled event', disabled: true});
    const enabledEvent = createEvent({name: 'Enabled event'});

    expect(getWeeklyMonthlyYearlyEventsForDateRange(
        '20230121',
        '20230121',
        [disabledEvent, enabledEvent],
    )).toEqual(['- <mark class="personal">Enabled event</mark>']);
  });

  it('treats a missing disabled flag as enabled for existing saved events', () => {
    expect(getRecurringEventsForDay('20230121', [createEvent()]))
        .toBe('- <mark class="personal">Planner event</mark>');
  });
});
