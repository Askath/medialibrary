import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RvButton, RvCard, RvCheckbox, RvSelect, RvTextField } from '@askath/raven';
import { bookProgress, MAX_BOOK_PAGES, validBookPages } from './book-progress';
import { gameProgress, MAX_GAME_HOURS, validGameHours } from './game-progress';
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
  protected readonly maxBookPages = MAX_BOOK_PAGES;
  protected readonly maxGameHours = MAX_GAME_HOURS;
  protected readonly validHours = computed(() => this.form().kind !== 'game'
    || validGameHours(this.form().gameLengthHours, this.form().hoursPlayed));
  protected readonly validPages = computed(() => this.form().kind !== 'book'
    || validBookPages(this.form().pages, this.form().pagesRead));
  protected readonly calculatedProgress = computed(() => this.form().kind === 'game'
    ? gameProgress(this.form().gameLengthHours, this.form().hoursPlayed)
    : bookProgress(this.form().pages, this.form().pagesRead));
  protected readonly kinds = KINDS;
  protected readonly statuses = STATUSES;
  private readonly titleField = viewChild.required<ElementRef<HTMLInputElement>>('titleField');

  constructor() {
    afterNextRender(() => this.titleField().nativeElement.focus());
  }

  protected update<K extends keyof MediaDraft>(field: K, value: MediaDraft[K]) {
    this.form.update(current => {
      const next = {...current, [field]: value};
      if (field === 'kind' && next.kind !== current.kind) {
        return {...next, pages: null, pagesRead: null, gameLengthHours: null, hoursPlayed: null, progress: null};
      }
      if (field === 'pages' || field === 'pagesRead') {
        return {...next, progress: bookProgress(next.pages, next.pagesRead)};
      }
      if (field === 'gameLengthHours' || field === 'hoursPlayed') {
        return {...next, progress: gameProgress(next.gameLengthHours, next.hoursPlayed)};
      }
      return next;
    });
  }

  protected submitted() {
    const draft = this.form();
    if (!draft.title.trim() || this.busy() || !this.validPages() || !this.validHours()) return;
    this.save.emit({
      ...draft,
      // Keep old percentages only until actual page counts or playtime are entered.
      progress: draft.kind === 'film' ? null
        : draft.kind === 'book' && draft.pages !== null || draft.kind === 'game' && (draft.gameLengthHours !== null || draft.hoursPlayed !== null)
          ? this.calculatedProgress() : draft.progress,
      pages: draft.kind === 'book' ? draft.pages : null,
      pagesRead: draft.kind === 'book' && draft.pages !== null ? draft.pagesRead ?? 0 : null,
      gameLengthHours: draft.kind === 'game' ? draft.gameLengthHours : null,
      hoursPlayed: draft.kind === 'game' ? (draft.gameLengthHours !== null ? draft.hoursPlayed ?? 0 : draft.hoursPlayed) : null,
      title: draft.title.trim(), creator: draft.creator.trim(),
      series: draft.series.trim(), seriesNumber: draft.series.trim() ? draft.seriesNumber : null,
      seriesTotal: draft.series.trim() ? draft.seriesTotal : null,
      genre: draft.genre.trim(), format: draft.format.trim(), notes: draft.notes.trim(),
    });
  }
}
