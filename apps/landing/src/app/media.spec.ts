import { Component, signal, viewChild } from '@angular/core';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import {
  CyrGalleryComponent,
  CyrStackTraceComponent,
  CyrTableOfContentsComponent,
  CyrVideoComponent,
  cyrParseStackTrace,
  type CyrGalleryImage,
} from '@cyrvane/ui';

describe('cyr-video', () => {
  @Component({
    imports: [CyrVideoComponent],
    template: `<cyr-video label="Video" [src]="src()" [autoplay]="autoplay()" [native]="native()" [(playing)]="playing" [(muted)]="muted" />`,
  })
  class HostComponent {
    readonly player = viewChild.required(CyrVideoComponent);
    readonly src = signal<string | { src: string }[]>('/a.webm');
    readonly autoplay = signal(false);
    readonly native = signal(false);
    readonly playing = signal(false);
    readonly muted = signal(false);
  }

  // jsdom has no media: this is what a browser does with the states the player reads.
  const media = HTMLMediaElement.prototype;
  const names = ['play', 'pause', 'load', 'paused', 'muted', 'readyState', 'duration', 'seekable', 'currentTime'] as const;
  const original = new Map(names.map((name) => [name, Object.getOwnPropertyDescriptor(media, name)]));
  const state = { paused: true, muted: false, readyState: 0, duration: NaN, seekable: [] as [number, number][], currentTime: 0 };
  let rejectPlay: ((error: Error) => void) | null = null;

  beforeEach(() => {
    Object.assign(state, { paused: true, muted: false, readyState: 0, duration: NaN, seekable: [], currentTime: 0 });
    rejectPlay = null;
    const define = (name: string, descriptor: PropertyDescriptor) => Object.defineProperty(media, name, { configurable: true, ...descriptor });
    define('paused', { get: () => state.paused });
    define('readyState', { get: () => state.readyState });
    define('duration', { get: () => state.duration });
    define('seekable', { get: () => ({ length: state.seekable.length, start: (i: number) => state.seekable[i][0], end: (i: number) => state.seekable[i][1] }) });
    define('currentTime', { get: () => state.currentTime, set: (value: number) => (state.currentTime = value) });
    define('muted', {
      get: () => state.muted,
      set(this: HTMLElement, value: boolean) {
        if (state.muted !== value) {
          state.muted = value;
          this.dispatchEvent(new Event('volumechange'));
        }
      },
    });
    define('play', {
      value(this: HTMLElement) {
        state.paused = false;
        this.dispatchEvent(new Event('play'));
        return new Promise<void>((_, reject) => (rejectPlay = reject));
      },
    });
    define('pause', {
      value(this: HTMLElement) {
        state.paused = true;
        this.dispatchEvent(new Event('pause'));
      },
    });
    define('load', { value: replaceSource });
  });

  afterEach(() => {
    for (const [name, descriptor] of original) {
      if (descriptor) {
        Object.defineProperty(media, name, descriptor);
      } else {
        delete (media as unknown as Record<string, unknown>)[name];
      }
    }
  });

  /** A new source stops the video without a pause event, and interrupts the play that was starting. */
  function replaceSource(): void {
    state.paused = true;
    state.currentTime = 0;
    const reject = rejectPlay;
    rejectPlay = null;
    reject?.(Object.assign(new Error('Interrupted by a new load request'), { name: 'AbortError' }));
  }

  async function setup(change?: (host: HostComponent) => void) {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    change?.(host);
    const settle = async () => {
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
    };
    await settle();
    const video = (fixture.nativeElement as HTMLElement).querySelector('video') as HTMLVideoElement;
    return { fixture, host, settle, video };
  }

  it('keeps playing when the source changes', async () => {
    const { host, settle } = await setup((it) => it.playing.set(true));
    expect(state.paused).toBe(false);
    replaceSource();
    host.src.set('/b.webm');
    await settle();
    expect(state.paused).toBe(false);
    expect(host.playing()).toBe(true);
  });

  it('keeps playing when a list of sources changes', async () => {
    const { host, settle } = await setup((it) => {
      it.src.set([{ src: '/a.webm' }]);
      it.playing.set(true);
    });
    expect(state.paused).toBe(false);
    host.src.set([{ src: '/b.webm' }]);
    await settle();
    expect(state.paused).toBe(false);
    expect(host.playing()).toBe(true);
  });

  it('does not start a paused video when the source changes', async () => {
    const { host, settle } = await setup();
    host.src.set('/b.webm');
    await settle();
    expect(state.paused).toBe(true);
    expect(host.playing()).toBe(false);
  });

  it('moves within what a live stream can play', async () => {
    const { host, settle, video } = await setup();
    Object.assign(state, { readyState: 4, duration: Infinity, seekable: [[10, 40]], currentTime: 30 });
    video.dispatchEvent(new Event('durationchange'));
    await settle();
    host.player().seek(25);
    expect(state.currentTime).toBe(25);
    host.player().seek(3);
    expect(state.currentTime).toBe(10);
    host.player().seek(100);
    expect(state.currentTime).toBe(40);
    state.seekable = [];
    host.player().seek(20);
    expect(state.currentTime).toBe(40);
  });

  it('keeps a position asked for before the video loads', async () => {
    const { host } = await setup();
    host.player().seek(12);
    expect(state.currentTime).toBe(12);
  });

  it('keeps the sound that the controls of the browser turn on over a muted autoplay', async () => {
    const { host, settle, video } = await setup((it) => {
      it.autoplay.set(true);
      it.native.set(true);
    });
    expect(state.muted).toBe(true);
    expect(host.muted()).toBe(true);
    video.muted = false;
    await settle();
    expect(state.muted).toBe(false);
    expect(host.muted()).toBe(false);
  });

  it('turns the sound on when the app does it over a muted autoplay', async () => {
    const { host, settle } = await setup((it) => it.autoplay.set(true));
    expect(state.muted).toBe(true);
    host.muted.set(false);
    await settle();
    expect(state.muted).toBe(false);
  });
});

describe('cyr-gallery', () => {
  const images = (count: number): CyrGalleryImage[] => Array.from({ length: count }, (_, i) => ({ src: `/${i + 1}.jpg`, alt: `Photo ${i + 1}` }));

  @Component({
    imports: [CyrGalleryComponent],
    template: `<cyr-gallery [images]="images()" [(active)]="active" />`,
  })
  class HostComponent {
    readonly images = signal(images(5));
    readonly active = signal(4);
  }

  it('shows the last image when there are fewer than before', () => {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    host.images.set(images(2));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('figure img')?.getAttribute('alt')).toBe('Photo 2');
    expect(host.active()).toBe(1);
    // Without images there is nothing to clamp to: the index waits for the next ones.
    host.images.set([]);
    fixture.detectChanges();
    expect(host.active()).toBe(1);
  });
});

describe('cyr-table-of-contents', () => {
  @Component({
    imports: [CyrTableOfContentsComponent],
    template: `<cyr-table-of-contents [items]="items" /><h2 id="intro">Intro</h2><h2 id="usage">Usage</h2>`,
  })
  class HostComponent {
    readonly items = [
      { id: 'intro', label: 'Intro', level: 2 },
      { id: 'usage', label: 'Usage', level: 2 },
    ];
  }

  let base: HTMLBaseElement;
  beforeEach(() => {
    base = document.createElement('base');
    base.setAttribute('href', '/');
    document.head.append(base);
    history.replaceState({ navigationId: 7 }, '', '/docs/page?version=2');
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => {
    base.remove();
    history.replaceState(null, '', '/');
  });

  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const links = () => [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    return { fixture, links };
  }

  it('links to the headings of the page, not of the base address', () => {
    const { links } = setup();
    expect(links().map((link) => link.href)).toEqual([
      `${location.origin}/docs/page?version=2#intro`,
      `${location.origin}/docs/page?version=2#usage`,
    ]);
  });

  it('keeps the page and the state of the router on a click', () => {
    const { links } = setup();
    links()[1].click();
    expect(location.pathname + location.search + location.hash).toBe('/docs/page?version=2#usage');
    expect(history.state).toEqual({ navigationId: 7 });
  });

  it('follows the address when the router changes it', () => {
    const { fixture, links } = setup();
    // The tests of Angular have their own address: the one of the document changes apart.
    history.replaceState(null, '', '/docs/other?version=3');
    TestBed.inject(Location).go('/docs/other', 'version=3');
    fixture.detectChanges();
    expect(links()[0].getAttribute('href')).toBe('/docs/other?version=3#intro');
  });
});

describe('cyr-stack-trace', () => {
  it('keeps an @ of the message in the message', () => {
    const missing = cyrParseStackTrace("Error: Cannot find module '@acme/db'\n    at require (node:internal/modules:1:2)\n    at main (/app/index.js:10:5)");
    expect(missing.type).toBe('Error');
    expect(missing.message).toBe("Cannot find module '@acme/db'");
    expect(missing.frames.map((frame) => frame.name)).toEqual(['require', 'main']);

    const email = cyrParseStackTrace('TypeError: Cannot read the inbox of ana@example.com');
    expect(email.type).toBe('TypeError');
    expect(email.message).toBe('Cannot read the inbox of ana@example.com');
    expect(email.frames).toEqual([]);

    const host = cyrParseStackTrace('Error: No answer from ana@db.example.com:5432');
    expect(host.message).toBe('No answer from ana@db.example.com:5432');
    expect(host.frames).toEqual([]);

    const lines = cyrParseStackTrace('RangeError: Bad address\nana@example.com:25\n    at send (/app/mail.js:3:1)');
    expect(lines.message).toBe('Bad address\nana@example.com:25');
    expect(lines.frames.length).toBe(1);
  });

  it('reads the frames of every format', () => {
    const gecko = cyrParseStackTrace('TypeError: x is undefined\nload@https://example.com/node_modules/@acme/db/index.js:1:2\n@https://example.com/app.js:30:4\nforEach@[native code]');
    expect(gecko.message).toBe('x is undefined');
    expect(gecko.frames.map(({ name, file, line, column, internal }) => [name, file, line, column, internal])).toEqual([
      ['load', 'https://example.com/node_modules/@acme/db/index.js', 1, 2, true],
      ['', 'https://example.com/app.js', 30, 4, false],
      ['forEach', '[native code]', undefined, undefined, true],
    ]);
  });

  it('shows the whole path of a file, without the scheme and the host', () => {
    @Component({ imports: [CyrStackTraceComponent], template: `<cyr-stack-trace [open]="true" [error]="error" />` })
    class HostComponent {
      readonly error = [
        'Error: Boom',
        '    at a (file:///home/ana/app/mail.js:1:2)',
        '    at b (https://example.com/assets/app.js:3:4)',
        '    at c (webpack:///./src/main.ts:5:6)',
        '    at d (/srv//app/server.js:7:8)',
      ].join('\n');
    }
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const files = [...(fixture.nativeElement as HTMLElement).querySelectorAll('ol button')].map((button) => button.textContent?.trim());
    expect(files).toEqual(['/home/ana/app/mail.js:1:2', '/assets/app.js:3:4', '/src/main.ts:5:6', '/srv//app/server.js:7:8']);
  });
});
