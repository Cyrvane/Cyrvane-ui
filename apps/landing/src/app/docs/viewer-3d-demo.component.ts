// Live examples of the docs pages. The code of each class is the one shown in the docs.
import { Component, input, signal } from '@angular/core';
import {
  CyrViewer3dComponent,
  type CyrGltfNode,
  type CyrViewer3dAnnotation,
  type CyrViewer3dPick,
} from '@cyrvane/ui';

@Component({
  selector: 'app-viewer-3d-basic-demo',
  imports: [CyrViewer3dComponent],
  template: `
    <cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover" autoRotate />
  `,
})
export class Viewer3dBasicDemo {}

@Component({
  selector: 'app-viewer-3d-inspector-demo',
  imports: [CyrViewer3dComponent],
  template: `
    <cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover" height="480px" inspector (selectionChange)="part.set($event?.name ?? '')" />
    <p class="m-0 mt-2 text-sm text-muted-foreground" role="status">{{ part() ? 'Selected: ' + part() : '' }}</p>
  `,
})
export class Viewer3dInspectorDemo {
  readonly part = signal('');
}

@Component({
  selector: 'app-viewer-3d-look-demo',
  imports: [CyrViewer3dComponent],
  template: `
    <cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover seen from the front" background="#0f172a" [exposure]="1.3" [yaw]="-20" [pitch]="8" [fov]="30" [controls]="false" />
  `,
})
export class Viewer3dLookDemo {}

@Component({
  selector: 'app-viewer-3d-environment-demo',
  imports: [CyrViewer3dComponent],
  template: `
    <cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover lit by a desert sky" environment="/hdr/goegap_1k.hdr" [environmentRotation]="270" background="linear-gradient(180deg, #9fc3e6 0%, #e8d8c0 60%, #c9a27a 100%)" />
  `,
})
export class Viewer3dEnvironmentDemo {}

@Component({
  selector: 'app-viewer-3d-annotations-demo',
  imports: [CyrViewer3dComponent],
  template: `
    <cyr-viewer-3d
      src="/3d/perseverance/scene.gltf"
      label="Perseverance Mars rover with numbered points of interest"
      height="480px"
      background="linear-gradient(180deg, #f3c9a0 0%, #d98a5a 45%, #8f3f24 100%)"
      environment="/hdr/goegap_1k.hdr"
      [environmentRotation]="270"
      [annotations]="points"
      [(activeAnnotation)]="active"
      (pick)="picked.set($event)"
    />
    <p class="m-0 mt-2 text-sm text-muted-foreground" role="status">
      {{ picked() ? 'Picked ' + picked()!.node + ' at ' + picked()!.position.join(', ') : 'Double-click the model to read a position.' }}
    </p>
  `,
})
export class Viewer3dAnnotationsDemo {
  readonly active = signal<number | null>(null);
  readonly picked = signal<CyrViewer3dPick | null>(null);
  readonly points: CyrViewer3dAnnotation[] = [
    { node: 'Mastcam_Z_cams_43', title: 'Mastcam-Z', description: 'Two zoom cameras at the top of the mast that take color and 3D pictures of the ground ahead.' },
    { node: 'turret_obj_22', title: 'Arm turret', description: 'The end of the robotic arm carries a drill and the instruments that study rocks up close.' },
    { node: 'hazcams_front_1', title: 'Hazard cameras', description: 'Look for rocks and slopes in front of the wheels while the rover drives on its own.' },
    { node: 'antenna_hg_30', title: 'High-gain antenna', description: 'A dish that points at Earth to send data without a relay.' },
    { node: 'antenna_uhf_29', title: 'UHF antenna', description: 'Sends most of the data through the spacecraft that orbit Mars.' },
    { node: 'rtg_28', title: 'Power source', description: 'Turns the heat of decaying plutonium into electricity, day and night.' },
    { node: 'RIMFAX_35', title: 'Ground radar', description: 'Sends radio waves into the ground to map the layers below the surface.' },
    { position: [1.1, 0.3, 0.9], title: 'Wheels (6)', description: 'Aluminum wheels with treads; each one has its own motor.' },
  ];
}

@Component({
  selector: 'app-viewer-3d-demo',
  imports: [Viewer3dBasicDemo, Viewer3dInspectorDemo, Viewer3dLookDemo, Viewer3dEnvironmentDemo, Viewer3dAnnotationsDemo],
  host: { class: 'block w-full' },
  template: `
    @switch (example()) {
      @case ('inspector') {
        <app-viewer-3d-inspector-demo />
      }
      @case ('look') {
        <app-viewer-3d-look-demo />
      }
      @case ('environment') {
        <app-viewer-3d-environment-demo />
      }
      @case ('preview') {
        <app-viewer-3d-annotations-demo />
      }
      @case ('annotations') {
        <app-viewer-3d-annotations-demo />
      }
      @default {
        <app-viewer-3d-basic-demo />
      }
    }
  `,
})
export class Viewer3dDemoComponent {
  readonly example = input('preview');
}
