// Live examples of the Map page. The code of each class is the one shown in the docs.
import { Component, computed, input, signal } from '@angular/core';
import { CyrMapComponent, cyrGoogleMapsProvider, cyrMapProviderFromTemplate } from '@cyrvane/ui';

@Component({
  selector: 'app-map-basic-demo',
  imports: [CyrMapComponent],
  template: `<cyr-map [latitude]="-34.6037" [longitude]="-58.3816" [zoom]="15" label="Obelisk, Buenos Aires" />`,
})
export class MapBasicDemo {}

@Component({
  selector: 'app-map-places-demo',
  imports: [CyrMapComponent],
  template: `
    <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Offices">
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
    <cyr-map [latitude]="current().latitude" [longitude]="current().longitude" [zoom]="14" [label]="current().label" />
  `,
})
export class MapPlacesDemo {
  readonly places = [
    { label: 'Madrid', latitude: 40.4168, longitude: -3.7038 },
    { label: 'Mexico City', latitude: 19.4326, longitude: -99.1332 },
    { label: 'Montevideo', latitude: -34.9011, longitude: -56.1645 },
  ];
  readonly current = signal(this.places[0]);
}

@Component({
  selector: 'app-map-google-demo',
  imports: [CyrMapComponent],
  template: `
    <cyr-map [latitude]="48.8584" [longitude]="2.2945" [zoom]="16" label="Eiffel Tower, Paris" [provider]="google" />
  `,
})
export class MapGoogleDemo {
  readonly google = cyrGoogleMapsProvider;
}

@Component({
  selector: 'app-map-template-demo',
  imports: [CyrMapComponent],
  template: `
    <cyr-map [latitude]="-22.9519" [longitude]="-43.2105" [zoom]="17" label="Christ the Redeemer, Rio de Janeiro" [provider]="satellite" />
  `,
})
export class MapTemplateDemo {
  readonly satellite = cyrMapProviderFromTemplate({
    name: 'Google Maps',
    embed: 'https://maps.google.com/maps?q={lat},{lng}&t=k&z={zoom}&output=embed',
    open: 'https://www.google.com/maps/@{lat},{lng},{zoom}z/data=!3m1!1e3',
  });
}

@Component({
  selector: 'app-map-key-demo',
  imports: [CyrMapComponent],
  template: `
    <label class="mb-3 flex max-w-sm flex-col gap-1 text-sm">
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
    />
  `,
})
export class MapKeyDemo {
  readonly apiKey = signal('');
  readonly embedApi = cyrMapProviderFromTemplate({
    name: 'Google Maps',
    requiresKey: true,
    embed: 'https://www.google.com/maps/embed/v1/view?key={key}&center={lat},{lng}&zoom={zoom}',
    open: 'https://www.google.com/maps/search/?api=1&query={lat},{lng}',
  });
}

/** Live examples of the Map page. */
@Component({
  selector: 'app-map-demo',
  imports: [MapBasicDemo, MapPlacesDemo, MapGoogleDemo, MapTemplateDemo, MapKeyDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (current()) {
      @case ('places') {
        <app-map-places-demo />
      }
      @case ('google') {
        <app-map-google-demo />
      }
      @case ('template') {
        <app-map-template-demo />
      }
      @case ('key') {
        <app-map-key-demo />
      }
      @default {
        <app-map-basic-demo />
      }
    }
  `,
})
export class MapDemoComponent {
  readonly example = input('preview');
  protected readonly current = computed(() => this.example());
}
