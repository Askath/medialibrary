import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RvButton, RvCard, RvCheckbox, RvSelect, RvTextField } from '@askath/raven';
import { KINDS, MediaDraft, STATUSES } from './media.model';

@Component({
  selector: 'ml-media-editor',
  imports: [FormsModule, RvButton, RvCard, RvCheckbox, RvSelect, RvTextField],
  templateUrl: './media-editor.html',
  styleUrl: './media-editor.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MediaEditor {
  readonly draft = input.required<MediaDraft>();
  readonly editing = input(false);
  readonly busy = input(false);
  readonly error = input('');
  readonly save = output<MediaDraft>();
  readonly cancel = output<void>();

  protected readonly form = linkedSignal(() => ({...this.draft()}));
  protected readonly kinds = KINDS;
  protected readonly statuses = STATUSES;
  private readonly titleField = viewChild.required<ElementRef<HTMLInputElement>>('titleField');

  constructor() {
    afterNextRender(() => this.titleField().nativeElement.focus());
  }

  protected update<K extends keyof MediaDraft>(field: K, value: MediaDraft[K]) {
    this.form.update(current => ({...current, [field]: value}));
  }

  protected submitted() {
    const draft = this.form();
    if (!draft.title.trim() || this.busy()) return;
    this.save.emit({
      ...draft, title: draft.title.trim(), creator: draft.creator.trim(),
      series: draft.series.trim(), seriesNumber: draft.series.trim() ? draft.seriesNumber : null,
      seriesTotal: draft.series.trim() ? draft.seriesTotal : null,
      genre: draft.genre.trim(), format: draft.format.trim(), notes: draft.notes.trim(),
    });
  }
}
