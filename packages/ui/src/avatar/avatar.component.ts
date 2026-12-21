import { Component, computed, input, linkedSignal } from '@angular/core';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';

export type CyrAvatarSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type CyrAvatarShape = 'circle' | 'square';

const sizeClass: Record<CyrAvatarSize, string> = {
  sm: 'size-6 text-[0.625rem]',
  md: 'size-9 text-ui-xs',
  lg: 'size-12 text-ui-base',
  xl: 'size-16 text-ui-lg',
  '2xl': 'size-32 text-4xl',
};

const iconSize: Record<CyrAvatarSize, string> = { sm: 'size-3.5', md: 'size-4', lg: 'size-6', xl: 'size-8', '2xl': 'size-16' };

/** Represents a person or an entity with an image, initials or an icon. */
@Component({
  selector: 'cyr-avatar',
  imports: [CyrBuiltinIconComponent],
  template: `
    <span [class]="classes()" [style.background-color]="background()" [style.color]="color()">
      @if (showImage()) {
        <img class="size-full object-cover" [src]="src()" [alt]="alt()" (error)="failed.set(true)" />
      } @else if (initials()) {
        <span aria-hidden="true">{{ initials() }}</span>
      } @else if (icon(); as name) {
        <cyr-builtin-icon [icon]="name" [sizeClass]="iconSizeClass()" aria-hidden="true" />
      } @else {
        <ng-content />
      }
    </span>
  `,
  host: {
    class: 'inline-flex cyr-chrome',
    '[attr.role]': 'showImage() ? null : "img"',
    '[attr.aria-label]': 'showImage() ? null : (ariaLabel() || alt() || null)',
    '[attr.aria-hidden]': '!showImage() && !ariaLabel() && !alt() ? "true" : null',
  },
})
export class CyrAvatarComponent {
  readonly src = input('');
  readonly alt = input('');
  readonly initials = input('');
  readonly icon = input<string | undefined>(undefined);
  readonly size = input<CyrAvatarSize>('md');
  readonly shape = input<CyrAvatarShape>('circle');
  readonly background = input<string | undefined>(undefined);
  readonly color = input<string | undefined>(undefined);
  /** Accessible name when there is no image, such as the full name behind the initials. */
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Whether the image could not be loaded; a new `src` gets a new chance. */
  readonly failed = linkedSignal({ source: () => this.src(), computation: () => false });
  readonly showImage = computed(() => this.src().length > 0 && !this.failed());
  protected readonly iconSizeClass = computed(() => iconSize[this.size()]);
  protected readonly classes = computed(() =>
    cn(
      'inline-flex shrink-0 select-none items-center justify-center overflow-hidden bg-muted font-theme font-semibold text-foreground',
      sizeClass[this.size()],
      this.shape() === 'circle' ? 'rounded-full' : 'rounded-md',
    ),
  );
}

/** Stacks avatars with an overlap. */
@Component({
  selector: 'cyr-avatar-group',
  template: `<ng-content />`,
  host: {
    class: 'cyr-chrome flex items-center -space-x-2 [&>cyr-avatar>span]:ring-2 [&>cyr-avatar>span]:ring-background',
    role: 'group',
  },
})
export class CyrAvatarGroupComponent {}
