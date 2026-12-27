import {
  App,
  PluginSettingTab,
  SettingDefinitionItem,
  SettingDefinitionPage,
} from 'obsidian';

import SimplePlanner from './main';
import { Calendar, CalendarEvent } from './types';
import { AddEditEventModal } from './ui/modals/add-edit-event-modal';
import { AddEditCalendarModal } from './ui/modals/add-edit-calendar-modal';
import {
  daysOfWeekLetters,
  monthAbbreviations,
  weekOfMonth,
} from './event';

// -----------------------------------------------------------------------------
// Settings tab
// -----------------------------------------------------------------------------

export class SimplePlannerSettingTab extends PluginSettingTab {
  plugin: SimplePlanner;

  eventSearchTerm = '';

  constructor(app: App, plugin: SimplePlanner) {
    super(app, plugin);
    this.plugin = plugin;
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: 'Planner base folder',
        desc: 'The folder where planner files are stored.',
        control: {
          type: 'folder',
          key: 'plannerBaseFolderPath',
          includeRoot: true,
        },
      },
      createCalendarSettingsPage(this.plugin, this),
      createEventSettingsPage(this.plugin, this),
    ];
  }
}

// -----------------------------------------------------------------------------
// Calendar settings
// -----------------------------------------------------------------------------

function createCalendarSettingsPage(
  plugin: SimplePlanner,
  settingsTab: SimplePlannerSettingTab,
): SettingDefinitionPage {
  const calendars = plugin.settings.calendars;

  return {
    type: 'page',
    name: 'Calendars',
    desc: 'Manage the calendars available to your events.',
    items: [
      {
        type: 'list',
        emptyState: 'No calendars have been created yet.',

        addItem: {
          name: 'Add calendar',
          action: () => {
            const calendar: Calendar = {
              name: '',
              color: '#000000',
            };

            new AddEditCalendarModal(
              plugin.app,
              'Add calendar',
              calendar,
              async (result) => {
                calendars.push(result);
                await plugin.saveSettings();
                settingsTab.update();
              },
            ).open();
          },
        },

        onDelete: async (index: number) => {
          calendars.splice(index, 1);
          await plugin.saveSettings();
          settingsTab.update();
        },

        items: calendars.map((calendar) => ({
          name: calendar.name || 'Unnamed calendar',
          searchable: false,

          render: (setting) => {
            setting.setName(calendar.name || 'Unnamed calendar');

            // Display the calendar name in its assigned color.
            setting.nameEl.style.color = calendar.color;

            setting.addExtraButton((button) =>
              button
                .setIcon('lucide-pencil')
                .setTooltip('Edit calendar')
                .onClick(() => {
                  const index = calendars.indexOf(calendar);
                  if (index === -1) return;

                  new AddEditCalendarModal(
                    plugin.app,
                    'Edit calendar',
                    calendar,
                    async (result) => {
                      calendars[index] = result;
                      await plugin.saveSettings();
                      settingsTab.update();
                    },
                  ).open();
                }),
            );
          },
        })),
      },
    ],
  };
}

// -----------------------------------------------------------------------------
// Event settings
// -----------------------------------------------------------------------------

function createEventSettingsPage(
  plugin: SimplePlanner,
  settingsTab: SimplePlannerSettingTab,
): SettingDefinitionPage {
  const events = plugin.settings.events;

  return {
    type: 'page',
    name: 'Events',
    desc: 'Manage recurring events used by Simple Planner.',
    items: [
      {
        type: 'list',
        emptyState: 'No events have been created yet.',
        addItem: {
          name: 'Add event',
          action: () => openEventModal(plugin, settingsTab),
        },
        onDelete: async (index: number) => {
          events.splice(index, 1);
          await plugin.saveSettings();
          settingsTab.update();
        },
        items: events.map((event) => ({
          name: event.name || 'Unnamed event',
          searchable: false,
          render: (setting) => {
            const calendarName = event.calendar?.trim() ?
              ` (${event.calendar.replaceAll('|', ' ')})` :
              '';

            setting.setName(
              `${event.name || 'Unnamed event'}${calendarName}`,
            );

            setting.setDesc(getEventDescription(event));

            setting.addExtraButton((button) =>
              button
                .setIcon('lucide-pencil')
                .setTooltip('Edit event')
                .onClick(() => openEventModal(
                  plugin,
                  settingsTab,
                  event,
                )),
            );
          },
        })),
      },
    ],
  };
}

// -----------------------------------------------------------------------------
// Event modal
// -----------------------------------------------------------------------------

function openEventModal(
  plugin: SimplePlanner,
  settingsTab: SimplePlannerSettingTab,
  event?: CalendarEvent,
): void {
  const isEditing = event !== undefined;

  const newEvent: CalendarEvent = event ?? {
    name: '',
    description: undefined,
    calendar: '',
    isTask: false,
    occurrenceInfo: {
      time: undefined,
      months: null,
      day: 0,
      daysOfWeek: [],
      weeks: [],
      isEaster: false,
      isElectionDay: false,
      isGoodFriday: false,
      isPalmSunday: false,
    },
  };

  new AddEditEventModal(
    plugin.app,
    isEditing ? 'Edit event' : 'Add event',
    newEvent,
    plugin.settings.calendars,
    async (updatedEvent) => {
      if (isEditing) {
        const index = plugin.settings.events.indexOf(event!);
        if (index === -1) return;

        plugin.settings.events[index] = updatedEvent;
      } else {
        plugin.settings.events.push(updatedEvent);
      }

      await plugin.saveSettings();
      settingsTab.update();
    },
  ).open();
}

// -----------------------------------------------------------------------------
// Event description
// -----------------------------------------------------------------------------

function getEventDescription(event: CalendarEvent): string {
  const occurrence = event.occurrenceInfo;

  const recurrence: string[] = [];

  if (occurrence) {
    if (occurrence.months?.length) {
      recurrence.push(
        `Months: ${occurrence.months.map(
          (month) => monthAbbreviations[month],
        ).join(', ')}`,
      );
    }

    if (occurrence.weeks?.length) {
      recurrence.push(
        `Weeks: ${occurrence.weeks.map(
          (week) => weekOfMonth[week - 1],
        ).join(', ')}`,
      );
    }

    if (occurrence.daysOfWeek?.length) {
      recurrence.push(
        `Days: ${occurrence.daysOfWeek.map(
          (day) => daysOfWeekLetters[day],
        ).join(', ')}`,
      );
    }

    if (occurrence.day > 0) {
      recurrence.push(`Day ${occurrence.day}`);
    }

    if (occurrence.time) {
      recurrence.push(`Time: ${occurrence.time}`);
    }

    if (occurrence.isEaster) recurrence.push('Easter');
    if (occurrence.isElectionDay) recurrence.push('Election Day');
    if (occurrence.isGoodFriday) recurrence.push('Good Friday');
    if (occurrence.isPalmSunday) recurrence.push('Palm Sunday');
  }

  return [
    event.description ?? '',
    ...recurrence,
  ]
    .filter(Boolean)
    .join(' · ');
}
