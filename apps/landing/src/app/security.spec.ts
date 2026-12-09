import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrTextEditorComponent, CyrTooltipDirective } from '@cyrvane/ui';
import { isSafeEditorUrl } from '../../../../packages/ui/src/text-editor/text-editor-html';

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
