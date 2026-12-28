import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { RvButton, RvCard, RvChip, RvProgress } from '@askath/raven';
import { MediaItem, kindLabel, statusLabel } from './media.model';

@Component({
  selector: 'ml-media-card',
  imports: [RvCard, RvButton, RvChip, RvProgress],
  templateUrl: './media-card.html',
  styleUrl: './media-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MediaCard {
  readonly item = input.required<MediaItem>();
  readonly busy = input(false);
  readonly edit = output<MediaItem>();
  readonly remove = output<MediaItem>();
  readonly toggleWishlist = output<MediaItem>();
  readonly markOwned = output<MediaItem>();
  protected readonly confirming = signal(false);
  protected readonly kindLabel = kindLabel;
  protected readonly statusLabel = statusLabel;

  protected confirmRemoval() {
    this.confirming.set(false);
    this.remove.emit(this.item());
  }
}
