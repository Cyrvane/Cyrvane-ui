import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { CyrConfig } from '../utils/config';
import { cyrVariants, type CyrVariantProps } from '../utils/variants';
import { CyrBuiltinIconComponent } from '../icon/builtin-icon.component';
import { cn } from '../utils/cn';
import {
  type ButtonBadgeSeverity,
  type ButtonIconPosition,
  type ButtonIconTemplateContext,
  type ButtonLoadingIconTemplateContext,
  type ButtonProps,
  type ButtonSeverity,
  type ButtonSize,
  type ButtonVariant,
} from './button.models';
import { optionalBooleanAttribute } from '../utils/form-field';

export const buttonVariants = cyrVariants(
  'cursor-pointer select-none inline-flex items-center justify-center gap-ui-2 whitespace-nowrap rounded-md font-theme text-ui font-ui tracking-ui transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70',
        outline:
          'border border-border bg-background hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground',
        ghost: 'hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground',
        destructive: 'bg-destructive-solid text-destructive-foreground hover:bg-destructive-solid/90 active:bg-destructive-solid/80',
        link: 'text-primary underline-offset-4 hover:underline active:opacity-80',
      },
      size: {
        sm: 'h-ui-control-sm px-ui-3 text-ui-xs',
        md: 'h-ui-control-md px-ui-4',
        lg: 'h-ui-control-lg px-ui-6',
        icon: 'size-ui-control-md p-0',
      },
    },
  },
);

export type CyrButtonVariant = NonNullable<CyrVariantProps<typeof buttonVariants>['variant']>;
export type CyrButtonSize = NonNullable<CyrVariantProps<typeof buttonVariants>['size']>;

type ResolvedVisualMode = 'solid' | 'outline' | 'ghost' | 'link';

const solidSeverityClasses: Record<ButtonSeverity, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70',
  danger: 'bg-destructive-solid text-destructive-foreground hover:bg-destructive-solid/90 active:bg-destructive-solid/80',
  destructive: 'bg-destructive-solid text-destructive-foreground hover:bg-destructive-solid/90 active:bg-destructive-solid/80',
  success: 'bg-green-700 text-white hover:bg-green-700/90 active:bg-green-700/80',
  info: 'bg-blue-600 text-white hover:bg-blue-600/90 active:bg-blue-600/80',
  warn: 'bg-amber-500 text-amber-950 hover:bg-amber-500/90 active:bg-amber-500/80 dark:bg-amber-400 dark:text-amber-950 dark:hover:bg-amber-400/90 dark:active:bg-amber-400/80',
  help: 'bg-violet-600 text-white hover:bg-violet-600/90 active:bg-violet-600/80',
  contrast: 'bg-foreground text-background hover:bg-foreground/90 active:bg-foreground/80',
};

const outlineSeverityClasses: Record<ButtonSeverity, string> = {
  primary: 'border border-primary bg-background text-primary hover:bg-primary/10 active:bg-primary/20',
  secondary:
    'border border-border bg-background text-secondary-foreground hover:bg-secondary/60 active:bg-foreground/10',
  danger: 'border border-destructive bg-background text-destructive hover:bg-destructive/10 active:bg-destructive/20',
  destructive:
    'border border-destructive bg-background text-destructive hover:bg-destructive/10 active:bg-destructive/20',
  success:
    'border border-green-600 bg-background text-green-700 hover:bg-green-500/10 active:bg-green-500/20 dark:border-green-400 dark:text-green-300',
  info: 'border border-blue-600 bg-background text-blue-700 hover:bg-blue-500/10 active:bg-blue-500/20 dark:border-blue-400 dark:text-blue-300',
  warn: 'border border-amber-500 bg-background text-amber-700 hover:bg-amber-500/10 active:bg-amber-500/20 dark:border-amber-400 dark:text-amber-300',
  help: 'border border-violet-600 bg-background text-violet-700 hover:bg-violet-500/10 active:bg-violet-500/20 dark:border-violet-400 dark:text-violet-300',
  contrast: 'border border-foreground bg-background text-foreground hover:bg-foreground/10 active:bg-foreground/20',
};

const ghostSeverityClasses: Record<ButtonSeverity, string> = {
  primary: 'text-primary hover:bg-primary/10 active:bg-primary/20',
  secondary: 'text-secondary-foreground hover:bg-secondary/60 active:bg-foreground/10',
  danger: 'text-destructive hover:bg-destructive/10 active:bg-destructive/20',
  destructive: 'text-destructive hover:bg-destructive/10 active:bg-destructive/20',
  success: 'text-green-700 hover:bg-green-500/10 active:bg-green-500/20 dark:text-green-300',
  info: 'text-blue-700 hover:bg-blue-500/10 active:bg-blue-500/20 dark:text-blue-300',
  warn: 'text-amber-700 hover:bg-amber-500/10 active:bg-amber-500/20 dark:text-amber-300',
  help: 'text-violet-700 hover:bg-violet-500/10 active:bg-violet-500/20 dark:text-violet-300',
  contrast: 'text-foreground hover:bg-foreground/10 active:bg-foreground/20',
};

const badgeSeverityClasses: Record<ButtonBadgeSeverity, string> = {
  secondary: 'bg-secondary text-secondary-foreground',
  info: 'bg-blue-600 text-white',
  success: 'bg-green-700 text-white',
  warn: 'bg-amber-400 text-amber-950',
  danger: 'bg-destructive-solid text-destructive-foreground',
  contrast: 'bg-foreground text-background',
};

@Component({
  selector: 'cyr-button',
  exportAs: 'cyrButton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyrBuiltinIconComponent],
  host: {
    class: 'cyr-chrome',
    '[class.inline-flex]': '!resolvedFluid()',
    '[class.flex]': 'resolvedFluid()',
    '[class.w-full]': 'resolvedFluid()',
  },
  template: `
    <button
      data-cyr-ripple="button"
      #buttonEl
      [attr.type]="resolvedType()"
      [disabled]="isDisabled()"
      [attr.tabindex]="resolvedTabindex()"
      [attr.aria-label]="resolvedAriaLabel()"
      [attr.aria-busy]="ariaBusyAttr()"
      [attr.aria-haspopup]="ariaHaspopup() ?? null"
      [attr.aria-expanded]="ariaExpanded() ?? null"
      [attr.aria-pressed]="ariaPressed() ?? null"
      [attr.aria-controls]="ariaControls() ?? null"
      [attr.autofocus]="autofocusAttr()"
      [class]="classes()"
      (click)="handleClick($event)"
      (focus)="handleFocus($event)"
      (blur)="handleBlur($event)"
    >
      @if (contentTemplate(); as customContent) {
        <ng-container *ngTemplateOutlet="customContent" />
      } @else {
        @if (iconLeading()) {
          @if (resolvedLoading()) {
            @if (loadingIconTemplate(); as loadTpl) {
              <ng-container *ngTemplateOutlet="loadTpl; context: loadingIconContext()" />
            } @else {
              <cyr-builtin-icon [icon]="resolvedLoadingIcon()" fallback="spinner" spin />
            }
          } @else if (iconTemplate(); as icnTpl) {
            <ng-container *ngTemplateOutlet="icnTpl; context: iconContext()" />
          } @else if (resolvedIcon(); as icn) {
            <cyr-builtin-icon [icon]="icn" />
          }
        }

        @if (resolvedLabel(); as textLabel) {
          <span>{{ textLabel }}</span>
        }
        <ng-content />

        @if (!iconLeading()) {
          @if (resolvedLoading()) {
            @if (loadingIconTemplate(); as loadTplAfter) {
              <ng-container *ngTemplateOutlet="loadTplAfter; context: loadingIconContext()" />
            } @else {
              <cyr-builtin-icon [icon]="resolvedLoadingIcon()" fallback="spinner" spin />
            }
          } @else if (iconTemplate(); as icnTplAfter) {
            <ng-container *ngTemplateOutlet="icnTplAfter; context: iconContext()" />
          } @else if (resolvedIcon(); as icnAfter) {
            <cyr-builtin-icon [icon]="icnAfter" />
          }
        }

        @if (resolvedBadge(); as badgeText) {
          @if (badgeText.length > 0) {
            <span [class]="badgeClasses()">
              <!-- Trims the line height to the height of the digits to truly center them. -->
              <span class="[text-box:trim-both_cap_alphabetic]">{{ badgeText }}</span>
            </span>
          }
        }
      }
    </button>
  `,
})
export class CyrButtonComponent implements AfterViewInit {
  readonly type = input<string | undefined>(undefined);
  readonly badge = input<string | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly raised = input(false, { transform: booleanAttribute });
  readonly rounded = input(false, { transform: booleanAttribute });
  readonly text = input(false, { transform: booleanAttribute });
  readonly plain = input(false, { transform: booleanAttribute });
  readonly outlined = input(false, { transform: booleanAttribute });
  readonly link = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | undefined>(undefined);
  readonly size = input<ButtonSize | undefined>(undefined);
  private readonly cyrConfig = inject(CyrConfig);
  readonly variant = input<ButtonVariant | undefined>(undefined);
  readonly badgeSeverity = input<ButtonBadgeSeverity | null | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Tells that the button opens a menu, a dialog or another popup, for example `'menu'`. */
  readonly ariaHaspopup = input<'menu' | 'dialog' | 'listbox' | 'tree' | 'grid' | boolean | undefined>(undefined);
  /** Whether the popup or section that the button controls is open. */
  readonly ariaExpanded = input<boolean | undefined>(undefined);
  /** Makes the button a toggle and tells whether it is on. */
  readonly ariaPressed = input<boolean | 'mixed' | undefined>(undefined);
  /** id of the element that the button controls. */
  readonly ariaControls = input<string | undefined>(undefined);
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly iconPos = input<ButtonIconPosition | undefined>(undefined);
  readonly icon = input<string | undefined>(undefined);
  readonly label = input<string | undefined>(undefined);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingIcon = input<string | undefined>(undefined);
  readonly severity = input<ButtonSeverity | null | undefined>(undefined);
  readonly buttonProps = input<ButtonProps | undefined>(undefined);
  readonly fluid = input<boolean | undefined, unknown>(undefined, { transform: optionalBooleanAttribute });
  readonly iconOnly = input<boolean | undefined>(undefined);
  readonly buttonClass = input('');

  readonly pressed = output<MouseEvent>();
  readonly onClick = output<MouseEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly contentTemplate = contentChild<TemplateRef<void>>('content');
  readonly loadingIconTemplate =
    contentChild<TemplateRef<ButtonLoadingIconTemplateContext>>('loadingicon');
  readonly iconTemplate = contentChild<TemplateRef<ButtonIconTemplateContext>>('icon');

  private readonly buttonElement = viewChild<ElementRef<HTMLButtonElement>>('buttonEl');
  private readonly platformId = inject(PLATFORM_ID);

  readonly resolvedType = computed<string>(() => {
    const direct = this.type();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.type !== undefined) {
      return props.type;
    }
    return 'button';
  });

  readonly resolvedLabel = computed<string | undefined>(() => {
    const direct = this.label();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined) {
      return props.label;
    }
    return undefined;
  });

  readonly resolvedIcon = computed<string | undefined>(() => {
    const direct = this.icon();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined) {
      return props.icon;
    }
    return undefined;
  });

  readonly resolvedIconPos = computed<ButtonIconPosition>(() => {
    const direct = this.iconPos();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.iconPos !== undefined) {
      return props.iconPos;
    }
    return 'left';
  });

  readonly iconLeading = computed(() => {
    const pos = this.resolvedIconPos();
    return pos === 'left' || pos === 'top';
  });

  readonly resolvedBadge = computed<string | undefined>(() => {
    const direct = this.badge();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined) {
      return props.badge;
    }
    return undefined;
  });

  readonly resolvedBadgeSeverity = computed<ButtonBadgeSeverity>(() => {
    const direct = this.badgeSeverity();
    if (direct !== undefined && direct !== null) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.badgeSeverity !== undefined && props.badgeSeverity !== null) {
      return props.badgeSeverity;
    }
    return 'secondary';
  });

  readonly resolvedLoading = computed(() => {
    if (this.loading()) {
      return true;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.loading !== undefined) {
      return props.loading;
    }
    return false;
  });

  readonly resolvedLoadingIcon = computed<string | undefined>(() => {
    const direct = this.loadingIcon();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined) {
      return props.loadingIcon;
    }
    return undefined;
  });

  readonly isDisabled = computed(() => {
    if (this.disabled() || this.resolvedLoading()) {
      return true;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.disabled !== undefined) {
      return props.disabled;
    }
    return false;
  });

  readonly resolvedTabindex = computed<number | null>(() => {
    const direct = this.tabindex();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.tabindex !== undefined) {
      return props.tabindex;
    }
    return null;
  });

  /**
   * Name for assistive technology. Visible text names the button on its own; an explicit name, or
   * the label when a custom template replaces the text, also carries the badge so it is not lost.
   */
  readonly resolvedAriaLabel = computed<string | null>(() => {
    const explicit = this.ariaLabel() ?? this.buttonProps()?.ariaLabel;
    const name = explicit ?? (this.contentTemplate() ? this.resolvedLabel() : undefined);
    if (name === undefined) {
      return null;
    }
    const badge = this.resolvedBadge();
    return badge && !name.includes(badge) ? `${name}, ${badge}` : name;
  });

  readonly resolvedAutofocus = computed(() => {
    if (this.autofocus()) {
      return true;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.autofocus !== undefined) {
      return props.autofocus;
    }
    return false;
  });

  readonly autofocusAttr = computed<string | null>(() => {
    if (this.resolvedAutofocus()) {
      return '';
    }
    return null;
  });

  readonly ariaBusyAttr = computed<boolean | null>(() => {
    if (this.resolvedLoading()) {
      return true;
    }
    return null;
  });

  readonly resolvedRaised = computed(() => {
    if (this.raised()) {
      return true;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.raised !== undefined) {
      return props.raised;
    }
    return false;
  });

  readonly resolvedRounded = computed(() => {
    if (this.rounded()) {
      return true;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.rounded !== undefined) {
      return props.rounded;
    }
    return false;
  });

  readonly resolvedPlain = computed(() => {
    if (this.plain()) {
      return true;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.plain !== undefined) {
      return props.plain;
    }
    return false;
  });

  readonly resolvedFluid = computed(() => {
    const direct = this.fluid();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.fluid !== undefined) {
      return props.fluid;
    }
    return false;
  });

  readonly resolvedSize = computed<CyrButtonSize>(() => {
    const raw = this.rawSize();
    if (raw === 'small' || raw === 'sm') {
      return 'sm';
    }
    if (raw === 'large' || raw === 'lg') {
      return 'lg';
    }
    if (raw === 'icon') {
      return 'icon';
    }
    return 'md';
  });

  readonly resolvedIconOnly = computed(() => {
    const direct = this.iconOnly();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.iconOnly !== undefined) {
      return props.iconOnly;
    }
    if (this.rawSize() === 'icon') {
      return true;
    }
    const hasIcon = this.resolvedIcon() !== undefined || this.iconTemplate() !== undefined;
    if (!hasIcon) {
      return false;
    }
    const hasLabel = this.resolvedLabel() !== undefined;
    const hasBadge = this.resolvedBadge() !== undefined;
    const hasCustomContent = this.contentTemplate() !== undefined;
    return !hasLabel && !hasBadge && !hasCustomContent;
  });

  readonly iconContext = computed<ButtonIconTemplateContext>(() => ({
    class: 'size-4 shrink-0',
  }));

  readonly loadingIconContext = computed<ButtonLoadingIconTemplateContext>(() => ({
    class: 'size-4 shrink-0 animate-spin',
  }));

  readonly badgeClasses = computed(() =>
    cn(
      'inline-flex min-w-4 h-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-semibold tracking-normal tabular-nums',
      badgeSeverityClasses[this.resolvedBadgeSeverity()],
    ),
  );

  readonly classes = computed(() => {
    const visualClasses = this.computeVisualClasses();
    const sizeClasses = this.computeSizeClasses();
    const pos = this.resolvedIconPos();
    let verticalClass = '';
    if (pos === 'top' || pos === 'bottom') {
      verticalClass = 'flex-col h-auto py-ui-2';
    }
    let elevationClass = '';
    if (this.resolvedRaised()) {
      elevationClass = 'shadow-md';
    } else if (this.resolveVisualMode() === 'outline') {
      elevationClass = 'shadow-field';
    }
    let radiusClass = '';
    if (this.resolvedRounded()) {
      radiusClass = 'rounded-full';
    }
    let fluidClass = '';
    if (this.resolvedFluid()) {
      fluidClass = 'w-full';
    }
    let propsClass = '';
    const props = this.buttonProps();
    if (props !== undefined && props.buttonClass !== undefined) {
      propsClass = props.buttonClass;
    }
    return cn(
      'cursor-pointer select-none inline-flex items-center justify-center gap-ui-2 whitespace-nowrap rounded-md font-theme text-ui font-ui tracking-ui transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
      visualClasses,
      sizeClasses,
      verticalClass,
      elevationClass,
      radiusClass,
      fluidClass,
      propsClass,
      this.buttonClass(),
    );
  });

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.resolvedAutofocus()) {
      this.focus();
    }
  }

  focus(): void {
    const button = this.buttonElement();
    if (button === undefined) {
      return;
    }
    button.nativeElement.focus();
  }

  handleClick(event: MouseEvent): void {
    if (this.isDisabled()) {
      event.preventDefault();
      return;
    }
    this.pressed.emit(event);
    this.onClick.emit(event);
  }

  handleFocus(event: FocusEvent): void {
    this.onFocus.emit(event);
  }

  handleBlur(event: FocusEvent): void {
    this.onBlur.emit(event);
  }

  private rawSize(): ButtonSize | undefined {
    const direct = this.size();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.size !== undefined) {
      return props.size;
    }
    return this.cyrConfig.size();
  }

  private rawVariant(): ButtonVariant | undefined {
    const direct = this.variant();
    if (direct !== undefined) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined) {
      return props.variant;
    }
    return undefined;
  }

  private resolvedSeverity(): ButtonSeverity | undefined {
    const direct = this.severity();
    if (direct !== undefined && direct !== null) {
      return direct;
    }
    const props = this.buttonProps();
    if (props !== undefined && props.severity !== undefined && props.severity !== null) {
      return props.severity;
    }
    return undefined;
  }

  private resolveVisualMode(): ResolvedVisualMode {
    const variant = this.rawVariant();
    const props = this.buttonProps();
    const isLink =
      this.link() || variant === 'link' || (props !== undefined && props.link === true);
    if (isLink) {
      return 'link';
    }
    const isOutline =
      this.outlined() ||
      variant === 'outline' ||
      variant === 'outlined' ||
      (props !== undefined && props.outlined === true);
    if (isOutline) {
      return 'outline';
    }
    const isText =
      this.text() ||
      variant === 'ghost' ||
      variant === 'text' ||
      (props !== undefined && props.text === true);
    if (isText) {
      return 'ghost';
    }
    return 'solid';
  }

  private computeVisualClasses(): string {
    const mode = this.resolveVisualMode();
    if (mode === 'link') {
      return 'text-primary underline-offset-4 hover:underline active:opacity-80';
    }
    if (this.resolvedPlain()) {
      if (mode === 'outline') {
        return 'border border-border bg-transparent text-foreground hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground';
      }
      return 'bg-transparent text-muted-foreground hover:bg-accent active:bg-foreground/10 hover:text-foreground';
    }
    const sev = this.resolvedSeverity();
    if (sev !== undefined) {
      if (mode === 'outline') {
        return outlineSeverityClasses[sev];
      }
      if (mode === 'ghost') {
        return ghostSeverityClasses[sev];
      }
      return solidSeverityClasses[sev];
    }
    const variant = this.rawVariant();
    if (variant === 'secondary') {
      return solidSeverityClasses.secondary;
    }
    if (variant === 'destructive') {
      return solidSeverityClasses.destructive;
    }
    if (mode === 'outline') {
      return 'border border-border bg-background hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground';
    }
    if (mode === 'ghost') {
      return 'hover:bg-accent active:bg-foreground/10 hover:text-accent-foreground';
    }
    return solidSeverityClasses.primary;
  }

  private computeSizeClasses(): string {
    const resolved = this.resolvedSize();
    if (this.resolvedIconOnly()) {
      if (resolved === 'sm') {
        return 'size-ui-control-sm p-0';
      }
      if (resolved === 'lg') {
        return 'size-ui-control-lg p-0';
      }
      return 'size-ui-control-md p-0';
    }
    if (resolved === 'sm') {
      return 'h-ui-control-sm px-ui-3 text-ui-xs';
    }
    if (resolved === 'lg') {
      return 'h-ui-control-lg px-ui-6';
    }
    return 'h-ui-control-md px-ui-4';
  }
}
