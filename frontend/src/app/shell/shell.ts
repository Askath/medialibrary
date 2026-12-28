import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { RvWorkspace, RvWorkspaceToolbar, RvPaper, RvSelect, RvIcon } from '@askath/raven';
import { Theme, ThemeMode } from './theme';

@Component({
  selector: 'ml-shell',
  imports: [RouterLink, RouterLinkActive, RvWorkspace, RvWorkspaceToolbar, RvPaper, RvSelect, RvIcon],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  protected readonly theme = inject(Theme);
  protected readonly groups = [
    { label: 'Collection', links: [
      {path: '/library', label: 'All media', symbol:'▤'},
      {path: '/backlog', label: 'Backlog', symbol:'◷'},
    ] },
    { label: 'Media', links: [
      {path: '/books', label: 'Books', symbol:'▥'},
      {path: '/films', label: 'Films', symbol:'▷'},
      {path: '/games', label: 'Games', symbol:'◇'},
    ] },
    { label: 'Organize', links: [
      {path: '/series', label: 'Series', symbol:'≡'},
      {path: '/wishlist', label: 'Shopping list', symbol:'☆'},
      {path: '/import', label: 'CSV import', symbol:'⇧'},
    ] },
  ];
  protected changeTheme(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'system' || value === 'light' || value === 'dark') this.theme.set(value as ThemeMode);
  }
}
