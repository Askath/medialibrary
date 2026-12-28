import { Routes } from '@angular/router';

const loadLibrary = () => import('./library/library-page').then(m => m.LibraryPage);
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'library' },
  { path: 'library', loadComponent: loadLibrary, data: { view: 'all' }, title: 'Library · MediaLibrary' },
  { path: 'backlog', loadComponent: loadLibrary, data: { view: 'open' }, title: 'Backlog · MediaLibrary' },
  { path: 'books', loadComponent: loadLibrary, data: { view: 'book' }, title: 'Books · MediaLibrary' },
  { path: 'films', loadComponent: loadLibrary, data: { view: 'film' }, title: 'Films · MediaLibrary' },
  { path: 'games', loadComponent: loadLibrary, data: { view: 'game' }, title: 'Games · MediaLibrary' },
  { path: 'series', loadComponent: loadLibrary, data: { view: 'series' }, title: 'Series · MediaLibrary' },
  { path: 'wishlist', loadComponent: loadLibrary, data: { view: 'wishlist' }, title: 'Shopping list · MediaLibrary' },
  { path: 'import', loadComponent: () => import('./import/import-page').then(m => m.ImportPage), title: 'Import · MediaLibrary' },
  { path: '**', redirectTo: 'library' },
];
