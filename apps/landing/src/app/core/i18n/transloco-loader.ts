import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Translation, type TranslocoLoader, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, forkJoin, map, type Observable } from 'rxjs';

/** Merges translation objects key by key; later ones win. */
function deepMerge(target: Translation, source: Translation): Translation {
  const result: Translation = { ...target };
  for (const [key, value] of Object.entries(source)) {
    const current = result[key];
    result[key] =
      value && typeof value === 'object' && !Array.isArray(value) && current && typeof current === 'object'
        ? deepMerge(current as Translation, value as Translation)
        : value;
  }
  return result;
}

/**
 * Loads `/i18n/<lang>.json`, which has every text but the details of each component, plus the
 * details of the component pages opened so far (see `ComponentTexts`).
 */
@Injectable({ providedIn: 'root' })
export class TranslocoHttpLoader implements TranslocoLoader {
  private readonly http = inject(HttpClient);

  /** Components whose details are part of every language loaded from now on. */
  readonly components = new Set<string>();

  getTranslation(lang: string): Observable<Translation> {
    const files = [this.http.get<Translation>(`/i18n/${lang}.json`)];
    for (const slug of this.components) {
      files.push(this.componentFile(slug, lang));
    }
    return forkJoin(files).pipe(map((parts) => parts.reduce(deepMerge)));
  }

  componentFile(slug: string, lang: string): Observable<Translation> {
    return this.http.get<Translation>(`/i18n/components/${slug}.${lang}.json`);
  }
}

/** Loads the details of a component (API, examples, accessibility) before its page renders. */
@Injectable({ providedIn: 'root' })
export class ComponentTexts {
  private readonly loader = inject(TranslocoHttpLoader);
  private readonly transloco = inject(TranslocoService);
  /** Languages that already have the details of each component. */
  private readonly merged = new Map<string, Set<string>>();
  private current: string | undefined;
  /** Component files requested ahead of time (see `prefetch`), by `<slug>.<lang>`. */
  private readonly files = new Map<string, Promise<Translation>>();

  constructor() {
    // A language loaded before the page was opened does not have its details yet.
    this.transloco.langChanges$.subscribe((lang) => {
      if (this.current !== undefined) {
        void this.ensure(this.current, lang);
      }
    });
  }

  /** Makes the details of `slug` available in the active language. */
  async load(slug: string): Promise<void> {
    this.current = slug;
    this.loader.components.add(slug);
    await this.ensure(slug, this.transloco.getActiveLang());
  }

  /** Starts downloading the details of `slug` in the active language, without applying them yet. */
  prefetch(slug: string): void {
    void this.file(slug, this.transloco.getActiveLang()).catch(() => undefined);
  }

  private file(slug: string, lang: string): Promise<Translation> {
    const key = `${slug}.${lang}`;
    let file = this.files.get(key);
    if (file === undefined) {
      file = firstValueFrom(this.loader.componentFile(slug, lang));
      // A failed download is tried again next time.
      file.catch(() => this.files.delete(key));
      this.files.set(key, file);
    }
    return file;
  }

  private async ensure(slug: string, lang: string): Promise<void> {
    const done = this.merged.get(lang) ?? new Set<string>();
    this.merged.set(lang, done);
    if (done.has(slug)) {
      return;
    }
    // The language file itself includes the details when it is loaded after `load` was called.
    await firstValueFrom(this.transloco.load(lang));
    if (!this.hasDetails(this.transloco.getTranslation(lang), slug)) {
      const details = await this.file(slug, lang);
      // Merged into the stored translation, which Transloco keeps with flattened keys.
      this.transloco.setTranslation(details, lang);
    }
    done.add(slug);
  }

  /** Whether the translation has more than the name and description of `slug` (keys are flattened). */
  private hasDetails(translation: Translation, slug: string): boolean {
    const prefix = `components.${slug}.`;
    return Object.keys(translation).some(
      (key) => key.startsWith(prefix) && key !== `${prefix}name` && key !== `${prefix}description`,
    );
  }
}
