import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrTextEditorComponent, CyrTooltipDirective } from '@cyrvane/ui';
import { isSafeEditorUrl } from '../../../../packages/ui/src/text-editor/text-editor-html';
import { cyrEscapeCsvFormula } from '../../../../packages/ui/src/utils/csv';
import { cyrIsSafeUrl } from '../../../../packages/ui/src/utils/url';
import { CyrColor } from '../../../../packages/ui/src/color/cyr-color';
import { cyrTryParseMath } from '../../../../packages/ui/src/math-expression/math-expression';

describe('security', () => {
  describe('text editor links', () => {
    it('rejects script URLs hidden with whitespace or control characters', () => {
      expect(isSafeEditorUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeEditorUrl('java\tscript:alert(1)')).toBe(false);
      expect(isSafeEditorUrl('java\nscript:alert(1)')).toBe(false);
      expect(isSafeEditorUrl(' \u0001javascript:alert(1)')).toBe(false);
      expect(isSafeEditorUrl('JaVaScRiPt:alert(1)')).toBe(false);
      expect(isSafeEditorUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    });

    it('accepts web, mail, phone and relative links', () => {
      for (const url of ['https://example.com', 'http://example.com', 'mailto:a@b.c', 'tel:+123', '/docs', '#top', 'page.html']) {
        expect(isSafeEditorUrl(url)).toBe(true);
      }
    });

    it('drops a disguised script link from the value', async () => {
      @Component({
        imports: [CyrTextEditorComponent],
        template: `<cyr-text-editor [(value)]="content" label="Content" />`,
      })
      class Host {
        readonly content = signal('<p><a href="java&#9;script:alert(1)">x</a></p>');
      }
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      await fixture.whenStable();
      const link = (fixture.nativeElement as HTMLElement).querySelector('[contenteditable] a');
      expect(link?.hasAttribute('href') ?? false).toBe(false);
    });
  });

  describe('addresses opened from code', () => {
    it('refuses the ones that run a script, however they are written', () => {
      for (const url of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\tscript:alert(1)', ' \u0001javascript:alert(1)', 'vbscript:x', 'data:text/html,<script>alert(1)</script>']) {
        expect(cyrIsSafeUrl(url)).toBe(false);
      }
    });

    it('accepts web, mail and relative addresses', () => {
      for (const url of ['https://example.com', 'mailto:a@b.c', '/docs', '#top', 'page.html', '//example.com/x']) {
        expect(cyrIsSafeUrl(url)).toBe(true);
      }
    });
  });

  describe('CSV export', () => {
    it('marks as text what a spreadsheet program would run as a formula', () => {
      expect(cyrEscapeCsvFormula('=HYPERLINK("https://example.com")')).toBe(`'=HYPERLINK("https://example.com")`);
      expect(cyrEscapeCsvFormula('@SUM(1)')).toBe("'@SUM(1)");
      expect(cyrEscapeCsvFormula('+1+cmd')).toBe("'+1+cmd");
      expect(cyrEscapeCsvFormula('-2+3')).toBe("'-2+3");
      expect(cyrEscapeCsvFormula('\t=1')).toBe("'\t=1");
    });

    it('leaves plain texts and signed numbers as they are', () => {
      for (const text of ['Ada', '', '-5', '+1,234.50', '-$5.00', '-5 %', '1=2']) {
        expect(cyrEscapeCsvFormula(text)).toBe(text);
      }
    });
  });

  describe('names every object has', () => {
    it('are unknown names in a math expression, not an error that stops the page', () => {
      for (const source of ['constructor(1)', 'toString(x)', 'hasOwnProperty(2)']) {
        expect(() => cyrTryParseMath(source)).not.toThrow();
        expect(cyrTryParseMath(source).expression).toBeNull();
      }
      expect(cyrTryParseMath('sin(x)', ['x']).error).toBeNull();
    });
  });

  describe('colors typed by the user', () => {
    it('refuses a hex text that is not a color and caps the channels', () => {
      expect(new CyrColor().applyFormatted('#zzz')).toBe(false);
      expect(new CyrColor().applyFormatted('#12345')).toBe(false);
      const color = new CyrColor();
      expect(color.applyFormatted('rgb(300, 0, 0)')).toBe(true);
      expect(color.toHex()).toBe('#ff0000');
      expect(color.applyFormatted('#0f08')).toBe(true);
      expect(color.toHex(true)).toBe('#00ff0088');
    });
  });

  describe('tooltip with HTML content', () => {
    it('keeps the markup but removes scripts and handlers', async () => {
      @Component({
        imports: [CyrTooltipDirective],
        template: `<button type="button" [cyrTooltip]="html" [tooltipEscape]="false">Info</button>`,
      })
      class Host {
        readonly html = '<b>Bold</b><img src="x" onerror="alert(1)"><script>alert(2)</script>';
      }
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
      button.dispatchEvent(new Event('mouseenter'));
      button.dispatchEvent(new Event('focus'));
      await new Promise((resolve) => setTimeout(resolve, 400));
      fixture.detectChanges();
      const popup = document.body.querySelector('[role="tooltip"]');
      expect(popup).not.toBeNull();
      const markup = popup!.innerHTML;
      expect(markup).toContain('<b>Bold</b>');
      expect(markup).not.toContain('onerror');
      expect(markup).not.toContain('<script');
    });
  });
});
