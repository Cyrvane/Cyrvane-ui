import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import { cn } from '../utils/cn';

/** Point and zoom that a map shows. */
export interface CyrMapView {
  latitude: number;
  longitude: number;
  /** Zoom level, from 1 (the world) to 20 (a building). */
  zoom: number;
  /** Name of the place, for the marker or the search of the service. */
  label?: string;
}

/** Credit that a map service asks to show next to its maps. */
export interface CyrMapAttribution {
  text: string;
  href: string;
}

/**
 * Map service. It builds the address of the embedded map and, optionally, of the full map
 * and the credit to show. Any service that offers an embeddable page fits here.
 */
export interface CyrMapProvider {
  /** Name shown in the link to the full map. */
  readonly name: string;
  /** When true, the map is not loaded until the component gets an `apiKey`. */
  readonly requiresKey?: boolean;
  embedUrl(view: CyrMapView, apiKey?: string): string;
  openUrl?(view: CyrMapView): string;
  readonly attribution?: CyrMapAttribution;
}

/** Options of `cyrMapProviderFromTemplate`. */
export interface CyrMapTemplateOptions {
  name: string;
  /** Address of the embedded map with `{lat}`, `{lng}`, `{zoom}`, `{label}` and `{key}`. */
  embed: string;
  /** Address of the full map, with the same placeholders. */
  open?: string;
  requiresKey?: boolean;
  attribution?: CyrMapAttribution;
}

function fill(template: string, view: CyrMapView, apiKey = ''): string {
  const values: Record<string, string> = {
    lat: `${view.latitude}`,
    lng: `${view.longitude}`,
    zoom: `${Math.round(view.zoom)}`,
    label: view.label ?? `${view.latitude},${view.longitude}`,
    key: apiKey,
  };
  return template.replace(/\{(lat|lng|zoom|label|key)\}/g, (_, name: string) => encodeURIComponent(values[name]));
}

/** Builds a provider from address templates, for services with or without a key. */
export function cyrMapProviderFromTemplate(options: CyrMapTemplateOptions): CyrMapProvider {
  const open = options.open;
  return {
    name: options.name,
    requiresKey: options.requiresKey,
    attribution: options.attribution,
    embedUrl: (view, apiKey) => fill(options.embed, view, apiKey),
    openUrl: open === undefined ? undefined : (view) => fill(open, view),
  };
}

/** OpenStreetMap: needs no key; its license asks to show the credit. */
export const cyrOpenStreetMapProvider: CyrMapProvider = {
  name: 'OpenStreetMap',
  attribution: { text: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
  embedUrl: (view) => {
    // The embed page takes a box: half a 256 px tile of width per zoom level, in degrees.
    const zoom = Math.min(Math.max(view.zoom, 1), 19);
    const lngSpan = (360 / 2 ** zoom) * 1.5;
    const latSpan = lngSpan * Math.cos((view.latitude * Math.PI) / 180) * 0.6;
    const box = [
      view.longitude - lngSpan,
      view.latitude - latSpan,
      view.longitude + lngSpan,
      view.latitude + latSpan,
    ].map((value) => value.toFixed(6));
    return `https://www.openstreetmap.org/export/embed.html?bbox=${box.join('%2C')}&layer=mapnik&marker=${view.latitude}%2C${view.longitude}`;
  },
  openUrl: (view) =>
    `https://www.openstreetmap.org/?mlat=${view.latitude}&mlon=${view.longitude}#map=${Math.round(view.zoom)}/${view.latitude}/${view.longitude}`,
};

/**
 * Google Maps. With an `apiKey` it uses the Maps Embed API; without one, the public embed
 * address, which needs no setup but has no service guarantee.
 */
export const cyrGoogleMapsProvider: CyrMapProvider = {
  name: 'Google Maps',
  embedUrl: (view, apiKey) => {
    const point = `${view.latitude},${view.longitude}`;
    const zoom = Math.round(view.zoom);
    if (apiKey) {
      return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(point)}&zoom=${zoom}`;
    }
    return `https://maps.google.com/maps?q=${encodeURIComponent(point)}&z=${zoom}&output=embed`;
  },
  openUrl: (view) => `https://www.google.com/maps/search/?api=1&query=${view.latitude},${view.longitude}`,
};

/**
 * Map of a place from its coordinates. It embeds the page of a map service, so it needs no
 * script: the service comes from `provider`, and `apiKey` goes to the services that use one.
 */
@Component({
  selector: 'cyr-map',
  template: `
    <div [class]="frameClasses()" [style.height]="height()">
      @if (src(); as url) {
        <iframe
          class="block size-full border-0"
          [src]="url"
          [title]="label()"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
      } @else {
        <div class="flex size-full items-center justify-center p-ui-4 text-center text-ui-sm text-muted-foreground">
          {{ missingKeyText() }}
        </div>
      }
    </div>
    @if (showLink() || provider().attribution) {
      <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-ui-xs text-muted-foreground">
        @if (provider().attribution; as credit) {
          <a class="underline-offset-2 hover:underline" [href]="credit.href" target="_blank" rel="noopener noreferrer">{{ credit.text }}</a>
        }
        @if (showLink() && openHref(); as href) {
          <a class="ms-auto font-medium text-foreground underline-offset-2 hover:underline" [href]="href" target="_blank" rel="noopener noreferrer">
            {{ linkText() }}
          </a>
        }
      </div>
    }
  `,
  host: { class: 'block' },
})
export class CyrMapComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly latitude = input.required<number>();
  readonly longitude = input.required<number>();
  readonly zoom = input(15);
  /** Name of the place. It titles the map for screen readers and goes to the marker. */
  readonly label = input.required<string>();
  readonly provider = input<CyrMapProvider>(cyrOpenStreetMapProvider);
  /**
   * Key of the service, for providers that use one. It reaches the browser, so it is public:
   * restrict it to your domains and to the embed API, and never pass a server key.
   */
  readonly apiKey = input<string | undefined>(undefined);
  readonly height = input('320px');
  /** Shows a link that opens the place in the full map. */
  readonly showLink = input(true);
  /** Text of the link; `{name}` is the name of the service. */
  readonly linkLabel = input('Open in {name}');
  readonly missingKeyLabel = input('{name} needs an API key to show the map.');
  readonly class = input('');

  protected readonly view = computed<CyrMapView>(() => ({
    latitude: this.latitude(),
    longitude: this.longitude(),
    zoom: this.zoom(),
    label: this.label(),
  }));

  protected readonly src = computed<SafeResourceUrl | null>(() => {
    const provider = this.provider();
    const key = this.apiKey()?.trim() || undefined;
    if (provider.requiresKey && key === undefined) {
      return null;
    }
    const url = provider.embedUrl(this.view(), key);
    // Only secure addresses reach the frame.
    if (!url.startsWith('https://')) {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  protected readonly openHref = computed(() => this.provider().openUrl?.(this.view()) ?? null);

  protected readonly linkText = computed(() => this.linkLabel().replace('{name}', this.provider().name));

  protected readonly missingKeyText = computed(() => this.missingKeyLabel().replace('{name}', this.provider().name));

  protected readonly frameClasses = computed(() =>
    cn('overflow-hidden rounded-md border border-border bg-muted', this.class()),
  );
}
