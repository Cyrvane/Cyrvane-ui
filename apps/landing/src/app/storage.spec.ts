import { TestBed } from '@angular/core/testing';
import { ColorSchemeService } from './core/theme/color-scheme.service';
import { ThemeConfigService } from './core/theme/theme-config.service';
import { readStored, readStoredObject, writeStored } from './core/storage';

describe('what the site remembers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('works without remembering when the browser blocks the storage', async () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    expect(readStored('key')).toBeNull();
    expect(() => writeStored('key', 'value')).not.toThrow();
    const scheme = TestBed.inject(ColorSchemeService);
    const theme = TestBed.inject(ThemeConfigService);
    TestBed.tick();
    scheme.use('dark');
    theme.setPrimary('emerald');
    expect(scheme.scheme()).toBe('dark');
    expect(theme.primary()).toBe('emerald');
    scheme.use('light');
  });

  it('starts with the default theme when the stored one cannot be read', () => {
    for (const stored of ['{broken', 'null', '5', '{"primary":3,"style":"none"}']) {
      localStorage.setItem('cyrvane-theme-config', stored);
      TestBed.resetTestingModule();
      const theme = TestBed.inject(ThemeConfigService);
      TestBed.tick();
      expect(theme.primary()).toBe('noir');
      expect(theme.style()).toBe('quartz');
    }
    expect(readStoredObject('missing')).toBeNull();
  });

  it('restores the theme chosen before', () => {
    localStorage.setItem('cyrvane-theme-config', JSON.stringify({ primary: 'blue', surface: 'slate', style: 'quartz' }));
    const theme = TestBed.inject(ThemeConfigService);
    TestBed.tick();
    expect(theme.primary()).toBe('blue');
    expect(theme.surface()).toBe('slate');
  });
});
