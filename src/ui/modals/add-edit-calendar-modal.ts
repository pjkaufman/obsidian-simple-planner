import {App, Modal, Setting, TextComponent} from 'obsidian';
import {Calendar} from '../../types';

export class AddEditCalendarModal extends Modal {
  private calendar: Calendar;
  private onSave: (calendar: Calendar) => void;

  constructor(
      app: App,
    private title: string,
    calendar: Calendar,
    onSave: (calendar: Calendar) => void,
  ) {
    super(app);
    this.calendar = {...calendar};
    this.onSave = onSave;
  }

  onOpen(): void {
    const {contentEl} = this;

    contentEl.empty();
    contentEl.createEl('h2', {text: this.title});

    new Setting(contentEl)
        .setName('Calendar name')
        .addText((text: TextComponent) => {
          text
              .setPlaceholder('Enter calendar name')
              .setValue(this.calendar.name)
              .onChange((value) => {
                this.calendar.name = value;
              });
        });

    new Setting(contentEl)
        .setName('Calendar color')
        .addColorPicker((picker) => {
          picker
              .setValue(this.calendar.color)
              .onChange((value) => {
                this.calendar.color = value;
              });
        });

    new Setting(contentEl)
        .addButton((button) =>
          button
              .setButtonText('Save')
              .setCta()
              .onClick(() => {
                this.onSave(this.calendar);
                this.close();
              }),
        )
        .addButton((button) =>
          button
              .setButtonText('Cancel')
              .onClick(() => this.close()),
        );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
