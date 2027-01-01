import {App, Modal, Notice, Setting} from 'obsidian';
import {Calendar, SpecialEventStyle} from '../../types';
import {isValidSpecialEventIdentifier} from '../../mark-styles';

export class AddEditSpecialEventStyleModal extends Modal {
  private style: SpecialEventStyle;

  constructor(
      app: App,
      private title: string,
      style: SpecialEventStyle,
      private calendars: Calendar[],
      private identifiers: string[],
      private onSave: (style: SpecialEventStyle) => void | Promise<void>,
  ) {
    super(app);
    this.style = structuredClone(style);
  }

  onOpen(): void {
    const {contentEl} = this;
    contentEl.empty();
    contentEl.addClass('form-modal-content');
    this.modalEl.addClass('form-modal');
    contentEl.createEl('h2', {text: this.title});

    const calendarSection = contentEl.createDiv('form-section');
    calendarSection.createEl('h3', {text: 'Calendars'});
    this.renderOptions(calendarSection, this.calendars.map(({name}) => name),
        new Set(this.style.calendars), (selected) => {
          this.style.calendars = selected;
        });

    const identifierSection = contentEl.createDiv('form-section');
    identifierSection.createEl('h3', {text: 'Special event identifiers'});
    this.renderOptions(identifierSection, this.identifiers,
        new Set(this.style.identifiers), (selected) => {
          this.style.identifiers = selected;
        });

    new Setting(contentEl)
        .setName('Color')
        .addColorPicker((picker) => {
          picker
              .setValue(this.style.color)
              .onChange((value) => {
                this.style.color = value;
              });
        });

    new Setting(contentEl)
        .addButton((button) =>
          button.setButtonText('Save').setCta().onClick(async () => {
            if (this.style.calendars.length + this.style.identifiers.length === 0) {
              new Notice('Select at least one calendar or special event identifier.');
              return;
            }

            if (this.style.identifiers.some((value) => !isValidSpecialEventIdentifier(value))) {
              new Notice('Special event identifiers must be valid class names.');
              return;
            }

            await this.onSave(structuredClone(this.style));
            this.close();
          }),
        )
        .addButton((button) =>
          button.setButtonText('Cancel').onClick(() => this.close()),
        );
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private renderOptions(
      container: HTMLElement,
      options: string[],
      initial: Set<string>,
      onChange: (selected: string[]) => void,
  ): void {
    const grid = container.createDiv('form-checkbox-grid');
    const selected = new Set(initial);

    for (const option of options) {
      const label = grid.createEl('label', {cls: 'form-checkbox-option'});
      const checkbox = label.createEl('input', {attr: {type: 'checkbox'}});
      checkbox.checked = selected.has(option);
      label.createSpan({text: option || 'Unnamed'});

      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          selected.add(option);
        } else {
          selected.delete(option);
        }

        onChange([...selected]);
      });
    }
  }
}
