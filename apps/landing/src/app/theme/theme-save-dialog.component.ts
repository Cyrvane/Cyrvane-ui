import { Component, computed, effect, inject, model, signal, untracked } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  CyrButtonComponent,
  CyrDialogComponent,
  CyrInputTextComponent,
  CyrToastService,
} from '@cyrvane/ui';
import { NAME_LIMIT, ThemeEditorStore } from './theme-store';

/** Asks for a name and keeps the theme in the browser. */
@Component({
  selector: 'app-theme-save-dialog',
  imports: [TranslocoPipe, CyrButtonComponent, CyrDialogComponent, CyrInputTextComponent],
  template: `
    <cyr-dialog
      width="min(28rem, 94vw)"
      [header]="'theme.save.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <form class="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm" (submit)="save($event)">
          <p class="text-muted-foreground">{{ 'theme.save.intro' | transloco }}</p>
          <cyr-input-text
            fluid
            autofocus
            autocomplete="off"
            [maxlength]="limit"
            [label]="'theme.save.name' | transloco"
            [helpText]="replaces() ? ('theme.save.replaces' | transloco) : ''"
            [(value)]="name"
          />
          <div class="flex justify-end gap-2">
            <cyr-button variant="outline" (pressed)="visible.set(false)">{{
              'theme.cancel' | transloco
            }}</cyr-button>
            <cyr-button type="submit" [disabled]="name().trim() === ''">{{
              'theme.save.action' | transloco
            }}</cyr-button>
          </div>
        </form>
      }
    </cyr-dialog>
  `,
})
export class ThemeSaveDialogComponent {
  readonly visible = model(false);
  private readonly store = inject(ThemeEditorStore);
  private readonly toasts = inject(CyrToastService);
  private readonly transloco = inject(TranslocoService);
  protected readonly limit = NAME_LIMIT;
  protected readonly name = signal('');
  protected readonly replaces = computed(() =>
    this.store.saved().some((item) => item.name === this.name().trim()),
  );

  constructor() {
    // It opens with the name of the theme when it has one of its own.
    effect(() => {
      if (this.visible()) {
        untracked(() =>
          this.name.set(this.store.name().startsWith('preset:') ? '' : this.store.name()),
        );
      }
    });
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (this.name().trim() === '') {
      return;
    }
    const remembers = this.store.remembers();
    this.store.save(this.name());
    this.toasts.show(
      remembers
        ? { severity: 'success', title: this.transloco.translate('theme.save.done') }
        : { severity: 'warn', title: this.transloco.translate('theme.save.session'), life: 8000 },
    );
    this.visible.set(false);
  }
}
