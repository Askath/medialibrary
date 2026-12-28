import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RvButton, RvPaper, RvSelect, RvTextField } from '@askath/raven';
import { finalize } from 'rxjs';
import { MediaApi } from './media-api';
import { MediaCard } from './media-card';
import { MediaEditor } from './media-editor';
import { filterMedia, groupSeries, OwnershipFilter, SortOrder } from './library-filter';
import {
  LibraryView, MediaDraft, MediaItem, MediaKind, MediaStatus, KINDS, STATUSES,
  kindLabel, newMedia, toDraft,
} from './media.model';

const VIEW_COPY: Record<LibraryView, {title: string; subtitle: string}> = {
  all: {title: 'Your library', subtitle: 'Books, films and games in one place.'},
  open: {title: 'Backlog', subtitle: 'Everything you have yet to finish.'},
  book: {title: 'Books', subtitle: 'Your reading collection and literary adventures.'},
  film: {title: 'Films', subtitle: 'Your collection and what to watch next.'},
  game: {title: 'Games', subtitle: 'Track your collection and playthroughs.'},
  wishlist: {title: 'Shopping list', subtitle: 'Keep track of everything you want to get.'},
  series: {title: 'Series', subtitle: 'See what you own, what is missing and where you stand.'},
};

function humanError(error: unknown): string {
  if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') return error.error.message;
  return 'Could not reach the library. Please try again.';
}

@Component({
  selector: 'ml-library-page',
  imports: [FormsModule, RvButton, RvPaper, RvSelect, RvTextField, MediaCard, MediaEditor],
  templateUrl: './library-page.html',
  styleUrl: './library-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LibraryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(MediaApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly routeData = toSignal(this.route.data, {initialValue: this.route.snapshot.data});
  protected readonly view = computed(() => (this.routeData()['view'] ?? 'all') as LibraryView);
  protected readonly copy = computed(() => VIEW_COPY[this.view()] ?? VIEW_COPY.all);
  protected readonly items = signal<MediaItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly editorError = signal('');
  protected readonly editor = signal<{id: string | null; draft: MediaDraft} | null>(null);
  protected readonly query = signal('');
  protected readonly kind = signal<MediaKind | 'all'>('all');
  protected readonly status = signal<MediaStatus | 'all'>('all');
  protected readonly ownership = signal<OwnershipFilter>('all');
  protected readonly sort = signal<SortOrder>('recent');
  protected readonly kinds = KINDS;
  protected readonly statuses = STATUSES;
  protected readonly kindLabel = kindLabel;
  protected readonly hasTypeFilter = computed(() => !KINDS.some(kind => kind.value === this.view()));
  protected readonly filtersActive = computed(() => !!this.query().trim() || (this.hasTypeFilter() && this.kind() !== 'all') || this.status() !== 'all' || this.ownership() !== 'all');
  protected readonly visible = computed(() => filterMedia(this.items(), {
    view: this.view(), query: this.query(), kind: this.hasTypeFilter() ? this.kind() : 'all',
    status: this.status(), ownership: this.ownership(), sort: this.sort(),
  }));
  protected readonly groups = computed(() => groupSeries(this.visible(), this.items()));
  protected readonly summary = computed(() => {
    const entries = this.visible();
    return {
      total: entries.length,
      owned: entries.filter(item => item.owned).length,
      inProgress: entries.filter(item => item.status === 'in_progress').length,
      completed: entries.filter(item => item.status === 'completed').length,
    };
  });

  constructor() {
    this.load();
  }

  protected load() {
    this.loading.set(true);
    this.error.set('');
    this.api.list().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false))).subscribe({
      next: items => this.items.set(items),
      error: error => this.error.set(humanError(error)),
    });
  }

  protected resetFilters() {
    this.query.set('');
    this.kind.set('all');
    this.status.set('all');
    this.ownership.set('all');
    this.sort.set('recent');
  }

  protected add() {
    const view = this.view();
    const kind = view === 'book' || view === 'film' || view === 'game' ? view : this.kind() === 'all' ? 'book' : this.kind() as MediaKind;
    this.editorError.set('');
    this.editor.set({id: null, draft: newMedia(kind, view === 'wishlist')});
  }

  protected edit(item: MediaItem) {
    this.editorError.set('');
    this.editor.set({id: item.id, draft: toDraft(item)});
  }

  protected closeEditor() {
    this.editor.set(null);
    this.editorError.set('');
  }

  protected save(draft: MediaDraft) {
    const editor = this.editor();
    if (!editor || this.saving()) return;
    this.error.set('');
    this.editorError.set('');
    this.saving.set(true);
    const request = editor.id ? this.api.update(editor.id, draft) : this.api.create(draft);
    request.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: item => {
        this.upsert(item);
        this.closeEditor();
      },
      error: error => this.editorError.set(humanError(error)),
    });
  }

  protected remove(item: MediaItem) {
    if (this.saving()) return;
    this.error.set('');
    this.saving.set(true);
    this.api.remove(item.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.items.update(items => items.filter(entry => entry.id !== item.id));
        if (this.editor()?.id === item.id) this.closeEditor();
      },
      error: error => this.error.set(humanError(error)),
    });
  }

  protected toggleWishlist(item: MediaItem) {
    this.quickUpdate(item, {wishlist: !item.wishlist});
  }

  protected markOwned(item: MediaItem) {
    this.quickUpdate(item, {owned: true});
  }

  private quickUpdate(item: MediaItem, patch: Partial<MediaDraft>) {
    if (this.saving()) return;
    this.error.set('');
    this.saving.set(true);
    this.api.update(item.id, {...toDraft(item), ...patch}).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: saved => {
        this.upsert(saved);
        if (this.editor()?.id === item.id) this.closeEditor();
      },
      error: error => this.error.set(humanError(error)),
    });
  }

  private upsert(item: MediaItem) {
    this.items.update(items => items.some(entry => entry.id === item.id)
      ? items.map(entry => entry.id === item.id ? item : entry)
      : [item, ...items]);
  }
}
