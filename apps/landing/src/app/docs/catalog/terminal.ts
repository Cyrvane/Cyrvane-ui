import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'terminal',
  name: 'Terminal',
  category: 'display',
  descriptionKey: 'components.terminal.description',
  importStatement: `import { CyrTerminalComponent } from '@cyrvane/ui';`,
  selector: 'cyr-terminal',
  usageHtml: `<cyr-terminal [commands]="commands" />`,
  api: [
    { name: 'welcome', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.terminal.api.welcome' },
    { name: 'prompt', type: `string`, defaultValue: `'$'`, descriptionKey: 'components.terminal.api.prompt' },
    { name: 'commands', type: `Record<string, string | ((args: readonly string[]) => CyrTerminalResult)>`, defaultValue: `{}`, descriptionKey: 'components.terminal.api.commands' },
    { name: 'handler', type: `CyrTerminalHandler | undefined`, defaultValue: `undefined`, descriptionKey: 'components.terminal.api.handler' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.terminal.api.ariaLabel' },
  ],
  emitters: [
    { name: 'command', parameters: 'CyrTerminalCommandEvent', descriptionKey: 'components.terminal.emitters.command' },
  ],
  methods: [
    { name: 'print', parameters: `text: string, kind?: 'command' | 'output' | 'error'`, descriptionKey: 'components.terminal.methods.print' },
    { name: 'clear', parameters: '', descriptionKey: 'components.terminal.methods.clear' },
    { name: 'run', parameters: 'text: string', descriptionKey: 'components.terminal.methods.run' },
    { name: 'focusInput', parameters: '', descriptionKey: 'components.terminal.methods.focusInput' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.terminal.examples.basic.title',
      descriptionKey: 'components.terminal.examples.basic.description',
      usageHtml: `<cyr-terminal welcome="Type help to see the commands." [commands]="terminalCommands" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
    {
      id: 'prompt',
      titleKey: 'components.terminal.examples.prompt.title',
      descriptionKey: 'components.terminal.examples.prompt.description',
      usageHtml: `<cyr-terminal prompt="garden ~ %" welcome="A custom prompt." [commands]="terminalCommands" class="w-full max-w-2xl" />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.terminal.accessibility.screenReader',
    snippet: `<cyr-terminal ariaLabel="Console" [commands]="commands" />`,
    keyboard: [
      { key: 'Enter', descriptionKey: 'components.terminal.accessibility.enter' },
      { key: 'ArrowUp / ArrowDown', descriptionKey: 'components.terminal.accessibility.history' },
      { key: 'Ctrl + L', descriptionKey: 'components.terminal.accessibility.clear' },
    ],
    buttonKeyboard: [],
  },
};
