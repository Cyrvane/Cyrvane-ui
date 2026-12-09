import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'video',
  name: 'Video',
  category: 'media',
  descriptionKey: 'components.video.description',
  importStatement: `import { CyrVideoComponent } from '@cyrvane/ui';`,
  selector: 'cyr-video',
  usageHtml: `<cyr-video src="/videos/intro.webm" poster="/videos/intro.jpg" label="Product tour" />`,
  api: [
    { name: 'src', type: `string | CyrVideoSource[]`, defaultValue: `—`, descriptionKey: 'components.video.api.src' },
    { name: 'label', type: `string`, defaultValue: `—`, descriptionKey: 'components.video.api.label' },
    { name: 'poster', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.video.api.poster' },
    { name: 'tracks', type: `CyrVideoTrack[]`, defaultValue: `[]`, descriptionKey: 'components.video.api.tracks' },
    { name: 'autoplay', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.autoplay' },
    { name: 'loop', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.loop' },
    { name: 'preload', type: `'none' | 'metadata' | 'auto'`, defaultValue: `'metadata'`, descriptionKey: 'components.video.api.preload' },
    { name: 'crossorigin', type: `'anonymous' | 'use-credentials' | undefined`, defaultValue: `undefined`, descriptionKey: 'components.video.api.crossorigin' },
    { name: 'aspectRatio', type: `string`, defaultValue: `'16 / 9'`, descriptionKey: 'components.video.api.aspectRatio' },
    { name: 'controls', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.video.api.controls' },
    { name: 'native', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.native' },
    { name: 'playbackRates', type: `number[]`, defaultValue: `[0.5, 1, 1.25, 1.5, 2]`, descriptionKey: 'components.video.api.playbackRates' },
    { name: 'pictureInPicture', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.video.api.pictureInPicture' },
    { name: 'fullscreen', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.video.api.fullscreen' },
    { name: 'biasLighting', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.biasLighting' },
    { name: 'biasLightingOpacity', type: `number`, defaultValue: `0.7`, descriptionKey: 'components.video.api.biasLightingOpacity' },
    { name: 'biasLightingBlur', type: `number`, defaultValue: `64`, descriptionKey: 'components.video.api.biasLightingBlur' },
    { name: 'theaterButton', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.theaterButton' },
    { name: 'theater', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.theater' },
    { name: 'projection', type: `'flat' | 'equirectangular'`, defaultValue: `'flat'`, descriptionKey: 'components.video.api.projection' },
    { name: 'controlsGradient', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.video.api.controlsGradient' },
    { name: 'playing', type: `boolean (model)`, defaultValue: `false`, descriptionKey: 'components.video.api.playing' },
    { name: 'muted', type: `boolean (model)`, defaultValue: `false`, descriptionKey: 'components.video.api.muted' },
    { name: 'volume', type: `number (model)`, defaultValue: `1`, descriptionKey: 'components.video.api.volume' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.video.api.class' },
    { name: 'videoClass', type: `string`, defaultValue: `''`, descriptionKey: 'components.video.api.videoClass' },
  ],
  emitters: [
    { name: 'timeUpdate', parameters: 'number', descriptionKey: 'components.video.emitters.timeUpdate' },
    { name: 'ended', parameters: 'void', descriptionKey: 'components.video.emitters.ended' },
    { name: 'loadError', parameters: 'MediaError | null', descriptionKey: 'components.video.emitters.loadError' },
    { name: 'biasLightingChange', parameters: 'boolean', descriptionKey: 'components.video.emitters.biasLightingChange' },
    { name: 'theaterChange', parameters: 'boolean', descriptionKey: 'components.video.emitters.theaterChange' },
  ],
  methods: [
    { name: 'play', parameters: '(): Promise<void>', descriptionKey: 'components.video.methods.play' },
    { name: 'pause', parameters: '(): void', descriptionKey: 'components.video.methods.pause' },
    { name: 'toggle', parameters: '(): void', descriptionKey: 'components.video.methods.toggle' },
    { name: 'seek', parameters: '(seconds: number): void', descriptionKey: 'components.video.methods.seek' },
    { name: 'toggleFullscreen', parameters: '(): void', descriptionKey: 'components.video.methods.toggleFullscreen' },
    { name: 'togglePictureInPicture', parameters: '(): void', descriptionKey: 'components.video.methods.togglePictureInPicture' },
    { name: 'toggleTheater', parameters: '(): void', descriptionKey: 'components.video.methods.toggleTheater' },
    { name: 'lookAt', parameters: '(yaw: number, pitch: number, fov?: number): void', descriptionKey: 'components.video.methods.lookAt' },
  ],
  interfaces: [
    {
      name: 'CyrVideoSource',
      descriptionKey: 'components.video.interfaces.CyrVideoSource.description',
      props: [
        { name: 'src', type: 'string', descriptionKey: 'components.video.interfaces.CyrVideoSource.src' },
        { name: 'type', type: 'string | undefined', descriptionKey: 'components.video.interfaces.CyrVideoSource.type' },
      ],
    },
    {
      name: 'CyrVideoTrack',
      descriptionKey: 'components.video.interfaces.CyrVideoTrack.description',
      props: [
        { name: 'src', type: 'string', descriptionKey: 'components.video.interfaces.CyrVideoTrack.src' },
        { name: 'srclang', type: 'string', descriptionKey: 'components.video.interfaces.CyrVideoTrack.srclang' },
        { name: 'label', type: 'string', descriptionKey: 'components.video.interfaces.CyrVideoTrack.label' },
        { name: 'kind', type: `'subtitles' | 'captions' | undefined`, descriptionKey: 'components.video.interfaces.CyrVideoTrack.kind' },
        { name: 'default', type: 'boolean | undefined', descriptionKey: 'components.video.interfaces.CyrVideoTrack.default' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.video.examples.basic.title',
      descriptionKey: 'components.video.examples.basic.description',
      usageHtml: `<div class="w-full max-w-xl">
  <cyr-video src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills" />
</div>`,
      keyboard: [],
    },
    {
      id: 'bias-lighting',
      titleKey: 'components.video.examples.bias-lighting.title',
      descriptionKey: 'components.video.examples.bias-lighting.description',
      usageHtml: `<div class="flex w-full max-w-xl flex-col gap-4">
  <div class="p-6">
    <cyr-video biasLighting [biasLightingOpacity]="glowOpacity()" [biasLightingBlur]="glowBlur()" src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with bias lighting" />
  </div>
  <div class="grid gap-4 sm:grid-cols-2">
    <cyr-slider [(value)]="glowOpacity" label="Glow strength" [min]="0" [max]="1" [step]="0.05" />
    <cyr-slider [(value)]="glowBlur" label="Glow spread" [min]="16" [max]="128" [step]="8" />
  </div>
</div>`,
      usageTs: `readonly glowOpacity = signal(0.7);
readonly glowBlur = signal(64);`,
      keyboard: [],
    },
    {
      id: 'theater',
      titleKey: 'components.video.examples.theater.title',
      descriptionKey: 'components.video.examples.theater.description',
      usageHtml: `<div class="w-full transition-[max-width] duration-300 motion-reduce:transition-none" [class.max-w-xl]="!theater()">
  <cyr-video theaterButton [(theater)]="theater" src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with theater mode" />
</div>`,
      usageTs: `readonly theater = signal(false);`,
      keyboard: [],
    },
    {
      id: '360',
      titleKey: 'components.video.examples.360.title',
      descriptionKey: 'components.video.examples.360.description',
      usageHtml: `<div class="w-full max-w-xl">
  <cyr-video projection="equirectangular" src="/videos/horizon-360.webm" poster="/videos/horizon-360-poster.jpg" label="360° view of a horizon at dusk" />
</div>`,
      keyboard: [
        { key: 'ArrowLeft / ArrowRight / ArrowUp / ArrowDown', descriptionKey: 'components.video.accessibility.look' },
        { key: '+ / -', descriptionKey: 'components.video.accessibility.zoom' },
        { key: '0', descriptionKey: 'components.video.accessibility.center' },
      ],
    },
    {
      id: 'captions',
      titleKey: 'components.video.examples.captions.title',
      descriptionKey: 'components.video.examples.captions.description',
      usageHtml: `<div class="w-full max-w-xl">
  <cyr-video src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with captions" [tracks]="tracks" />
</div>`,
      usageTs: `readonly tracks: CyrVideoTrack[] = [
  { src: '/videos/dusk.en.vtt', srclang: 'en', label: 'English', kind: 'captions', default: true },
  { src: '/videos/dusk.es.vtt', srclang: 'es', label: 'Español', kind: 'captions' },
];`,
      keyboard: [],
    },
    {
      id: 'state',
      titleKey: 'components.video.examples.state.title',
      descriptionKey: 'components.video.examples.state.description',
      usageHtml: `<div class="flex w-full max-w-xl flex-col gap-3">
  <cyr-video src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, controlled from outside" [(playing)]="videoPlaying" (timeUpdate)="videoTime.set($event)" />
  <div class="flex items-center gap-3">
    <cyr-button [label]="videoPlaying() ? 'Pause' : 'Play'" outlined (click)="videoPlaying.set(!videoPlaying())" />
    <span class="text-sm text-muted-foreground">Position: {{ videoTime().toFixed(1) }} s</span>
  </div>
</div>`,
      usageTs: `readonly videoPlaying = signal(false);
readonly videoTime = signal(0);`,
      keyboard: [],
    },
    {
      id: 'native',
      titleKey: 'components.video.examples.native.title',
      descriptionKey: 'components.video.examples.native.description',
      usageHtml: `<div class="w-full max-w-xl">
  <cyr-video native src="/videos/dusk.webm" poster="/videos/dusk-poster.jpg" label="Dusk over the hills, with the browser controls" />
</div>`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.video.accessibility.screenReader',
    keyboard: [
      { key: 'Space', descriptionKey: 'components.video.accessibility.space' },
      { key: 'K', descriptionKey: 'components.video.accessibility.k' },
      { key: 'ArrowLeft / ArrowRight', descriptionKey: 'components.video.accessibility.arrowsHorizontal' },
      { key: 'J / L', descriptionKey: 'components.video.accessibility.jl' },
      { key: 'ArrowUp / ArrowDown', descriptionKey: 'components.video.accessibility.arrowsVertical' },
      { key: 'Home / End', descriptionKey: 'components.video.accessibility.homeEnd' },
      { key: 'M', descriptionKey: 'components.video.accessibility.m' },
      { key: 'C', descriptionKey: 'components.video.accessibility.c' },
      { key: 'F', descriptionKey: 'components.video.accessibility.f' },
      { key: 'T', descriptionKey: 'components.video.accessibility.t' },
    ],
    buttonKeyboard: [],
  },
};
