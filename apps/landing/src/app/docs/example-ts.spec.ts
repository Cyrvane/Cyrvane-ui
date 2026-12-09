import { buildExampleTs } from './example-ts';

describe('buildExampleTs', () => {
  it('arma el componente con imports, datos y valores enlazados', () => {
    const ts = buildExampleTs({
      slug: 'cascade-select',
      exampleId: 'template',
      html: `<cyr-cascade-select [(value)]="city" [options]="countries">
  <ng-template #option let-option>
    <span [cyrCountryFlag]="option.code"></span>
  </ng-template>
</cyr-cascade-select>`,
    });
    expect(ts).toContain(`import { Component, signal } from '@angular/core';`);
    expect(ts).toContain('CyrCascadeSelectComponent');
    expect(ts).toContain('CyrCountryFlagDirective');
    expect(ts).toContain('readonly city = signal<string | null>(null);');
    // `countries` in cascade uses the demo's nested data
    expect(ts).toContain('readonly countries = [');
    expect(ts).toContain('Valparaíso');
    expect(ts).not.toContain('readonly option');
    expect(ts).toContain('export class CascadeSelectTemplateDemo');
  });

  it('respeta un TypeScript completo propio y suma el cuerpo parcial a la clase', () => {
    const full = `import { Component } from '@angular/core';\nexport class X {}`;
    expect(buildExampleTs({ slug: 'button', exampleId: 'a', html: '<cyr-button />', usageTs: full })).toBe(full);

    const partial = buildExampleTs({
      slug: 'button',
      exampleId: 'loading',
      html: `<cyr-button [loading]="buttonLoading()" (pressed)="loadButton()" />`,
      usageTs: `readonly buttonLoading = signal(false);\n\nloadButton(): void {}`,
    });
    expect(partial).toContain(`import { Component, signal } from '@angular/core';`);
    expect(partial.match(/buttonLoading =/g)?.length).toBe(1);
    // a single declaration (the other occurrence is the template's)
    expect(partial.match(/loadButton\(\): void/g)?.length).toBe(1);
  });

  it('importa computed cuando el ejemplo lo usa', () => {
    const ts = buildExampleTs({
      slug: 'checkbox',
      exampleId: 'indeterminate',
      html: `<cyr-checkbox [value]="all()" />`,
      usageTs: `readonly items = signal<string[]>([]);
readonly all = computed(() => this.items().length > 0);`,
    });
    expect(ts).toContain(`import { Component, computed, signal } from '@angular/core';`);
  });
});
