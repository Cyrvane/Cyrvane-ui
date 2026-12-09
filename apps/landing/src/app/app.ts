import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CyrScrollTopComponent, CyrToastComponent } from '@cyrvane/ui';
import { ColorSchemeService } from './core/theme/color-scheme.service';
import { ThemeConfigService } from './core/theme/theme-config.service';

@Component({
  imports: [RouterOutlet, CyrScrollTopComponent, CyrToastComponent],
  selector: 'app-root',
  template: `
    <router-outlet />
    <cyr-scroll-top />
    <cyr-toast />
  `,
})
export class App {
  constructor() {
    inject(ColorSchemeService);
    inject(ThemeConfigService);
  }
}
