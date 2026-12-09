import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'map',
  name: 'Map',
  category: 'media',
  descriptionKey: 'components.map.description',
  importStatement: `import { CyrMapComponent } from '@cyrvane/ui';`,
  selector: 'cyr-map',
  usageHtml: `<cyr-map [latitude]="-34.6037" [longitude]="-58.3816" label="Obelisk, Buenos Aires" />`,
  api: [
    { name: 'latitude', type: `number`, defaultValue: `—`, descriptionKey: 'components.map.api.latitude' },
    { name: 'longitude', type: `number`, defaultValue: `—`, descriptionKey: 'components.map.api.longitude' },
    { name: 'zoom', type: `number`, defaultValue: `15`, descriptionKey: 'components.map.api.zoom' },
    { name: 'label', type: `string`, defaultValue: `—`, descriptionKey: 'components.map.api.label' },
    { name: 'provider', type: `CyrMapProvider`, defaultValue: `cyrOpenStreetMapProvider`, descriptionKey: 'components.map.api.provider' },
    { name: 'apiKey', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.map.api.apiKey' },
    { name: 'height', type: `string`, defaultValue: `'320px'`, descriptionKey: 'components.map.api.height' },
    { name: 'showLink', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.map.api.showLink' },
    { name: 'linkLabel', type: `string`, defaultValue: `'Open in {name}'`, descriptionKey: 'components.map.api.linkLabel' },
    { name: 'missingKeyLabel', type: `string`, defaultValue: `'{name} needs an API key to show the map.'`, descriptionKey: 'components.map.api.missingKeyLabel' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.map.api.class' },
  ],
  interfaces: [
    {
      name: 'CyrMapProvider',
      descriptionKey: 'components.map.interfaces.CyrMapProvider.description',
      props: [
        { name: 'name', type: `string`, descriptionKey: 'components.map.interfaces.CyrMapProvider.name' },
        { name: 'requiresKey', type: `boolean`, descriptionKey: 'components.map.interfaces.CyrMapProvider.requiresKey' },
        { name: 'embedUrl', type: `(view: CyrMapView, apiKey?: string) => string`, descriptionKey: 'components.map.interfaces.CyrMapProvider.embedUrl' },
        { name: 'openUrl', type: `(view: CyrMapView) => string`, descriptionKey: 'components.map.interfaces.CyrMapProvider.openUrl' },
        { name: 'attribution', type: `CyrMapAttribution`, descriptionKey: 'components.map.interfaces.CyrMapProvider.attribution' },
      ],
    },
    {
      name: 'CyrMapView',
      descriptionKey: 'components.map.interfaces.CyrMapView.description',
      props: [
        { name: 'latitude', type: `number`, descriptionKey: 'components.map.interfaces.CyrMapView.latitude' },
        { name: 'longitude', type: `number`, descriptionKey: 'components.map.interfaces.CyrMapView.longitude' },
        { name: 'zoom', type: `number`, descriptionKey: 'components.map.interfaces.CyrMapView.zoom' },
        { name: 'label', type: `string`, descriptionKey: 'components.map.interfaces.CyrMapView.label' },
      ],
    },
    {
      name: 'CyrMapTemplateOptions',
      descriptionKey: 'components.map.interfaces.CyrMapTemplateOptions.description',
      props: [
        { name: 'name', type: `string`, descriptionKey: 'components.map.interfaces.CyrMapTemplateOptions.name' },
        { name: 'embed', type: `string`, descriptionKey: 'components.map.interfaces.CyrMapTemplateOptions.embed' },
        { name: 'open', type: `string`, descriptionKey: 'components.map.interfaces.CyrMapTemplateOptions.open' },
        { name: 'requiresKey', type: `boolean`, descriptionKey: 'components.map.interfaces.CyrMapTemplateOptions.requiresKey' },
        { name: 'attribution', type: `CyrMapAttribution`, descriptionKey: 'components.map.interfaces.CyrMapTemplateOptions.attribution' },
      ],
    },
  ],
  services: [
    {
      name: 'Providers',
      descriptionKey: 'components.map.providers.description',
      methods: [
        { name: 'cyrOpenStreetMapProvider', parameters: '', descriptionKey: 'components.map.providers.openStreetMap' },
        { name: 'cyrGoogleMapsProvider', parameters: '', descriptionKey: 'components.map.providers.google' },
        { name: 'cyrMapProviderFromTemplate', parameters: 'options: CyrMapTemplateOptions', descriptionKey: 'components.map.providers.fromTemplate' },
      ],
    },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.map.examples.basic.title',
      descriptionKey: 'components.map.examples.basic.description',
      usageHtml: `<cyr-map [latitude]="-34.6037" [longitude]="-58.3816" [zoom]="15" label="Obelisk, Buenos Aires" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrMapComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-map-basic-example',
  imports: [CyrMapComponent],
  templateUrl: './map-basic-example.html',
})
export class MapBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'places',
      titleKey: 'components.map.examples.places.title',
      descriptionKey: 'components.map.examples.places.description',
      usageHtml: `<div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Offices">
  @for (place of places; track place.label) {
    <button
      type="button"
      class="h-9 rounded-md border border-border bg-background px-3 text-sm aria-pressed:bg-muted"
      [attr.aria-pressed]="place === current()"
      (click)="current.set(place)"
    >
      {{ place.label }}
    </button>
  }
</div>
<cyr-map [latitude]="current().latitude" [longitude]="current().longitude" [zoom]="14" [label]="current().label" />`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrMapComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-map-places-example',
  imports: [CyrMapComponent],
  templateUrl: './map-places-example.html',
})
export class MapPlacesExample {
  readonly places = [
    { label: 'Madrid', latitude: 40.4168, longitude: -3.7038 },
    { label: 'Mexico City', latitude: 19.4326, longitude: -99.1332 },
    { label: 'Montevideo', latitude: -34.9011, longitude: -56.1645 },
  ];
  readonly current = signal(this.places[0]);
}
`,
      keyboard: [],
    },
    {
      id: 'google',
      titleKey: 'components.map.examples.google.title',
      descriptionKey: 'components.map.examples.google.description',
      usageHtml: `<cyr-map [latitude]="48.8584" [longitude]="2.2945" [zoom]="16" label="Eiffel Tower, Paris" [provider]="google" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrMapComponent, cyrGoogleMapsProvider } from '@cyrvane/ui';

@Component({
  selector: 'app-map-google-example',
  imports: [CyrMapComponent],
  templateUrl: './map-google-example.html',
})
export class MapGoogleExample {
  readonly google = cyrGoogleMapsProvider;
}
`,
      keyboard: [],
    },
    {
      id: 'template',
      titleKey: 'components.map.examples.template.title',
      descriptionKey: 'components.map.examples.template.description',
      usageHtml: `<cyr-map [latitude]="-22.9519" [longitude]="-43.2105" [zoom]="17" label="Christ the Redeemer, Rio de Janeiro" [provider]="satellite" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrMapComponent, cyrMapProviderFromTemplate } from '@cyrvane/ui';

@Component({
  selector: 'app-map-template-example',
  imports: [CyrMapComponent],
  templateUrl: './map-template-example.html',
})
export class MapTemplateExample {
  readonly satellite = cyrMapProviderFromTemplate({
    name: 'Google Maps',
    embed: 'https://maps.google.com/maps?q={lat},{lng}&t=k&z={zoom}&output=embed',
    open: 'https://www.google.com/maps/@{lat},{lng},{zoom}z/data=!3m1!1e3',
  });
}
`,
      keyboard: [],
    },
    {
      id: 'key',
      titleKey: 'components.map.examples.key.title',
      descriptionKey: 'components.map.examples.key.description',
      usageHtml: `<label class="mb-3 flex max-w-sm flex-col gap-1 text-sm">
  API key
  <input
    class="h-9 rounded-md border border-border bg-background px-3"
    type="text"
    autocomplete="off"
    spellcheck="false"
    [value]="apiKey()"
    (change)="apiKey.set($any($event.target).value)"
  />
</label>
<cyr-map
  [latitude]="41.4036"
  [longitude]="2.1744"
  [zoom]="16"
  label="Sagrada Familia, Barcelona"
  [provider]="embedApi"
  [apiKey]="apiKey()"
/>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrMapComponent, cyrMapProviderFromTemplate } from '@cyrvane/ui';

@Component({
  selector: 'app-map-key-example',
  imports: [CyrMapComponent],
  templateUrl: './map-key-example.html',
})
export class MapKeyExample {
  readonly apiKey = signal('');
  readonly embedApi = cyrMapProviderFromTemplate({
    name: 'Google Maps',
    requiresKey: true,
    embed: 'https://www.google.com/maps/embed/v1/view?key={key}&center={lat},{lng}&zoom={zoom}',
    open: 'https://www.google.com/maps/search/?api=1&query={lat},{lng}',
  });
}
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.map.accessibility.screenReader',
    snippet: `<cyr-map [latitude]="40.4168" [longitude]="-3.7038" label="Puerta del Sol, Madrid" />`,
    keyboard: [],
    buttonKeyboard: [],
  },
};
