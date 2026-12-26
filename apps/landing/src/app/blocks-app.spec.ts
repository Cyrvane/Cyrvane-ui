import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CYR_TEXTS_EN, provideCyrvaneUi } from '@cyrvane/ui';
import { AiChatBlock } from '@cyrvane/blocks/ai-chat/ai-chat.block';
import { ApprovalsBlock } from '@cyrvane/blocks/approvals/approvals.block';
import { AvailabilityBlock } from '@cyrvane/blocks/availability/availability.block';
import { CalendarWeekBlock } from '@cyrvane/blocks/calendar-week/calendar-week.block';
import { DataModelerBlock } from '@cyrvane/blocks/data-modeler/data-modeler.block';
import { KanbanTasksBlock } from '@cyrvane/blocks/kanban-tasks/kanban-tasks.block';
import { PasskeySetupBlock } from '@cyrvane/blocks/passkey-setup/passkey-setup.block';
import { SettingsApiBlock } from '@cyrvane/blocks/settings-api/settings-api.block';
import { SettingsBillingBlock } from '@cyrvane/blocks/settings-billing/settings-billing.block';
import { SettingsSecurityBlock } from '@cyrvane/blocks/settings-security/settings-security.block';
import { SettingsTeamBlock } from '@cyrvane/blocks/settings-team/settings-team.block';
import { SupportInboxBlock } from '@cyrvane/blocks/support-inbox/support-inbox.block';
import { VerifyEmailBlock } from '@cyrvane/blocks/verify-email/verify-email.block';

// jsdom opens no modal dialogs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
  Element.prototype.scrollTo ??= () => undefined;
});

afterEach(() => vi.useRealTimers());

async function render<T>(type: Type<T>, now?: Date) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  if (now) vi.setSystemTime(now);
  await TestBed.configureTestingModule({
    imports: [type],
    providers: [provideCyrvaneUi({ texts: CYR_TEXTS_EN, locale: 'en' })],
  }).compileComponents();
  const fixture = TestBed.createComponent(type);
  const root = fixture.nativeElement as HTMLElement;
  /** Lets the time go by, with what it starts, and draws the result. */
  const pass = async (ms = 0) => {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
  };
  await pass();
  const buttons = (text: string, inside: ParentNode = root) =>
    [...inside.querySelectorAll('button')].filter((item) => item.textContent?.trim() === text || item.getAttribute('aria-label') === text);
  const press = async (text: string, inside: ParentNode = root) => {
    buttons(text, inside)[0].click();
    await pass();
  };
  /** The confirmation on the screen: its title and its text, and how to answer it. */
  const question = () => root.querySelector('[role=alertdialog][open]');
  const answer = (label: string) => press(label, question()!);
  return { fixture, block: fixture.componentInstance, root, pass, buttons, press, question, answer };
}

describe('AI chat block', () => {
  const EU = 'What are the new card payment rules in the EU this year?';
  const PLANS = 'Compare our three plans for a team of 25 people';

  async function chat() {
    const view = await render(AiChatBlock);
    const { block } = view;
    const find = (id: number) => block['conversations']().find((item) => item.id === id)!;
    const lastReply = (id: number) => {
      const pair = find(id).pairs.at(-1)!;
      const version = pair.versions[pair.active];
      return version.replies[version.active];
    };
    const ask = async (text: string) => {
      void block['send'](text, []);
      await view.pass();
      return block['currentId']()!;
    };
    return { ...view, find, lastReply, ask };
  }

  it('leaves an answer in its chat when another chat is opened while it thinks', async () => {
    const { block, ask, find, lastReply, pass, press } = await chat();
    const first = await ask(EU);
    await pass(100);
    expect(lastReply(first).status).toBe('thinking');
    block['open'](2);
    expect(block['busy']()).toBe(false);
    await pass(5000);
    expect(lastReply(first).status).toBe('stopped');
    expect(lastReply(2).status).toBe('done');
    await ask(PLANS);
    await pass(20_000);
    expect(find(2).pairs.length).toBe(2);
    expect(lastReply(2).status).toBe('done');
    block['open'](first);
    await pass();
    await press('Continue');
    await pass(20_000);
    expect(lastReply(first).status).toBe('done');
    expect(block['busy']()).toBe(false);
  });

  it('stops at once in the middle of a search and of the text', async () => {
    const { block, root, ask, lastReply, pass } = await chat();
    const id = await ask(EU);
    await pass(1500);
    expect(lastReply(id).tools.map((tool) => tool.state)).toEqual(['input-available']);
    block['stop']();
    await pass();
    expect(block['status']()).toBe('ready');
    expect(lastReply(id)).toMatchObject({ status: 'stopped', tools: [] });
    await ask(PLANS);
    await pass(1200);
    expect(lastReply(id).status).toBe('streaming');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    const shown = lastReply(id).shown;
    await pass(5000);
    expect(lastReply(id)).toMatchObject({ status: 'stopped', shown });
  });

  it('can start a new, a temporary or an edited message while an answer is written', async () => {
    const { block, ask, find, lastReply, pass } = await chat();
    const first = await ask(PLANS);
    await pass(1200);
    block['newChat']();
    await pass();
    expect(lastReply(first).status).toBe('stopped');
    const second = await ask(PLANS);
    await pass(1200);
    expect(second).not.toBe(first);
    block['toggleTemporary']();
    await pass(1000);
    expect(lastReply(second).status).toBe('stopped');
    expect(block['busy']()).toBe(false);

    block['open'](2);
    block['startEdit'](find(2).pairs[0]);
    await ask(PLANS);
    await pass(1200);
    block['editText'].set('Write a SQL query');
    void block['saveEdit'](new Event('submit'), find(2).pairs[0]);
    await pass(20_000);
    const [edited, ...rest] = find(2).pairs;
    expect(rest).toEqual([]);
    expect(lastReply(2).status).toBe('done');
    expect(edited.versions[0].tail[0].versions[0].replies[0].status).toBe('stopped');
  });

  it('goes on after deleting the chat that is being answered', async () => {
    const { block, ask, find, lastReply, pass, question, answer } = await chat();
    const id = await ask(EU);
    await pass(100);
    block['remove'](find(id));
    await pass();
    expect(question()!.textContent).toContain('Delete this chat?');
    await answer('Delete');
    await pass(5000);
    expect(find(id)).toBeUndefined();
    expect(block['busy']()).toBe(false);
    const next = await ask(PLANS);
    await pass(20_000);
    expect(lastReply(next).status).toBe('done');
  });

  it('turns the microphone off when the dictation stops and when the block goes away', async () => {
    const heard: FakeRecognition[] = [];
    class FakeRecognition {
      lang = '';
      on = false;
      onresult: (event: unknown) => void = () => undefined;
      onend = () => undefined;
      constructor() {
        heard.push(this);
      }
      start() {
        this.on = true;
      }
      stop() {
        this.on = false;
        this.onend();
      }
    }
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
    const { block, fixture, pass, press, buttons } = await chat();
    await press('Dictate');
    expect(heard[0].on).toBe(true);
    await press('Stop dictation');
    expect(heard[0].on).toBe(false);
    expect(buttons('Dictate').length).toBe(1);
    await press('Dictate');
    heard[0].onend();
    await pass();
    expect(block['listening']()).toBe(true);
    fixture.destroy();
    expect(heard.map((item) => item.on)).toEqual([false, false]);
    vi.unstubAllGlobals();
  });
});

describe('approvals block', () => {
  const state = (block: ApprovalsBlock, id: number) => block['requests']().find((request) => request.id === id)!;

  it('approves only the request on the screen with a double click', async () => {
    const { block, root, pass, press, buttons } = await render(ApprovalsBlock);
    await press('Approve and send to CFO');
    expect(block['selectedId']()).toBe(309);
    expect(document.activeElement?.textContent).toBe(state(block, 309).title);
    expect(root.contains(document.activeElement)).toBe(true);
    expect(buttons('Approve')[0].disabled).toBe(true);
    block['approve']();
    await pass(300);
    block['approve']();
    expect(state(block, 309).state).toBe('Pending');
    await pass(400);
    await press('Approve');
    expect(state(block, 309).state).toBe('Approved');
    expect(state(block, 305).state).toBe('Pending');
  });

  it('does not take the step of the next person when the list shows every request', async () => {
    const { block } = await render(ApprovalsBlock);
    block['view'].set('All');
    block['approve']();
    block['approve']();
    expect(state(block, 311).steps.map((step) => step.state)).toEqual(['done', 'done', 'current']);
  });

  it('rejects only the request the reason was written for', async () => {
    const { block, pass } = await render(ApprovalsBlock);
    block['draft'].set('A question about the laptops');
    block['openDecision']('Rejected');
    block['reason'].set('Over the budget.');
    block['decide'](new Event('submit'));
    block['decide'](new Event('submit'));
    await pass(1000);
    block['decide'](new Event('submit'));
    expect(state(block, 311).state).toBe('Rejected');
    expect(state(block, 309).state).toBe('Pending');
    expect(block['draft']()).toBe('');
  });
});

describe('calendar block', () => {
  function book(block: CalendarWeekBlock, day: Date): { label: string; days: string[] } {
    block['openEditor'](null, { patient: 'Zoe', day, from: 600, to: 630, repeat: 'monthly' });
    const label = block['repeatOptions']().at(-1)!.label;
    block['saveEditor'](new Event('submit'));
    const visits = block['events']().filter((event) => event.title === 'Zoe');
    expect(visits.every((visit) => visit.start.getHours() === 10 && visit.end.getTime() - visit.start.getTime() === 1_800_000)).toBe(true);
    return { label, days: visits.map((visit) => visit.start.toDateString()) };
  }

  it.each([
    ['Monthly on the fourth Tuesday', new Date(2027, 0, 26), ['Tue Jan 26 2027', 'Tue Feb 23 2027', 'Tue Mar 23 2027', 'Tue Apr 27 2027', 'Tue May 25 2027', 'Tue Jun 22 2027']],
    ['Monthly on the last Friday', new Date(2027, 0, 29), ['Fri Jan 29 2027', 'Fri Feb 26 2027', 'Fri Mar 26 2027', 'Fri Apr 30 2027', 'Fri May 28 2027', 'Fri Jun 25 2027']],
    ['Monthly on the first Monday', new Date(2026, 10, 2), ['Mon Nov 02 2026', 'Mon Dec 07 2026', 'Mon Jan 04 2027', 'Mon Feb 01 2027', 'Mon Mar 01 2027', 'Mon Apr 05 2027']],
  ])('books what the label says: %s', async (label, day, days) => {
    const { block } = await render(CalendarWeekBlock, new Date(2026, 9, 1));
    expect(book(block, day)).toEqual({ label, days });
  });

  it('asks before it deletes a visit, from its card and from the editor', async () => {
    const { block, pass, question, answer } = await render(CalendarWeekBlock);
    const [first, second] = block['events']();
    const has = (id: unknown) => block['events']().some((event) => event.id === id);
    block['remove'](first);
    await pass();
    expect(question()!.textContent).toContain('Delete this appointment?');
    expect(question()!.textContent).toContain(first.title);
    await answer('Cancel');
    expect(has(first.id)).toBe(true);
    block['remove'](first);
    await pass();
    await answer('Delete');
    expect(has(first.id)).toBe(false);
    block['openEditor'](second);
    block['removeById'](second.id);
    await pass();
    expect([has(second.id), block['editing']()]).toEqual([true, true]);
    await answer('Delete');
    expect([has(second.id), block['editing']()]).toEqual([false, false]);
  });
});

describe('availability block', () => {
  it.each([
    ['December', new Date(2026, 11, 15), ['Fri Dec 25 2026', 'Fri Jan 01 2027', 'Mon Jan 18 2027', 'Mon Feb 15 2027', 'Mon May 31 2027']],
    ['a holiday', new Date(2027, 0, 18, 15), ['Mon Jan 18 2027', 'Mon Feb 15 2027', 'Mon May 31 2027', 'Sat Dec 25 2027', 'Sat Jan 01 2028']],
    ['June', new Date(2027, 5, 1), ['Sat Dec 25 2027', 'Sat Jan 01 2028', 'Mon Jan 17 2028', 'Mon Feb 21 2028', 'Mon May 29 2028']],
  ])('lists the next date of every holiday, in %s', async (_, now, dates) => {
    const { block } = await render(AvailabilityBlock, now);
    expect(block['holidays'].map((holiday) => holiday.date.toDateString())).toEqual(dates);
    const closed = block['nextWeek']().filter((day) => dates.includes(day.date.toDateString()));
    expect(closed.every((day) => day.closed)).toBe(true);
  });

  it('marks an exception that ends before it starts and does not save it', async () => {
    const { block, root, pass, buttons } = await render(AvailabilityBlock);
    block['patchException'](1, { range: { from: 1020, to: 540 } });
    await pass();
    expect(block['hasErrors']()).toBe(true);
    expect(root.querySelector('[role=alert]')!.textContent).toContain('The end must be after the start.');
    expect(buttons('Save changes')[0].disabled).toBe(true);
    block['patchException'](1, { closed: true });
    await pass();
    expect(block['hasErrors']()).toBe(false);
  });

  it('keeps a change made while it saves as not saved', async () => {
    const { block, pass, press } = await render(AvailabilityBlock);
    block['patch']({ notice: '1 day' });
    await pass();
    await press('Save changes');
    block['patch']({ buffer: 'None' });
    await pass(1000);
    expect(block['dirty']()).toBe(true);
    block['discard']();
    expect(block['schedule']()).toMatchObject({ notice: '1 day', buffer: '10 minutes' });
  });
});

describe('settings blocks', () => {
  it('changes to the plan that was confirmed and shows when it is charged', async () => {
    const { block, root, pass, press } = await render(SettingsBillingBlock);
    await press('Change plan');
    block['draftPlan'].set('business');
    block['draftCycle'].set('annual');
    await pass();
    await press('Confirm change');
    expect([...root.querySelectorAll<HTMLInputElement>('input[type=radio]')].every((radio) => radio.disabled)).toBe(true);
    block['draftPlan'].set('pro');
    block['draftCycle'].set('monthly');
    await pass(1000);
    expect([block['planId'](), block['cycle']()]).toEqual(['business', 'annual']);
    expect(root.textContent).toContain('on Dec 15, 2027');
    await press('Change plan');
    block['draftCycle'].set('monthly');
    await pass();
    expect(root.textContent).toContain('then each month on the 15th');
    await press('Confirm change');
    await pass(1000);
    expect(root.textContent).toContain('on Jan 15');
  });

  it('adds the card that was sent', async () => {
    const { block, pass } = await render(SettingsBillingBlock);
    block['card'].set({ number: '5555 5555 5555 1111', expiry: '10/30', cvc: '123' });
    block['saveCard'](new Event('submit'));
    await pass();
    block['card'].set({ number: '4', expiry: '', cvc: '' });
    await pass(1000);
    expect(block['cards']().at(-1)).toMatchObject({ brand: 'Mastercard', last4: '1111', expiry: '10/30' });
  });

  it('always shows a new API key, with the data it was asked with', async () => {
    const { block, root, pass, press, buttons } = await render(SettingsApiBlock);
    await press('Create key');
    block['keyDraft'].set({ name: 'Deploys', access: 'Read and write', expires: 'Never' });
    block['create'](new Event('submit'));
    await pass();
    expect(buttons('Cancel')[0].disabled).toBe(true);
    block['keyDraft'].set({ name: 'Other', access: 'Read only', expires: '90 days' });
    block['creating'].set(false);
    await pass(1000);
    expect(block['keys']()[0]).toMatchObject({ name: 'Deploys', access: 'Read and write', expires: 'Never' });
    const secret = block['createdKey']();
    expect(secret).toMatch(/^sk_live_.{32}$/);
    expect(block['creating']()).toBe(true);
    expect(root.textContent).toContain(secret);
    block['creating'].set(false);
    await pass();
    block['openCreate']();
    await pass();
    expect(root.textContent).toContain(secret);
    block['finishCreate']();
    block['openCreate']();
    await pass();
    expect([block['createdKey'](), block['keyDraft']().name]).toEqual(['', '']);
  });

  it('asks before it removes the text messages, and says when nothing else protects the account', async () => {
    const { block, root, pass, press, question, answer } = await render(SettingsSecurityBlock);
    block['phone'].set('•••• 1234');
    await pass();
    const row = () => [...root.querySelectorAll('li')].find((item) => item.textContent!.includes('Text message'))!;
    await press('Remove', row());
    expect(question()!.textContent).toContain('when you do not have the app');
    await answer('Cancel');
    expect(block['phone']()).toBe('•••• 1234');
    block['appOn'].set(false);
    await pass();
    await press('Remove', row());
    expect(question()!.textContent).toContain('protected only by the password');
    await answer('Remove');
    expect(block['phone']()).toBe('');
  });

  it('invites an address once and never goes over the seats', async () => {
    const { block, pass } = await render(SettingsTeamBlock);
    const invite = async (...emails: string[]) => {
      block['emails'].set(emails);
      block['invite'](new Event('submit'));
      await pass();
    };
    await invite('nia@example.com', 'Nia@Example.com', ' nia@example.com');
    expect(block['invites']().filter((item) => item.email === 'nia@example.com').length).toBe(1);
    await invite('a@example.com', 'b@example.com', 'c@example.com');
    expect(block['seatsUsed']()).toBe(10);
    const expired = block['invites']().find((item) => item.expired)!;
    const guest = block['members']().find((member) => member.role === 'Guest')!;
    block['resend'](expired);
    block['setRole'](guest, 'Member');
    expect(block['seatsUsed']()).toBe(10);
    expect(block['invites']().find((item) => item.id === expired.id)!.expired).toBe(true);
    expect(block['roles'].filter(block['withoutSeat'])).toEqual(['Admin', 'Member']);
    block['revoke'](block['invites']().find((item) => item.email === 'a@example.com')!);
    block['resend'](expired);
    expect(block['invites']().find((item) => item.id === expired.id)!.expired).toBe(false);
    expect(block['seatsUsed']()).toBe(10);
  });
});

describe('verify email block', () => {
  it('confirms the address it checked, not one that is being changed', async () => {
    const { block, root, pass, press, buttons } = await render(VerifyEmailBlock);
    await press('I have verified it');
    await pass(800);
    await press('Change');
    block.changeForm.email().value.set('someone-else@example.com');
    void block.check();
    block.change(new Event('submit'));
    await pass(2000);
    expect(root.textContent).toContain('lucia@northwind.dev is confirmed');
    expect(buttons('Save and send').length).toBe(0);
  });

  it('checks the new address after it is saved as it was sent', async () => {
    const { block, pass, press } = await render(VerifyEmailBlock);
    await press('Change');
    block.changeForm.email().value.set('new@example.com');
    block.change(new Event('submit'));
    await pass();
    void block.check();
    block.changeForm.email().value.set('typed-later@example.com');
    await pass(2000);
    expect([block.address(), block.verified(), block.editing()]).toEqual(['new@example.com', false, false]);
  });
});

describe('blocks that delete', () => {
  it('refunds after a confirmation, and only in that conversation', async () => {
    const { block, root, pass, press, buttons, question, answer } = await render(SupportInboxBlock);
    const payments = block['conversations']()[0].payments;
    block['conversations'].update((list) => list.map((item) => (item.id === 2 ? { ...item, payments } : item)));
    await press('Refund $120.00', root.querySelector('aside')!);
    expect(question()!.textContent).toContain('Refund $120.00 to Marta Ruiz?');
    await answer('Cancel');
    expect(buttons('Refunded $120.00').length).toBe(0);
    await press('Refund $120.00', root.querySelector('aside')!);
    await answer('Refund $120.00');
    expect(buttons('Refunded $120.00')[0].disabled).toBe(true);
    block['open'](2);
    await pass();
    expect(buttons('Refunded $120.00').length).toBe(0);
  });

  it('asks before it removes a passkey', async () => {
    const { block, pass, press, question, answer } = await render(PasskeySetupBlock);
    block.passkeys.set([{ id: 1, name: 'Work laptop', created: 'just now' }]);
    await pass();
    await press('Remove the passkey Work laptop');
    expect(question()!.textContent).toContain('Remove Work laptop?');
    await answer('Cancel');
    expect(block.passkeys().length).toBe(1);
    await press('Remove the passkey Work laptop');
    await answer('Remove');
    expect(block.passkeys()).toEqual([]);
  });

  it('asks before it deletes a card of the board', async () => {
    const { block, pass, press, question, answer } = await render(KanbanTasksBlock);
    const card = block.columns()[0].items[0];
    const has = () => block.columns().some((column) => column.items.some((item) => item.id === card.id));
    block.open({ item: card } as Parameters<typeof block.open>[0]);
    await pass();
    await press('Delete card');
    expect(question()!.textContent).toContain(card.title);
    await answer('Cancel');
    expect([has(), block.detailsOpen()]).toEqual([true, true]);
    await press('Delete card');
    await answer('Delete');
    expect([has(), block.detailsOpen()]).toEqual([false, false]);
  });

  it('names a new table with a number that was not used', async () => {
    const { block, pass } = await render(DataModelerBlock);
    const ids = () => block['tables']().map((item) => item.id);
    block['addTable']();
    block['addTable']();
    block['tables'].update((tables) => tables.filter((item) => item.id !== 'table_7'));
    block['addTable']();
    await pass();
    expect(new Set(ids()).size).toBe(ids().length);
    expect(ids().slice(-2)).toEqual(['table_8', 'table_9']);
    block['reset']();
    block['addTable']();
    expect(ids().at(-1)).toBe('table_7');
  });
});
