import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RvButton, RvCard, RvCheckbox, RvSelect, RvTextField } from '@askath/raven';
import { finalize } from 'rxjs';
import { MediaApi } from '../library/media-api';
import { KINDS, kindLabel, MediaDraft, MediaKind, statusLabel } from '../library/media.model';
import { ImportRow, ImportSource, MAX_CSV_BYTES, previewCsv } from './csv-import';

@Component({
  selector: 'ml-import-page',
  imports: [FormsModule, RouterLink, RvButton, RvCard, RvCheckbox, RvSelect, RvTextField],
  templateUrl: './import-page.html',
  styleUrl: './import-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportPage {
  private readonly api = inject(MediaApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly text = signal('');
  protected readonly source = signal<ImportSource>('auto');
  protected readonly defaultKind = signal<MediaKind>('book');
  protected readonly rows = signal<ImportRow[]>([]);
  protected readonly excluded = signal<ReadonlySet<number>>(new Set());
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly result = signal<{imported: number; skipped: number} | null>(null);
  protected readonly page = signal(0);
  protected readonly pageSize = 50;
  protected readonly kinds = KINDS;
  protected readonly kindLabel = kindLabel;
  protected readonly statusLabel = statusLabel;
  protected readonly invalidCount = computed(() => this.rows().filter(row => !!row.error).length);
  protected readonly duplicateCount = computed(() => this.rows().filter(row => row.duplicate).length);
  protected readonly selected = computed(() => this.rows().flatMap(row => row.draft && !row.duplicate && !this.excluded().has(row.row) ? [row.draft] : []));
  protected readonly visible = computed(() => this.rows().slice(this.page() * this.pageSize, (this.page() + 1) * this.pageSize));
  protected readonly pageCount = computed(() => Math.ceil(this.rows().length / this.pageSize));

  protected setText(value: string) { this.text.set(value); this.reset(); }
  protected setSource(value: ImportSource) { this.source.set(value); this.reset(); }
  protected setKind(value: MediaKind) { this.defaultKind.set(value); this.reset(); }

  protected async readFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.reset();
    if (file.size > MAX_CSV_BYTES) { this.error.set('CSV exceeds 2 MB.'); return; }
    this.busy.set(true);
    try { this.text.set(await file.text()); }
    catch { this.error.set('Could not read the file.'); }
    finally { this.busy.set(false); }
  }

  protected preview() {
    this.reset();
    this.busy.set(true);
    this.api.list().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: items => {
        try { this.rows.set(previewCsv(this.text(), this.source(), this.defaultKind(), items)); }
        catch (error) { this.error.set(this.message(error)); }
      },
      error: error => this.error.set(this.message(error)),
    });
  }

  protected changePage(offset: number) { this.page.update(page => page + offset); }

  protected toggle(row: number, event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    this.excluded.update(previous => {
      const next = new Set(previous);
      if (checked) next.delete(row); else next.add(row);
      return next;
    });
  }

  protected importSelected() {
    if (this.busy() || !this.selected().length) return;
    const drafts = this.selected();
    this.error.set('');
    this.busy.set(true);
    this.api.import(drafts).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: result => { this.result.set(result); this.rows.set([]); },
      error: error => this.error.set(this.message(error)),
    });
  }

  protected detail(draft: MediaDraft) {
    if (draft.kind === 'book' && draft.pages !== null) return `${draft.pagesRead ?? 0} / ${draft.pages} pages`;
    if (draft.kind === 'game' && draft.hoursPlayed !== null) return `${draft.hoursPlayed} h played`;
    return draft.creator || '—';
  }

  private reset() {
    this.rows.set([]); this.excluded.set(new Set()); this.page.set(0);
    this.result.set(null); this.error.set('');
  }

  private message(error: unknown): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') return error.error.message;
    return error instanceof Error ? error.message : 'Import could not be completed.';
  }
}
