import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { CyrScrollTopComponent, CyrToastComponent } from '@cyrvane/ui';
import { ColorSchemeService } from './core/theme/color-scheme.service';
import { ThemeConfigService } from './core/theme/theme-config.service';

@Component({
  imports: [RouterOutlet, CyrScrollTopComponent, CyrToastComponent],
  selector: 'app-root',
  template: `
    <router-outlet />
    <!-- Block previews show only the block: its own fixed bars must not sit under the button. -->
    @if (!blockView()) {
      <cyr-scroll-top />
    }
    <cyr-toast />
  `,
})
export class App {
  private readonly router = inject(Router);
  protected readonly blockView = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => /^\/(blocks\/view\/|theme\/preview)/.test(this.router.url)),
    ),
    { initialValue: false },
  );

  constructor() {
    inject(ColorSchemeService);
    inject(ThemeConfigService);
  }
}
