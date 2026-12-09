import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'viewer-3d',
  name: '3D Viewer',
  category: 'media',
  descriptionKey: 'components.viewer-3d.description',
  importStatement: `import { CyrViewer3dComponent, type CyrGltfNode, type CyrViewer3dAnnotation } from '@cyrvane/ui';`,
  selector: 'cyr-viewer-3d',
  usageHtml: `<cyr-viewer-3d src="/models/chair.glb" label="Oak chair" />`,
  api: [
    { name: 'src', type: `string`, defaultValue: `—`, descriptionKey: 'components.viewer-3d.api.src' },
    { name: 'label', type: `string`, defaultValue: `—`, descriptionKey: 'components.viewer-3d.api.label' },
    { name: 'height', type: `string`, defaultValue: `'420px'`, descriptionKey: 'components.viewer-3d.api.height' },
    { name: 'autoRotate', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.viewer-3d.api.autoRotate' },
    { name: 'inspector', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.viewer-3d.api.inspector' },
    { name: 'controls', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.viewer-3d.api.controls' },
    { name: 'background', type: `string`, defaultValue: `'transparent'`, descriptionKey: 'components.viewer-3d.api.background' },
    { name: 'exposure', type: `number`, defaultValue: `1`, descriptionKey: 'components.viewer-3d.api.exposure' },
    { name: 'shadows', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.viewer-3d.api.shadows' },
    { name: 'ground', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.viewer-3d.api.ground' },
    { name: 'environment', type: `string`, defaultValue: `''`, descriptionKey: 'components.viewer-3d.api.environment' },
    { name: 'environmentIntensity', type: `number`, defaultValue: `1`, descriptionKey: 'components.viewer-3d.api.environmentIntensity' },
    { name: 'environmentRotation', type: `number`, defaultValue: `0`, descriptionKey: 'components.viewer-3d.api.environmentRotation' },
    { name: 'yaw', type: `number`, defaultValue: `35`, descriptionKey: 'components.viewer-3d.api.yaw' },
    { name: 'pitch', type: `number`, defaultValue: `18`, descriptionKey: 'components.viewer-3d.api.pitch' },
    { name: 'fov', type: `number`, defaultValue: `40`, descriptionKey: 'components.viewer-3d.api.fov' },
    { name: 'class', type: `string`, defaultValue: `''`, descriptionKey: 'components.viewer-3d.api.class' },
    { name: 'annotations', type: `readonly CyrViewer3dAnnotation[]`, defaultValue: `[]`, descriptionKey: 'components.viewer-3d.api.annotations' },
    { name: 'activeAnnotation', type: `number | null`, defaultValue: `null`, descriptionKey: 'components.viewer-3d.api.activeAnnotation' },
    { name: 'annotationNav', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.viewer-3d.api.annotationNav' },
  ],
  emitters: [
    { name: 'loaded', parameters: 'CyrGltfModel', descriptionKey: 'components.viewer-3d.emitters.loaded' },
    { name: 'failed', parameters: 'Error', descriptionKey: 'components.viewer-3d.emitters.failed' },
    { name: 'selectionChange', parameters: 'CyrGltfNode | null', descriptionKey: 'components.viewer-3d.emitters.selectionChange' },
    { name: 'activeAnnotationChange', parameters: 'number | null', descriptionKey: 'components.viewer-3d.emitters.activeAnnotationChange' },
    { name: 'pick', parameters: 'CyrViewer3dPick', descriptionKey: 'components.viewer-3d.emitters.pick' },
  ],
  interfaces: [
    {
      name: 'CyrViewer3dAnnotation',
      descriptionKey: 'components.viewer-3d.interfaces.annotation.description',
      props: [
        { name: 'title', type: `string`, descriptionKey: 'components.viewer-3d.interfaces.annotation.title' },
        { name: 'description', type: `string | undefined`, descriptionKey: 'components.viewer-3d.interfaces.annotation.descriptionProp' },
        { name: 'position', type: `readonly [number, number, number] | undefined`, descriptionKey: 'components.viewer-3d.interfaces.annotation.position' },
        { name: 'node', type: `string | undefined`, descriptionKey: 'components.viewer-3d.interfaces.annotation.node' },
        { name: 'view', type: `{ yaw: number; pitch: number; distance?: number } | undefined`, descriptionKey: 'components.viewer-3d.interfaces.annotation.view' },
      ],
    },
    {
      name: 'CyrViewer3dPick',
      descriptionKey: 'components.viewer-3d.interfaces.pick.description',
      props: [
        { name: 'position', type: `[number, number, number]`, descriptionKey: 'components.viewer-3d.interfaces.pick.position' },
        { name: 'node', type: `string`, descriptionKey: 'components.viewer-3d.interfaces.pick.node' },
      ],
    },
  ],
  methods: [
    { name: 'stepAnnotation', parameters: 'step: 1 | -1', descriptionKey: 'components.viewer-3d.methods.stepAnnotation' },
    { name: 'resetView', parameters: '', descriptionKey: 'components.viewer-3d.methods.resetView' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.viewer-3d.examples.basic.title',
      descriptionKey: 'components.viewer-3d.examples.basic.description',
      usageHtml: `<cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover" autoRotate />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrViewer3dComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-viewer-3d-basic-example',
  imports: [CyrViewer3dComponent],
  templateUrl: './viewer-3d-basic-example.html',
})
export class Viewer3dBasicExample {}
`,
      keyboard: [],
    },
    {
      id: 'inspector',
      titleKey: 'components.viewer-3d.examples.inspector.title',
      descriptionKey: 'components.viewer-3d.examples.inspector.description',
      usageHtml: `<cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover" height="480px" inspector (selectionChange)="part.set($event?.name ?? '')" />
<p class="m-0 mt-2 text-sm text-muted-foreground" role="status">{{ part() ? 'Selected: ' + part() : '' }}</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrViewer3dComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-viewer-3d-inspector-example',
  imports: [CyrViewer3dComponent],
  templateUrl: './viewer-3d-inspector-example.html',
})
export class Viewer3dInspectorExample {
  readonly part = signal('');
}
`,
      keyboard: [],
    },
    {
      id: 'look',
      titleKey: 'components.viewer-3d.examples.look.title',
      descriptionKey: 'components.viewer-3d.examples.look.description',
      usageHtml: `<cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover seen from the front" background="#0f172a" [exposure]="1.3" [yaw]="-20" [pitch]="8" [fov]="30" [controls]="false" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrViewer3dComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-viewer-3d-look-example',
  imports: [CyrViewer3dComponent],
  templateUrl: './viewer-3d-look-example.html',
})
export class Viewer3dLookExample {}
`,
      keyboard: [],
    },
    {
      id: 'environment',
      titleKey: 'components.viewer-3d.examples.environment.title',
      descriptionKey: 'components.viewer-3d.examples.environment.description',
      usageHtml: `<cyr-viewer-3d src="/3d/perseverance/scene.gltf" label="Perseverance Mars rover lit by a desert sky" environment="/hdr/goegap_1k.hdr" [environmentRotation]="270" background="linear-gradient(180deg, #9fc3e6 0%, #e8d8c0 60%, #c9a27a 100%)" />`,
      usageTs: `import { Component } from '@angular/core';
import { CyrViewer3dComponent } from '@cyrvane/ui';

@Component({
  selector: 'app-viewer-3d-environment-example',
  imports: [CyrViewer3dComponent],
  templateUrl: './viewer-3d-environment-example.html',
})
export class Viewer3dEnvironmentExample {}
`,
      keyboard: [],
    },
    {
      id: 'annotations',
      titleKey: 'components.viewer-3d.examples.annotations.title',
      descriptionKey: 'components.viewer-3d.examples.annotations.description',
      usageHtml: `<cyr-viewer-3d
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
</p>`,
      usageTs: `import { Component, signal } from '@angular/core';
import { CyrViewer3dComponent, type CyrViewer3dAnnotation, type CyrViewer3dPick } from '@cyrvane/ui';

@Component({
  selector: 'app-viewer-3d-annotations-example',
  imports: [CyrViewer3dComponent],
  templateUrl: './viewer-3d-annotations-example.html',
})
export class Viewer3dAnnotationsExample {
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
`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.viewer-3d.accessibility.screenReader',
    keyboard: [
      { key: 'ArrowLeft', descriptionKey: 'components.viewer-3d.accessibility.arrowleft' },
      { key: 'ArrowUp', descriptionKey: 'components.viewer-3d.accessibility.arrowup' },
      { key: '+', descriptionKey: 'components.viewer-3d.accessibility.+' },
      { key: '-', descriptionKey: 'components.viewer-3d.accessibility.-' },
      { key: '0', descriptionKey: 'components.viewer-3d.accessibility.0' },
      { key: 'PageDown', descriptionKey: 'components.viewer-3d.accessibility.pagedown' },
      { key: 'PageUp', descriptionKey: 'components.viewer-3d.accessibility.pageup' },
      { key: 'Escape', descriptionKey: 'components.viewer-3d.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
