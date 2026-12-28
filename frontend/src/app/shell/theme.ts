import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export type ThemeMode = 'system' | 'light' | 'dark';

@Injectable({providedIn: 'root'})
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly key = 'medialibrary.theme';
  private readonly current = signal<ThemeMode>(this.read());
  readonly mode = this.current.asReadonly();

  constructor() { this.apply(this.current()); }

  set(mode: ThemeMode): void {
    this.current.set(mode);
    this.apply(mode);
    try { this.document.defaultView?.localStorage.setItem(this.key, mode); } catch { /* settings are optional */ }
  }

  private read(): ThemeMode {
    try {
      const mode = this.document.defaultView?.localStorage.getItem(this.key);
      return mode === 'light' || mode === 'dark' ? mode : 'system';
    } catch { return 'system'; }
  }

  private apply(mode: ThemeMode): void {
    if (mode === 'system') this.document.documentElement.removeAttribute('data-theme');
    else this.document.documentElement.setAttribute('data-theme', mode);
  }
}
