
import {App, Modal, Notice, Setting} from 'obsidian';
import {Calendar, CalendarEvent} from '../../types';
import {daysOfWeekLetters, monthAbbreviations, weekOfMonth} from '../../event';

type Holiday =
  | 'NA'
  | 'Easter'
  | 'Good Friday'
  | 'Palm Sunday'
  | 'Election Day';

type EventType = 'event' | 'task' | 'special-holiday';

export class AddEditEventModal extends Modal {
  private workingEvent: CalendarEvent;
  private eventType: EventType = 'event';
  private occurrenceContainer: HTMLElement;
  private eventNameInput: HTMLInputElement;

  constructor(
      app: App,
    public title: string,
    public event: CalendarEvent,
    public calendars: Calendar[],
    public specialEventIdentifiers: string[],
    private saveCallback: (event: CalendarEvent) => void,
  ) {
    super(app);

    // Work on a completely separate copy.
    this.workingEvent = structuredClone(event);
    this.eventType = this.getEventType();
  }

  onOpen() {
    const {contentEl} = this;

    this.modalEl.addClass('add-edit-event-modal');
    this.modalEl.addClass('form-modal');
    contentEl.addClass('form-modal-content');
    contentEl.empty();

    contentEl.createEl('h2', {text: this.title});

    this.renderBasicSettings(contentEl);
    this.renderCalendarSettings(contentEl);
    this.renderSpecialEventIdentifiers(contentEl);

    this.occurrenceContainer = contentEl.createDiv();
    this.renderOccurrenceContent();
    this.renderActions(contentEl);
    this.eventNameInput.focus();
  }

  private renderSection(container: HTMLElement, title: string): HTMLElement {
    const section = container.createDiv('form-section');
    section.createEl('h3', {text: title});

    return section;
  }

  private renderBasicSettings(container: HTMLElement) {
    const section = this.renderSection(container, 'General');

    new Setting(section)
        .setName('Event Name')
        .setDesc('The name of your event.')
        .addText((text) => {
          this.eventNameInput = text.inputEl;
          text.setPlaceholder('Enter event name')
              .setValue(this.workingEvent.name)
              .onChange((value) => {
                this.workingEvent.name = value;
              });

          text.inputEl.addClass('form-full-width-input');
        });

    new Setting(section)
        .setName('Event Description')
        .setDesc('A description of your event.')
        .addText((text) => {
          text.setPlaceholder('Enter event description')
              .setValue(this.workingEvent.description)
              .onChange((value) => {
                this.workingEvent.description = value;
              });

          text.inputEl.addClass('form-full-width-input');
        });

    new Setting(section)
        .setName('Disabled')
        .setDesc('Disabled events do not appear in generated planner events.')
        .addToggle((toggle) => {
          toggle
              .setValue(this.workingEvent.disabled === true)
              .onChange((value) => {
                this.workingEvent.disabled = value || undefined;
              });
        });

    new Setting(section)
        .setName('Event Type')
        .setDesc('Choose how this calendar entry behaves.')
        .addDropdown((dropdown) => {
          dropdown.addOption('event', 'Event');
          dropdown.addOption('task', 'Task');
          dropdown.addOption('special-holiday', 'Special Holiday');

          dropdown.setValue(this.eventType);

          dropdown.onChange((value) => {
            this.setEventType(value as EventType);
          });
        });
  }

  private renderCalendarSettings(container: HTMLElement) {
    const section = this.renderSection(container, 'Calendars');

    section.createEl('p', {
      text: 'Select which calendars this event belongs to.',
      cls: 'setting-item-description',
    });

    const selected = new Set(
        this.workingEvent.calendar
            .split('|')
            .filter(Boolean),
    );

    const grid = section.createDiv('form-checkbox-grid');

    for (const calendar of this.calendars) {
      const label = grid.createEl('label', {
        cls: 'form-checkbox-option',
      });

      const checkbox = label.createEl('input', {
        attr: {type: 'checkbox'},
      });

      checkbox.checked = selected.has(calendar.name);

      label.createSpan({text: calendar.name});

      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          selected.add(calendar.name);
        } else {
          selected.delete(calendar.name);
        }

        this.workingEvent.calendar = [...selected].join('|');
      });
    }
  }

  private renderSpecialEventIdentifiers(container: HTMLElement) {
    if (this.specialEventIdentifiers.length === 0) return;

    const section = this.renderSection(container, 'Special event identifiers');
    section.createEl('p', {
      text: 'Add identifiers that participate in special color combinations.',
      cls: 'setting-item-description',
    });

    const selected = new Set(this.workingEvent.specialEventIdentifiers ?? []);
    const grid = section.createDiv('form-checkbox-grid');

    for (const identifier of this.specialEventIdentifiers) {
      const label = grid.createEl('label', {cls: 'form-checkbox-option'});
      const checkbox = label.createEl('input', {attr: {type: 'checkbox'}});
      checkbox.checked = selected.has(identifier);
      label.createSpan({text: identifier});

      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          selected.add(identifier);
        } else {
          selected.delete(identifier);
        }

        this.workingEvent.specialEventIdentifiers = [...selected];
      });
    }
  }

  private renderOccurrenceContent() {
    const container = this.occurrenceContainer;

    container.empty();

    if (this.eventType === 'special-holiday') {
      this.renderSpecialHolidaySettings(container);
      return;
    }

    if (this.eventType === 'task') {
      this.renderTaskOccurrenceSettings(container);
      return;
    }

    this.renderEventOccurrenceSettings(container);
  }


  private renderEventOccurrenceSettings(container: HTMLElement) {
    const section = this.renderSection(container, 'Occurrence');

    new Setting(section)
        .setName('Time')
        .setDesc('Leave empty for an all-day event.')
        .addText((text) => {
          text.inputEl.type = 'text';

          text.setPlaceholder('HH:mm - HH:mm')
              .setValue(this.workingEvent.occurrenceInfo.time ?? '')
              .onChange((value) => {
                this.workingEvent.occurrenceInfo.time = value || undefined;
              });
        });

    // Day of the month
    new Setting(section)
        .setName('Day of the Month')
        .setDesc('The day on which this event occurs (0–31).')
        .addText((text) => {
          text.inputEl.type = 'number';
          text.inputEl.min = '0';
          text.inputEl.max = '31';

          text.setValue(String(this.workingEvent.occurrenceInfo.day))
              .onChange((value) => {
                const day = Number(value);

                if (Number.isInteger(day)) {
                  this.workingEvent.occurrenceInfo.day = day;
                }
              });
        });

    this.renderCheckboxGroup(
        section,
        'Days of Week',
        daysOfWeekLetters,
        this.workingEvent.occurrenceInfo.daysOfWeek ?? [],
        (value) => {
          this.workingEvent.occurrenceInfo.daysOfWeek = value;
        },
    );

    this.renderCheckboxGroup(
        section,
        'Week Occurrence',
        weekOfMonth,
        this.workingEvent.occurrenceInfo.weeks ?? [],
        (value) => {
          this.workingEvent.occurrenceInfo.weeks = value;
        },
        (_, index) => index + 1,
    );

    this.renderCheckboxGroup(
        section,
        'Months of Year',
        monthAbbreviations,
        this.workingEvent.occurrenceInfo.months ?? [],
        (value) => {
          this.workingEvent.occurrenceInfo.months = value;
        },
    );
  }

  private renderTaskOccurrenceSettings(container: HTMLElement) {
    const section = this.renderSection(container, 'Occurrence');

    new Setting(section)
        .setName('Day of the Month')
        .setDesc('The day on which this task occurs (0–31).')
        .addText((text) => {
          text.inputEl.type = 'number';
          text.inputEl.min = '0';
          text.inputEl.max = '31';

          text.setValue(String(this.workingEvent.occurrenceInfo.day))
              .onChange((value) => {
                const day = Number(value);

                if (Number.isInteger(day)) {
                  this.workingEvent.occurrenceInfo.day = day;
                }
              });
        });

    this.renderCheckboxGroup(
        section,
        'Days of Week',
        daysOfWeekLetters,
        this.workingEvent.occurrenceInfo.daysOfWeek ?? [],
        (value) => {
          this.workingEvent.occurrenceInfo.daysOfWeek = value;
        },
    );

    this.renderCheckboxGroup(
        section,
        'Week Occurrence',
        weekOfMonth,
        this.workingEvent.occurrenceInfo.weeks ?? [],
        (value) => {
          this.workingEvent.occurrenceInfo.weeks = value;
        },
        (_, index) => index + 1,
    );

    this.renderCheckboxGroup(
        section,
        'Months of Year',
        monthAbbreviations,
        this.workingEvent.occurrenceInfo.months ?? [],
        (value) => {
          this.workingEvent.occurrenceInfo.months = value;
        },
    );
  }

  private renderSpecialHolidaySettings(container: HTMLElement) {
    const section = this.renderSection(container, 'Special Holiday');

    new Setting(section)
        .setName('Holiday')
        .setDesc('Select the special holiday for this event.')
        .addDropdown((dropdown) => {
          dropdown.addOption('NA', 'NA');
          dropdown.addOption('Easter', 'Easter');
          dropdown.addOption('Good Friday', 'Good Friday');
          dropdown.addOption('Palm Sunday', 'Palm Sunday');
          dropdown.addOption('Election Day', 'Election Day');

          dropdown.setValue(this.getSelectedHoliday());

          dropdown.onChange((value) => {
            this.setHoliday(value as Holiday);
          });
        });
  }

  private renderCheckboxGroup<T>(
      container: HTMLElement,
      title: string,
      options: readonly string[],
      initialValues: T[],
      onChange: (values: T[]) => void,
      getValue: (option: string, index: number) => T = (_, index) => index as T,
  ) {
    const group = container.createDiv('form-option-group');

    group.createEl('h4', {text: title});

    const grid = group.createDiv('form-checkbox-grid');

    const selected = new Set(initialValues);

    options.forEach((option, index) => {
      const value = getValue(option, index);

      const label = grid.createEl('label', {
        cls: 'form-checkbox-option',
      });

      const checkbox = label.createEl('input', {
        attr: {type: 'checkbox'},
      });

      checkbox.checked = selected.has(value);

      label.createSpan({text: option});

      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          selected.add(value);
        } else {
          selected.delete(value);
        }

        onChange([...selected]);
      });
    });
  }

  private getSelectedHoliday(): Holiday {
    const info = this.workingEvent.occurrenceInfo;

    if (info.isEaster) return 'Easter';
    if (info.isGoodFriday) return 'Good Friday';
    if (info.isPalmSunday) return 'Palm Sunday';
    if (info.isElectionDay) return 'Election Day';

    return 'NA';
  }

  private setHoliday(holiday: Holiday) {
    const info = this.workingEvent.occurrenceInfo;

    info.isEaster = holiday === 'Easter';
    info.isGoodFriday = holiday === 'Good Friday';
    info.isPalmSunday = holiday === 'Palm Sunday';
    info.isElectionDay = holiday === 'Election Day';
  }

  private renderActions(container: HTMLElement) {
    const actions = container.createDiv('form-modal-actions');

    const cancelButton = actions.createEl('button', {
      text: 'Cancel',
    });

    cancelButton.addEventListener('click', () => {
      this.close();
    });

    const saveButton = actions.createEl('button', {
      text: 'Save Event',
      cls: 'mod-cta',
    });

    saveButton.addEventListener('click', () => {
      this.save();
    });
  }

  private getEventType(): EventType {
    const info = this.workingEvent.occurrenceInfo;

    // Holiday flags take precedence if legacy data contains conflicting flags.
    if (
      info.isEaster ||
      info.isGoodFriday ||
      info.isPalmSunday ||
      info.isElectionDay
    ) {
      return 'special-holiday';
    }

    if (this.workingEvent.isTask) {
      return 'task';
    }

    return 'event';
  }

  private setEventType(type: EventType) {
    this.eventType = type;

    const info = this.workingEvent.occurrenceInfo;

    // Ensure the three event types remain mutually exclusive.
    this.workingEvent.isTask = type === 'task';

    if (type !== 'special-holiday') {
      info.isEaster = false;
      info.isGoodFriday = false;
      info.isPalmSunday = false;
      info.isElectionDay = false;
    }

    if (type !== 'event') {
      info.time = undefined;
    }

    this.renderOccurrenceContent();
  }

  isValidEvent(): boolean {
    return this.getEventValidationMsg() === '';
  }

  getEventValidationMsg(): string {
    const event = this.workingEvent;
    const info = event.occurrenceInfo;
    const messages: string[] = [];

    if (!event.name.trim()) {
      messages.push('Event name must have a value.');
    }

    if (!event.calendar.trim()) {
      messages.push('Event must have at least one calendar.');
    }

    if (
      this.eventType !== 'special-holiday' &&
      (
        !Number.isInteger(info.day) ||
        info.day < 0 ||
        info.day > 31
      )
    ) {
      messages.push('Event day must be between 1 and 31.');
    }

    if (this.eventType === 'special-holiday') {
      if (this.getSelectedHoliday() === 'NA') {
        messages.push('A special holiday must be selected.');
      }

      if (event.isTask) {
        messages.push('A special holiday cannot also be a task.');
      }
    }

    if (this.eventType === 'task' && info.time !== undefined) {
      messages.push('Tasks cannot have a time.');
    }

    if (this.eventType === 'event' && event.isTask) {
      messages.push('An event cannot also be a task.');
    }

    return messages.length ?
      `Event is not valid:\n${messages.join('\n')}` :
      '';
  }

  save() {
    const info = this.workingEvent.occurrenceInfo;

    if (info.time?.trim() === '') {
      info.time = undefined;
    }

    if (!this.isValidEvent()) {
      new Notice(this.getEventValidationMsg());
      return;
    }

    // Pass the copy, never the original event.
    this.saveCallback(structuredClone(this.workingEvent));

    this.close();
  }

  onClose() {
    this.contentEl.empty();
  }
}
