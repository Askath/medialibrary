import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { Theme } from './theme';

describe('theme', () => {
  afterEach(() => {
    localStorage.removeItem('medialibrary.theme');
    document.documentElement.removeAttribute('data-theme');
  });
  it('sets explicit Raven theme and restores system mode', () => {
    const theme = TestBed.inject(Theme);
    theme.set('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('medialibrary.theme')).toBe('dark');
    theme.set('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
