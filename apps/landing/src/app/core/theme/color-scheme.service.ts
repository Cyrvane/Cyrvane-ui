import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';
import { readStored, writeStored } from '../storage';
import { isThemeFrame } from './theme-frame';

export type ColorScheme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ColorSchemeService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly storageKey = 'cyrvane-color-scheme';
  readonly scheme = signal<ColorScheme>('light');

  constructor() {
    afterNextRender(() => {
      this.restore();
    });
  }

  use(scheme: ColorScheme): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    writeStored(this.storageKey, scheme);
    this.apply(scheme);
  }

  /** Light ("future white") is the brand default; dark only when the visitor chose it. */
  private restore(): void {
    if (isThemeFrame(this.document)) {
      return;
    }
    this.apply(readStored(this.storageKey) === 'dark' ? 'dark' : 'light');
  }

  private apply(scheme: ColorScheme): void {
    this.scheme.set(scheme);
    const root = this.document.documentElement;
    if (scheme === 'dark') {
      root.classList.add('dark');
      return;
    }
    root.classList.remove('dark');
  }
}
