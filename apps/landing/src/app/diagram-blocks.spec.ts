import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';
import { AutomationStudioBlock } from '@cyrvane/blocks/automation-studio/automation-studio.block';
import { DataModelerBlock } from '@cyrvane/blocks/data-modeler/data-modeler.block';
import { FlowchartBuilderBlock } from '@cyrvane/blocks/flowchart-builder/flowchart-builder.block';
import { SystemArchitectureBlock } from '@cyrvane/blocks/system-architecture/system-architecture.block';
import { BLOCK_SOURCES } from './docs/blocks/block-index';

describe('diagram blocks', () => {
  async function render<T>(type: Type<T>) {
    await TestBed.configureTestingModule({
      imports: [type],
      providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const button = (text: string) => [...root.querySelectorAll('button')].find((item) => item.textContent?.trim() === text || item.getAttribute('aria-label') === text)!;
    const footer = () => root.querySelector('footer')!.textContent!.replace(/\s+/g, ' ').trim();
    return { fixture, root, button, footer };
  }

  it('traces a journey and adds a step after the selected one in Automation Studio', async () => {
    const { fixture, root, button, footer } = await render(AutomationStudioBlock);
    expect(root.querySelectorAll('[data-node-id]').length).toBe(6);
    button('Urgent ticket').click();
    fixture.detectChanges();
    expect(button('Urgent ticket').getAttribute('aria-pressed')).toBe('true');
    button('Add step').click();
    fixture.detectChanges();
    expect(footer()).toContain('7 steps · 5 connections');
    expect((root.querySelector('#automation-name') as HTMLInputElement).value).toBe('New action');
    button('Reset the automation').click();
    fixture.detectChanges();
    expect(footer()).toContain('6 steps · 5 connections');
  });

  it('draws the tables with their columns and adds a table in Data Modeler', async () => {
    const { fixture, root, button, footer } = await render(DataModelerBlock);
    expect(root.querySelector('[data-node-id="appointments"]')!.textContent).toContain('doctor_id');
    button('Add table').click();
    fixture.detectChanges();
    expect(footer()).toContain('7 tables · 5 relationships');
  });

  it('adds shapes from the palette in Flowchart Builder', async () => {
    const { fixture, button, footer } = await render(FlowchartBuilderBlock);
    button('Add Decision').click();
    fixture.detectChanges();
    expect(footer()).toContain('7 shapes · 6 connections');
  });

  it('lists what a service needs and what uses it in System Architecture', async () => {
    const { fixture, root } = await render(SystemArchitectureBlock);
    const find = root.querySelector<HTMLSelectElement>('#architecture-find')!;
    find.value = 'stock';
    find.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const details = root.querySelector('aside')!.textContent!;
    expect(details).toContain('Stock ledger');
    expect(details).toContain('Inventory');
    expect(details).toContain('Reports');
  });

  it('shows the current code of every block', async () => {
    for (const slug of ['automation-studio', 'data-modeler', 'flowchart-builder', 'system-architecture']) {
      const files = await BLOCK_SOURCES[slug]();
      expect(files[`${slug}.block.ts`]).toContain('@Component');
    }
  });
});
