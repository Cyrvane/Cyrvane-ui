import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CyrFileUploadComponent, type FileUploadHandlerEvent } from '@cyrvane/ui';

@Component({
  imports: [CyrFileUploadComponent],
  template: `
    <form>
      <cyr-file-upload
        name="documents"
        customUpload
        accept=".txt"
        [auto]="auto()"
        [multiple]="true"
        [required]="true"
        [(files)]="files"
        [(uploadedFiles)]="uploaded"
        (uploadHandler)="events.push($event)"
      />
    </form>
  `,
})
class HostComponent {
  readonly upload = viewChild.required(CyrFileUploadComponent);
  readonly auto = signal(true);
  readonly files = signal<readonly File[]>([]);
  readonly uploaded = signal<readonly File[]>([]);
  readonly events: FileUploadHandlerEvent[] = [];
}

describe('cyr-file-upload', () => {
  async function setup(auto = true) {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    host.auto.set(auto);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const names = (files: readonly File[]) => files.map((file) => file.name);
    return {
      host,
      el,
      form: el.querySelector('form') as HTMLFormElement,
      /** Chooses files as the user would: jsdom has no DataTransfer, so it goes through a drop. */
      pick: (...picked: string[]) => {
        const files = picked.map((name) => new File([name], name, { type: 'text/plain' }));
        host.upload().onDrop({ preventDefault: () => undefined, dataTransfer: { files } } as unknown as DragEvent);
        fixture.detectChanges();
      },
      remove: (index: number) => {
        host.upload().remove(new Event('click'), index);
        fixture.detectChanges();
      },
      complete: (index: number) => {
        host.events[index].complete();
        fixture.detectChanges();
      },
      calls: () => host.events.map((event) => names(event.files)),
      queued: () => names(host.files()),
      uploaded: () => names(host.uploaded()),
    };
  }

  describe('uploading by the app', () => {
    it('hands over each file once when files are added while others upload', async () => {
      const { pick, complete, calls, uploaded, queued } = await setup();
      pick('a.txt');
      pick('b.txt');
      pick('c.txt', 'd.txt');
      expect(calls()).toEqual([['a.txt'], ['b.txt'], ['c.txt', 'd.txt']]);
      complete(1);
      complete(0);
      expect(uploaded()).toEqual(['b.txt', 'a.txt']);
      expect(queued()).toEqual(['c.txt', 'd.txt']);
    });

    it('also with the button, and gives them again when they are asked for again', async () => {
      const { host, pick, complete, calls, uploaded, queued } = await setup(false);
      pick('a.txt');
      host.upload().upload();
      pick('b.txt');
      host.upload().upload();
      expect(calls()).toEqual([['a.txt'], ['b.txt']]);
      // Neither was completed: this is a retry.
      host.upload().upload();
      expect(calls()[2]).toEqual(['a.txt', 'b.txt']);
      complete(2);
      complete(0);
      expect(uploaded()).toEqual(['a.txt', 'b.txt']);
      expect(queued()).toEqual([]);
    });

    it('does not mark as uploaded a file removed meanwhile, which can be chosen again', async () => {
      const { pick, remove, complete, calls, uploaded, queued } = await setup();
      pick('a.txt', 'b.txt');
      remove(0);
      complete(0);
      expect(uploaded()).toEqual(['b.txt']);
      expect(queued()).toEqual([]);
      pick('a.txt');
      expect(calls()[1]).toEqual(['a.txt']);
      complete(1);
      expect(uploaded()).toEqual(['b.txt', 'a.txt']);
    });

    it('says why a file was refused when the others upload right away', async () => {
      const { el, pick, calls } = await setup();
      pick('a.txt', 'photo.png');
      expect(calls()).toEqual([['a.txt']]);
      expect(el.querySelector('[role="alert"]')?.textContent).toContain('photo.png');
    });
  });

  describe('in a plain HTML form', () => {
    it('is only required while no file has been chosen or uploaded', async () => {
      const { form, pick, remove, complete } = await setup();
      expect(form.checkValidity()).toBe(false);
      pick('a.txt');
      expect(form.checkValidity()).toBe(true);
      remove(0);
      expect(form.checkValidity()).toBe(false);
      pick('b.txt');
      complete(1);
      expect(form.checkValidity()).toBe(true);
    });

    it('puts the queue in the native input', async () => {
      class FakeTransfer {
        readonly files: File[] = [];
        readonly items = { add: (file: File) => void this.files.push(file) };
      }
      const sent: string[][] = [];
      const files = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files')!;
      Object.defineProperty(HTMLInputElement.prototype, 'files', {
        ...files,
        set: (value: File[]) => void sent.push(value.map((file) => file.name)),
      });
      (globalThis as { DataTransfer?: unknown }).DataTransfer = FakeTransfer;
      try {
        const { pick, remove } = await setup();
        pick('a.txt', 'b.txt');
        expect(sent.at(-1)).toEqual(['a.txt', 'b.txt']);
        remove(0);
        expect(sent.at(-1)).toEqual(['b.txt']);
      } finally {
        delete (globalThis as { DataTransfer?: unknown }).DataTransfer;
        Object.defineProperty(HTMLInputElement.prototype, 'files', files);
      }
    });
  });
});
