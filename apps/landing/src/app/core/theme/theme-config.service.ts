import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';
import { CyrConfig, CyrRipple, type CyrStyle, cyrStyles } from '@cyrvane/ui';
import { readStoredObject, writeStored } from '../storage';

interface ThemeConfigStorage {
  primary: string;
  surface: string;
  style: CyrStyle;
  ripple?: boolean;
}

const THEME_CSS_VARS = [
  '--primary',
  '--primary-foreground',
  '--ring',
  '--sidebar-primary',
  '--sidebar-primary-foreground',
  '--site-accent',
  '--site-accent-2',
  '--background',
  '--foreground',
  '--card',
  '--card-foreground',
  '--popover',
  '--popover-foreground',
  '--secondary',
  '--secondary-foreground',
  '--muted',
  '--muted-foreground',
  '--accent',
  '--accent-foreground',
  '--border',
  '--input',
  '--site-paper',
  '--site-card',
  '--site-ink',
  '--site-ink-soft',
  '--site-muted',
  '--site-line',
  '--site-code',
  '--site-frame',
] as const;

@Injectable({ providedIn: 'root' })
export class ThemeConfigService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cyrConfig = inject(CyrConfig);
  private readonly cyrRipple = inject(CyrRipple);
  private readonly storageKey = 'cyrvane-theme-config';
  private readonly varsStorageKey = 'cyrvane-theme-vars';
  private readonly defaultPrimary = 'noir';
  private readonly defaultSurface = 'frost';
  private readonly defaultStyle: CyrStyle = 'quartz';

  readonly primary = signal(this.defaultPrimary);
  readonly surface = signal(this.defaultSurface);
  readonly style = signal<CyrStyle>(this.defaultStyle);
  /** Global ripple of the components (`ripple` in provideCyrvaneUi). */
  readonly ripple = signal(false);

  constructor() {
    afterNextRender(() => {
      this.restore();
    });
  }

  setPrimary(id: string): void {
    this.primary.set(id);
    this.persist();
  }

  setSurface(id: string): void {
    this.surface.set(id);
    this.persist();
  }

  setStyle(style: CyrStyle): void {
    this.style.set(style);
    this.persist();
  }

  setRipple(enabled: boolean): void {
    this.ripple.set(enabled);
    this.applyRipple();
    this.persist();
  }

  persistCssVars(root: HTMLElement): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const vars: Record<string, string> = {};
    for (const key of THEME_CSS_VARS) {
      const value = root.style.getPropertyValue(key).trim();
      if (value === '') {
        continue;
      }
      vars[key] = value;
    }
    writeStored(this.varsStorageKey, JSON.stringify(vars));
  }

  private restore(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const config = readStoredObject<ThemeConfigStorage>(this.storageKey);
    if (config === null) {
      this.persist();
      return;
    }
    if (this.isPrimaryId(config.primary)) {
      this.primary.set(config.primary);
    }
    if (this.isSurfaceId(config.surface)) {
      this.surface.set(config.surface);
    }
    if (this.isCyrStyle(config.style)) {
      this.style.set(config.style);
    }
    if (typeof config.ripple === 'boolean') {
      this.ripple.set(config.ripple);
      this.applyRipple();
    }
    this.persist();
  }

  private isPrimaryId(value: string | undefined): value is string {
    return (
      value === 'noir' ||
      value === 'emerald' ||
      value === 'green' ||
      value === 'lime' ||
      value === 'orange' ||
      value === 'amber' ||
      value === 'yellow' ||
      value === 'teal' ||
      value === 'cyan' ||
      value === 'sky' ||
      value === 'blue' ||
      value === 'indigo' ||
      value === 'violet' ||
      value === 'purple' ||
      value === 'fuchsia' ||
      value === 'pink' ||
      value === 'rose' ||
      value === 'red'
    );
  }

  private isSurfaceId(value: string | undefined): value is string {
    return (
      value === 'frost' ||
      value === 'zinc' ||
      value === 'slate' ||
      value === 'gray' ||
      value === 'neutral' ||
      value === 'stone' ||
      value === 'soho' ||
      value === 'viva' ||
      value === 'ocean'
    );
  }

  private persist(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const config: ThemeConfigStorage = {
      primary: this.primary(),
      surface: this.surface(),
      style: this.style(),
      ripple: this.ripple(),
    };
    writeStored(this.storageKey, JSON.stringify(config));
  }

  private applyRipple(): void {
    this.cyrRipple.connect();
    this.cyrConfig.configure({ ripple: this.ripple() });
  }

  private isCyrStyle(value: string | undefined): value is CyrStyle {
    for (const style of cyrStyles) {
      if (style === value) {
        return true;
      }
    }
    return false;
  }
}
