
import {App, Modal, Notice, Setting, moment} from 'obsidian';
import {Calendar} from '../../types';

export class WeeklyMonthlyYearlyEventCreateModal extends Modal {
  public selectedCalendars: string[] = [];
  public selectedYear: number;

  constructor(
      app: App,
    public calendars: Calendar[],
    private submitCallback: (year: number, calendars: string[]) => void,
  ) {
    super(app);
  }

  onOpen() {
    const {contentEl} = this;

    this.modalEl.addClass('confirm-modal');
    this.modalEl.addClass('form-modal');
    contentEl.addClass('form-modal-content');

    contentEl.empty();

    contentEl.createEl('h2', {
      text: 'Create Weekly, Monthly, and Yearly Events for Year',
    });

    const currentDate = moment();

    this.selectedYear = currentDate.year();

    new Setting(contentEl)
        .setName('Year')
        .addDropdown((dropdown) => {
          let year = currentDate.year();

          for (let i = 0; i < 5; i++) {
            dropdown.addOption(String(year), String(year));
            year++;
          }

          dropdown.setValue(String(this.selectedYear));

          dropdown.onChange((value) => {
            const year = Number(value);

            if (Number.isInteger(year)) {
              this.selectedYear = year;
            }
          });
        });

    this.renderCalendarSettings(contentEl);
    this.renderActions(contentEl);
  }

  private renderCalendarSettings(container: HTMLElement) {
    const section = container.createDiv('form-section');

    section.createEl('h3', {text: 'Calendars'});

    section.createEl('p', {
      text: 'Select which calendars should receive the generated events.',
      cls: 'setting-item-description',
    });

    const selected = new Set(this.selectedCalendars);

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

        this.selectedCalendars = [...selected];
      });
    }
  }


  private renderActions(container: HTMLElement) {
    const actions = container.createDiv('form-modal-actions');

    const cancelButton = actions.createEl('button', {
      text: 'Cancel',
    });

    cancelButton.addEventListener('click', () => {
      this.close();
    });

    const submitButton = actions.createEl('button', {
      text: 'Create Events',
      cls: 'mod-cta',
    });

    submitButton.addEventListener('click', () => {
      this.save();
    });

    submitButton.focus();
  }

  async save() {
    if (this.selectedCalendars.length === 0) {
      new Notice('At least one calendar must be selected.');
      return;
    }

    await this.submitCallback(
        this.selectedYear,
        [...this.selectedCalendars],
    );

    this.close();
  }

  onClose() {
    this.contentEl.empty();
  }
}
