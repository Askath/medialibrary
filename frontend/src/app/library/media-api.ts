import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { MediaDraft, MediaItem } from './media.model';

@Injectable({providedIn: 'root'})
export class MediaApi {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/media';

  list() {
    return this.http.get<MediaItem[]>(this.endpoint);
  }

  create(draft: MediaDraft) {
    return this.http.post<MediaItem>(this.endpoint, draft);
  }

  update(id: string, draft: MediaDraft) {
    return this.http.put<MediaItem>(`${this.endpoint}/${encodeURIComponent(id)}`, draft);
  }

  import(items: MediaDraft[]) {
    return this.http.post<{imported: number; skipped: number}>(`${this.endpoint}/import`, {items});
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }
}
