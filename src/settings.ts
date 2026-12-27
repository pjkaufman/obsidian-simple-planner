
import {
  App,
  PluginSettingTab,
  Setting,
  SettingDefinitionItem,
  SettingDefinitionPage,
  SettingPage,
} from 'obsidian';

import SimplePlanner from './main';
import {Calendar, CalendarEvent} from './types';
import {AddEditEventModal} from './ui/modals/add-edit-event-modal';
import {AddEditCalendarModal} from './ui/modals/add-edit-calendar-modal';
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

  // null means all calendars.
  // Otherwise, this contains the selected calendar's array index.
  selectedCalendar: number | null = null;

  eventPage?: EventSettingsPage;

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

          // Keep the selected calendar index valid.
          if (settingsTab.selectedCalendar === index) {
            settingsTab.selectedCalendar = null;
          } else if (
            settingsTab.selectedCalendar !== null &&
            settingsTab.selectedCalendar > index
          ) {
            settingsTab.selectedCalendar--;
          }

          await plugin.saveSettings();
          settingsTab.update();
        },

        items: calendars.map((calendar, index) => ({
          name: `calendar-${index}`,
          searchable: false,

          render: (setting) => {
            setting.setName(calendar.name || 'Unnamed calendar');

            setting.nameEl.style.color = calendar.color;

            setting.addExtraButton((button) =>
              button
                  .setIcon('lucide-pencil')
                  .setTooltip('Edit calendar')
                  .onClick(() => {
                    const calendarIndex = calendars.indexOf(calendar);
                    if (calendarIndex === -1) return;

                    new AddEditCalendarModal(
                        plugin.app,
                        'Edit calendar',
                        calendar,
                        async (result) => {
                          calendars[calendarIndex] = result;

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
// Event settings page definition
// -----------------------------------------------------------------------------

function createEventSettingsPage(
    plugin: SimplePlanner,
    settingsTab: SimplePlannerSettingTab,
): SettingDefinitionPage {
  return {
    type: 'page',
    name: 'Events',
    desc: 'Manage recurring events used by Simple Planner.',

    page: () => {
      const page = new EventSettingsPage(plugin, settingsTab);

      settingsTab.eventPage = page;

      return page;
    },
  };
}

// -----------------------------------------------------------------------------
// Event settings page
// -----------------------------------------------------------------------------

class EventSettingsPage extends SettingPage {
  constructor(
    private plugin: SimplePlanner,
    private settingsTab: SimplePlannerSettingTab,
  ) {
    super();

    this.title = 'Events';
  }

  display(): void {
    const {containerEl} = this;

    containerEl.empty();

    // -------------------------------------------------------------------------
    // Main settings group
    // -------------------------------------------------------------------------

    const group = containerEl.createDiv({
      cls: 'setting-group mod-list mod-simple-planner',
    });

    // -------------------------------------------------------------------------
    // Search
    // -------------------------------------------------------------------------

    const searchSection = group.createDiv({
      cls: 'setting-group-search',
    });

    const searchContainer = searchSection.createDiv({
      cls: 'search-input-container',
    });

    const searchInput = searchContainer.createEl('input', {
      type: 'search',
      placeholder: 'Filter...',
      attr: {
        autocapitalize: 'off',
        autocorrect: 'off',
        spellcheck: 'false',
        enterkeyhint: 'search',
      },
    });

    searchInput.value = this.settingsTab.eventSearchTerm;

    // Clear search button.
    const clearButton = searchContainer.createDiv({
      cls: 'search-input-clear-button',
    });

    clearButton.setAttribute('aria-label', 'Clear search');

    clearButton.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input'));
      searchInput.focus();
    });

    // -------------------------------------------------------------------------
    // Calendar filter pills
    // -------------------------------------------------------------------------

    const controlSection = searchSection.createDiv({
      cls: 'setting-group-search-control',
    });

    const filters = controlSection.createDiv({
      cls: 'setting-group-filters',
    });

    const filterButtons: {
      calendarIndex: number | null;
      element: HTMLElement;
    }[] = [];

    const updateFilterButtons = () => {
      for (const filter of filterButtons) {
        filter.element.toggleClass(
            'is-active',
            filter.calendarIndex === this.settingsTab.selectedCalendar,
        );
      }
    };

    const createFilter = (
        name: string,
        calendarIndex: number | null,
    ) => {
      const button = filters.createDiv({
        cls: 'setting-group-filter',
        text: name,
      });

      button.setAttribute('tabindex', '0');
      button.setAttribute('role', 'button');

      filterButtons.push({
        calendarIndex,
        element: button,
      });

      const selectFilter = () => {
        this.settingsTab.selectedCalendar = calendarIndex;

        updateFilterButtons();
        renderEvents();
      };

      button.addEventListener('click', selectFilter);

      button.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectFilter();
        }
      });
    };

    createFilter('All', null);

    this.plugin.settings.calendars.forEach((calendar, index) => {
      createFilter(
          calendar.name || 'Unnamed calendar',
          index,
      );
    });

    updateFilterButtons();

    // -------------------------------------------------------------------------
    // Add event button
    // -------------------------------------------------------------------------

    const addEventContainer = group.createDiv({
      cls: 'setting-group-add',
    });

    const addButton = addEventContainer.createEl('button', {
      cls: 'mod-cta',
      text: 'Add event',
    });

    addButton.addEventListener('click', () => {
      openEventModal(this.plugin, this.settingsTab);
    });

    // -------------------------------------------------------------------------
    // Event list
    // -------------------------------------------------------------------------

    const eventItems = group.createDiv({
      cls: 'setting-items',
    });

    const emptyState = eventItems.createDiv({
      cls: 'event-list-empty',
    });

    // -------------------------------------------------------------------------
    // Render events
    // -------------------------------------------------------------------------

    const renderEvents = () => {
      // Remove existing event rows, preserving the empty state.
      eventItems.querySelectorAll('.event-list-item').forEach((item) => {
        item.remove();
      });

      const searchTerm = searchInput.value.trim().toLowerCase();

      this.settingsTab.eventSearchTerm = searchInput.value;

      const filteredEvents = this.plugin.settings.events
          .map((event, originalIndex) => ({
            event,
            originalIndex,
          }))
          .filter(({event}) => {
          // Calendar filtering.
            const selectedIndex = this.settingsTab.selectedCalendar;

            const matchesCalendar =
            selectedIndex === null ||
            event.calendar ===
            this.plugin.settings.calendars[selectedIndex]?.name;

            if (!matchesCalendar) {
              return false;
            }

            // Case-insensitive name and description search.
            const name = (event.name ?? '').toLowerCase();
            const description = (event.description ?? '').toLowerCase();

            const matchesSearch =
            searchTerm === '' ||
            name.includes(searchTerm) ||
            description.includes(searchTerm);

            return matchesSearch;
          });

      if (filteredEvents.length === 0) {
        emptyState.setText(
          this.plugin.settings.events.length === 0 ?
            'No events have been created yet.' :
            'No events match your filters.',
        );

        emptyState.style.display = '';
        return;
      }

      emptyState.style.display = 'none';

      for (const {event, originalIndex} of filteredEvents) {
        const calendarName = event.calendar?.trim() ?
          ` (${event.calendar.replaceAll('|', ' ')})` :
          '';

        const item = eventItems.createDiv({
          cls: 'setting-item event-list-item',
          attr: {
            tabindex: '-1',
          },
        });

        const info = item.createDiv({
          cls: 'setting-item-info',
        });

        info.createDiv({
          cls: 'setting-item-name',
          text: `${event.name || 'Unnamed event'}${calendarName}`,
        });

        info.createDiv({
          cls: 'setting-item-description',
          text: getEventDescription(event),
        });

        const controls = item.createDiv({
          cls: 'setting-item-control',
        });

        // Edit event.
        const editButton = controls.createDiv({
          cls: 'clickable-icon',
        });

        editButton.setAttribute('aria-label', 'Edit event');

        const editIcon = editButton.createSpan();
        editIcon.addClass('svg-icon');

        editButton.addEventListener('click', () => {
          openEventModal(
              this.plugin,
              this.settingsTab,
              event,
          );
        });

        // Delete event.
        const deleteButton = controls.createDiv({
          cls: 'clickable-icon',
        });

        deleteButton.setAttribute('aria-label', 'Delete event');

        deleteButton.addEventListener('click', async () => {
          const currentIndex = this.plugin.settings.events.indexOf(event);

          if (currentIndex === -1) return;

          this.plugin.settings.events.splice(currentIndex, 1);

          await this.plugin.saveSettings();

          renderEvents();
        });

        // Use Obsidian's icon renderer.
        const {setIcon} = require('obsidian');

        setIcon(editIcon, 'lucide-pencil');
        setIcon(deleteButton, 'lucide-trash-2');
      }
    };

    // -------------------------------------------------------------------------
    // Search handler
    // -------------------------------------------------------------------------

    searchInput.addEventListener('input', renderEvents);

    // Initial render.
    renderEvents();
  }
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

      settingsTab.eventPage?.display();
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
