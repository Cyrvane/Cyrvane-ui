import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CyrCopyComponent, CyrDialogComponent, CyrInputTextComponent } from '@cyrvane/ui';
import { themeFragment } from './theme-share';
import { ThemeEditorStore } from './theme-store';

/** The link that opens the editor with this theme. The theme goes in the link; nothing is uploaded. */
@Component({
  selector: 'app-theme-share-dialog',
  imports: [TranslocoPipe, CyrCopyComponent, CyrDialogComponent, CyrInputTextComponent],
  template: `
    <cyr-dialog
      width="min(32rem, 94vw)"
      [header]="'theme.share.title' | transloco"
      [(visible)]="visible"
    >
      @if (visible()) {
        <div class="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm">
          <p class="text-muted-foreground">{{ 'theme.share.intro' | transloco }}</p>
          <div class="flex items-end gap-2">
            <cyr-input-text
              class="min-w-0 flex-1"
              fluid
              readonly
              inputClass="font-mono text-xs"
              [label]="'theme.share.link' | transloco"
              [value]="link()"
            />
            <cyr-copy
              size="md"
              variant="outline"
              [value]="link()"
              [label]="'docs.copy' | transloco"
              [copiedLabel]="'docs.copied' | transloco"
            />
          </div>
        </div>
      }
    </cyr-dialog>
  `,
})
export class ThemeShareDialogComponent {
  readonly visible = model(false);
  private readonly store = inject(ThemeEditorStore);
  private readonly document = inject(DOCUMENT);
  protected readonly link = computed(
    () => `${this.document.location.origin}/theme#${themeFragment(this.store.theme())}`,
  );
}
