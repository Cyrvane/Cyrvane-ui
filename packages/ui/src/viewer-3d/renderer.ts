import type { CyrGltfMaterial, CyrGltfModel, CyrGltfTextureRef } from './gltf-loader';
import { determinant, lookAt, ortho, perspective, multiply, transformPoint, type Mat4, type Vec3 } from './math';
import type { CyrEnvironment } from './environment';
import { closeGl, openGl } from './gl-context';
import { IMAGE_HEADER_BYTES, cyrImagePixels } from './image-size';
import { cyrNodeBranch } from './raycast';
import { nodesUnder } from './tree';

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv0;
layout(location = 3) in vec2 aUv1;
uniform mat4 uModel;
uniform mat4 uViewProjection;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv0;
out vec2 vUv1;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vWorld = world.xyz;
  vNormal = transpose(inverse(mat3(uModel))) * aNormal;
  vUv0 = aUv0;
  vUv1 = aUv1;
  gl_Position = uViewProjection * world;
}`;

// Shared by the model and the ground: environment lookup, shadows and the final color.
const COMMON = `
const float PI = 3.14159265;
uniform highp sampler2DShadow uShadowMap;
uniform mat4 uLightMatrix;
uniform bool uShadows;
uniform float uShadowOffset;
uniform float uExposure;

// Reads the shadow map around a point, in a square of (2·reach + 1)² taps.
float shadowAt(vec3 world, vec3 normal, int reach, float spread) {
  if (!uShadows) return 1.0;
  vec4 p = uLightMatrix * vec4(world + normal * uShadowOffset, 1.0);
  vec3 c = p.xyz / p.w * 0.5 + 0.5;
  if (c.x <= 0.0 || c.y <= 0.0 || c.x >= 1.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
  vec2 texel = spread / vec2(textureSize(uShadowMap, 0));
  float sum = 0.0;
  float count = 0.0;
  for (int x = -reach; x <= reach; x++) {
    for (int y = -reach; y <= reach; y++) {
      sum += texture(uShadowMap, vec3(c.xy + vec2(x, y) * texel, c.z - 0.0008));
      count += 1.0;
    }
  }
  return sum / count;
}

// ACES filmic curve, fitted; it keeps the contrast of bright metals.
vec3 toneMap(vec3 color) {
  color *= uExposure / 0.6;
  const mat3 enter = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 leave = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  color = enter * color;
  color = (color * (color + 0.0245786) - 0.000090537) / (color * (0.983729 * color + 0.4329510) + 0.238081);
  color = clamp(leave * color, 0.0, 1.0);
  return pow(color, vec3(1.0 / 2.2));
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv0;
in vec2 vUv1;
uniform vec3 uCamera;
uniform vec4 uBaseColor;
uniform float uMetallic;
uniform float uRoughness;
uniform vec3 uEmissive;
uniform float uNormalScale;
uniform float uAlphaCutoff;
uniform int uAlphaMode;
uniform bool uHasNormals;
uniform vec3 uHighlight;
uniform sampler2D uBaseColorMap;
uniform sampler2D uMetalRoughMap;
uniform sampler2D uNormalMap;
uniform sampler2D uOcclusionMap;
uniform sampler2D uEmissiveMap;
uniform ivec4 uSets;      // base color, metal-rough, normal, emissive: -1 none, else UV set
uniform int uOcclusionSet;
uniform sampler2D uEnvMap;
uniform float uEnvLevels;
uniform float uEnvIntensity;
uniform float uEnvRotation;
uniform vec3 uSh[9];
uniform vec3 uLightDirection;
uniform vec3 uLightColor;
out vec4 outColor;
${COMMON}

vec2 uvFor(int set) { return set == 1 ? vUv1 : vUv0; }

// The environment turns around the vertical axis.
vec3 turn(vec3 d) {
  float c = cos(uEnvRotation);
  float s = sin(uEnvRotation);
  return vec3(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);
}

// Equirectangular lookup; rougher surfaces read blurrier levels.
vec3 environment(vec3 dir, float roughness) {
  vec3 d = turn(normalize(dir));
  vec2 uv = vec2(atan(d.x, -d.z) / (2.0 * PI) + 0.5, acos(clamp(d.y, -1.0, 1.0)) / PI);
  return textureLod(uEnvMap, uv, roughness * (uEnvLevels - 2.0)).rgb;
}

// Diffuse light of the environment, from its spherical harmonics.
vec3 irradiance(vec3 n) {
  vec3 d = turn(n);
  float x = d.x, y = d.y, z = d.z;
  return max(vec3(0.0),
    uSh[0] * 0.282095 +
    uSh[1] * 0.488603 * y + uSh[2] * 0.488603 * z + uSh[3] * 0.488603 * x +
    uSh[4] * 1.092548 * x * y + uSh[5] * 1.092548 * y * z + uSh[6] * 0.315392 * (3.0 * z * z - 1.0) +
    uSh[7] * 1.092548 * x * z + uSh[8] * 0.546274 * (x * x - y * y));
}

// Fitted split-sum term for the reflection, so no lookup table is needed.
vec2 reflectance(float roughness, float nv) {
  vec4 r = roughness * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  return vec2(-1.04, 1.04) * a + r.zw;
}

vec3 light(vec3 n, vec3 v, vec3 l, vec3 radiance, vec3 albedo, float metallic, float roughness, vec3 f0) {
  vec3 h = normalize(v + l);
  float nl = max(dot(n, l), 0.0);
  float nv = max(dot(n, v), 1e-4);
  float nh = max(dot(n, h), 0.0);
  float a = roughness * roughness;
  float a2 = a * a;
  float d = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
  float k = (roughness + 1.0) * (roughness + 1.0) / 8.0;
  float g = (nv / (nv * (1.0 - k) + k)) * (nl / (nl * (1.0 - k) + k));
  vec3 f = f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  vec3 specular = d * g * f / max(4.0 * nv * nl, 1e-4);
  vec3 diffuse = (1.0 - f) * (1.0 - metallic) * albedo / PI;
  return (diffuse + specular) * radiance * nl;
}

void main() {
  vec4 base = uBaseColor;
  if (uSets.x >= 0) base *= texture(uBaseColorMap, uvFor(uSets.x));
  if (uAlphaMode == 1 && base.a < uAlphaCutoff) discard;
  float metallic = uMetallic;
  float roughness = uRoughness;
  if (uSets.y >= 0) {
    vec4 mr = texture(uMetalRoughMap, uvFor(uSets.y));
    roughness *= mr.g;
    metallic *= mr.b;
  }
  roughness = clamp(roughness, 0.04, 1.0);

  vec3 dx = dFdx(vWorld);
  vec3 dy = dFdy(vWorld);
  vec3 n = uHasNormals ? normalize(vNormal) : normalize(cross(dx, dy));
  if (!gl_FrontFacing) n = -n;
  vec3 geometric = n;
  if (uSets.z >= 0) {
    // Tangent frame from screen derivatives, so models need no tangents.
    vec2 uv = uvFor(uSets.z);
    vec2 du = dFdx(uv);
    vec2 dv = dFdy(uv);
    vec3 t = dx * dv.y - dy * du.y;
    vec3 b = dy * du.x - dx * dv.x;
    float scale = inversesqrt(max(dot(t, t), dot(b, b)) + 1e-12);
    mat3 tbn = mat3(t * scale, b * scale, n);
    vec3 m = texture(uNormalMap, uv).xyz * 2.0 - 1.0;
    m.xy *= uNormalScale;
    n = normalize(tbn * m);
  }

  vec3 v = normalize(uCamera - vWorld);
  vec3 albedo = base.rgb;
  vec3 f0 = mix(vec3(0.04), albedo, metallic);
  float shadow = shadowAt(vWorld, geometric, 1, 1.5);
  vec3 color = light(n, v, uLightDirection, uLightColor * shadow, albedo, metallic, roughness, f0);

  float nv = max(dot(n, v), 1e-4);
  vec3 fresnel = f0 + (max(vec3(1.0 - roughness), f0) - f0) * pow(1.0 - nv, 5.0);
  vec2 ab = reflectance(roughness, nv);
  vec3 diffuse = (1.0 - fresnel) * (1.0 - metallic) * albedo * irradiance(n);
  vec3 specular = environment(reflect(-v, n), roughness) * (f0 * ab.x + ab.y);
  float occlusion = uOcclusionSet >= 0 ? texture(uOcclusionMap, uvFor(uOcclusionSet)).r : 1.0;
  // Shade also dims the light of the environment a little, which reads as depth.
  color += (diffuse * mix(0.55, 1.0, shadow) + specular * mix(0.75, 1.0, shadow)) * occlusion * uEnvIntensity;

  vec3 emissive = uEmissive;
  if (uSets.w >= 0) emissive *= texture(uEmissiveMap, uvFor(uSets.w)).rgb;
  color += emissive;
  color = toneMap(color);
  color = mix(color, uHighlight, length(uHighlight) > 0.0 ? 0.45 : 0.0);
  outColor = vec4(color, uAlphaMode == 2 ? base.a : 1.0);
}`;

// Depth only, from the light or from above; masked materials keep their holes.
const DEPTH_VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 2) in vec2 aUv0;
uniform mat4 uModel;
uniform mat4 uViewProjection;
out vec2 vUv0;
void main() {
  vUv0 = aUv0;
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
}`;

const DEPTH_FRAGMENT = `#version 300 es
precision mediump float;
in vec2 vUv0;
uniform sampler2D uBaseColorMap;
uniform float uAlphaCutoff;
uniform bool uMask;
void main() {
  if (uMask && texture(uBaseColorMap, vUv0).a < uAlphaCutoff) discard;
}`;

const GROUND_VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
uniform mat4 uViewProjection;
out vec3 vWorld;
void main() {
  vWorld = aPosition;
  gl_Position = uViewProjection * vec4(aPosition, 1.0);
}`;

// A see-through floor that only darkens: the cast shadow plus a soft contact shadow, read from a
// depth map taken from above. Black with alpha, so any page or CSS background shows through.
const GROUND_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vWorld;
uniform sampler2D uTopMap;
uniform mat4 uTopMatrix;
uniform float uTopEye;
uniform float uTopNear;
uniform float uTopRange;
uniform vec3 uCenter;
uniform float uExtent;
uniform float uContactHeight;
out vec4 outColor;
${COMMON}

float contact(vec2 uv, float below, float radius) {
  float sum = 0.0;
  for (int i = 0; i < 16; i++) {
    // Golden-angle spiral, even coverage of the disc.
    float r = sqrt((float(i) + 0.5) / 16.0) * radius;
    float a = float(i) * 2.39996;
    float depth = texture(uTopMap, uv + vec2(cos(a), sin(a)) * r).r;
    float height = below - (uTopNear + depth * uTopRange);
    sum += depth < 1.0 && height > 0.0 ? 1.0 - smoothstep(0.0, uContactHeight, height) : 0.0;
  }
  return sum / 16.0;
}

void main() {
  float fade = 1.0 - smoothstep(0.45, 1.0, length(vWorld.xz - uCenter.xz) / uExtent);
  vec4 top = uTopMatrix * vec4(vWorld, 1.0);
  vec2 uv = top.xy / top.w * 0.5 + 0.5;
  float below = uTopEye - vWorld.y;
  float near = contact(uv, below, 0.012);
  float wide = contact(uv, below, 0.045);
  float occlusion = max(near, wide * 0.85);
  float shaded = 1.0 - shadowAt(vWorld, vec3(0.0, 1.0, 0.0), 2, 2.0);
  float alpha = clamp(max(occlusion * 0.75, shaded * 0.5), 0.0, 1.0) * fade;
  outColor = vec4(0.0, 0.0, 0.0, alpha);
}`;

interface GpuPrimitive {
  vao: WebGLVertexArrayObject;
  count: number;
  indexType: number | null;
  material: CyrGltfMaterial;
}

/** Where the camera looks from: angles in radians around the target. */
export interface CyrOrbit {
  yaw: number;
  pitch: number;
  distance: number;
  target: Vec3;
}

export interface CyrRenderOptions {
  hidden: ReadonlySet<number>;
  selected: number | null;
  exposure: number;
  /** Clear color as linear RGBA 0..1; alpha 0 keeps the page background. */
  background: [number, number, number, number];
  fov: number;
  /** The light casts shadows on the model and the ground. */
  shadows: boolean;
  /** A see-through floor under the model that catches its shadows. */
  ground: boolean;
  environmentIntensity: number;
  /** Turn of the environment around the vertical axis, in radians. */
  environmentRotation: number;
}

interface DepthTarget {
  framebuffer: WebGLFramebuffer;
  texture: WebGLTexture;
  size: number;
  matrix: Mat4;
}

/**
 * Pixels the textures of a model can add up to: 24 of 4096 x 4096, some 2 GB with their smaller copies.
 * A plain image of that size takes a few KB in the file, and a file can hold a thousand.
 */
const MAX_TEXTURE_PIXELS = 24 * 4096 * 4096;
/** Images read and decoded at the same time. */
const IMAGES_AT_ONCE = 6;
/** Images that arrive within this time are drawn together: each frame draws the whole model again. */
const IMAGES_FRAME_MS = 100;

const SHADOW_SIZE = 2048;
const TOP_SIZE = 512;
/** Light of the key that casts shadows: strong with the studio, softer over a photo that has its own sun. */
const KEY_STUDIO = [3.2, 3.1, 2.95];
const KEY_IMAGE = [1.6, 1.6, 1.6];

/** Draws a glTF model with WebGL2. */
export class CyrGltfRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly depthProgram: WebGLProgram;
  private readonly groundProgram: WebGLProgram;
  private readonly uniforms = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private readonly attributes: Record<string, number> = { aPosition: 0, aNormal: 1, aUv0: 2, aUv1: 3 };
  private meshes: GpuPrimitive[][] = [];
  private textures: (WebGLTexture | null)[] = [];
  private buffers: WebGLBuffer[] = [];
  private model: CyrGltfModel | null = null;
  private readonly white: WebGLTexture;
  private environment: CyrEnvironment | null = null;
  private envTexture: WebGLTexture | null = null;
  private shadowMap: DepthTarget | null = null;
  private topMap: DepthTarget | null = null;
  /** What the depth maps were drawn for; they are redrawn only when it changes. */
  private depthKey = '';
  private depthHidden: ReadonlySet<number> | null = null;
  private depthModel: CyrGltfModel | null = null;
  private ground: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer } | null = null;
  private bounds = { center: [0, 0, 0] as Vec3, radius: 1, floor: 0 };

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = openGl(canvas, { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) {
      throw new Error('WebGL2 is not available');
    }
    this.gl = gl;
    this.program = this.link(VERTEX, FRAGMENT);
    this.depthProgram = this.link(DEPTH_VERTEX, DEPTH_FRAGMENT);
    this.groundProgram = this.link(GROUND_VERTEX, GROUND_FRAGMENT);
    this.white = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.white);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  }

  private link(vertex: string, fragment: string): WebGLProgram {
    const gl = this.gl;
    const compile = (type: number, source: string): WebGLShader => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error');
      }
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Program error');
    }
    return program;
  }

  private uniform(name: string, program = this.program): WebGLUniformLocation | null {
    let map = this.uniforms.get(program);
    if (!map) {
      map = new Map();
      this.uniforms.set(program, map);
    }
    if (!map.has(name)) {
      map.set(name, this.gl.getUniformLocation(program, name));
    }
    return map.get(name)!;
  }

  /** Uploads the lighting of an environment, with one texture level per blur. */
  setEnvironment(environment: CyrEnvironment): void {
    const gl = this.gl;
    if (this.envTexture) gl.deleteTexture(this.envTexture);
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    environment.levels.forEach((level, index) =>
      gl.texImage2D(gl.TEXTURE_2D, index, gl.RGBA16F, level.width, level.height, 0, gl.RGBA, gl.FLOAT, level.data),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, environment.levels.length - 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.envTexture = texture;
    this.environment = environment;
    this.depthKey = '';
  }

  /** Uploads the geometry; textures follow as they load, calling `onTexture` each time. */
  setModel(model: CyrGltfModel, onTexture: () => void): void {
    this.clear();
    this.model = model;
    const gl = this.gl;
    const center = [0, 1, 2].map((k) => (model.min[k] + model.max[k]) / 2) as Vec3;
    const radius = Math.hypot(model.max[0] - model.min[0], model.max[1] - model.min[1], model.max[2] - model.min[2]) / 2 || 1;
    this.bounds = { center, radius, floor: model.min[1] };
    this.createGround();
    // Primitives that share their data share its copy in the graphics card.
    const uploaded = new Map<number, Map<ArrayBufferView, WebGLBuffer>>([
      [gl.ARRAY_BUFFER, new Map()],
      [gl.ELEMENT_ARRAY_BUFFER, new Map()],
    ]);
    const upload = (data: ArrayBufferView, target: number): void => {
      const known = uploaded.get(target)!.get(data);
      if (known) {
        gl.bindBuffer(target, known);
        return;
      }
      const buffer = gl.createBuffer()!;
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      uploaded.get(target)!.set(data, buffer);
      this.buffers.push(buffer);
    };
    this.meshes = model.meshes.map((mesh) =>
      mesh.primitives.map((primitive) => {
        const vao = gl.createVertexArray()!;
        gl.bindVertexArray(vao);
        const attribute = (name: string, data: Float32Array | undefined, size: number, fallback: number[]): void => {
          const location = this.attributes[name];
          if (location < 0) return;
          if (data) {
            upload(data, gl.ARRAY_BUFFER);
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
          } else {
            gl.disableVertexAttribArray(location);
            gl.vertexAttrib4f(location, fallback[0], fallback[1], fallback[2] ?? 0, 1);
          }
        };
        attribute('aPosition', primitive.positions, 3, [0, 0, 0]);
        attribute('aNormal', primitive.normals, 3, [0, 1, 0]);
        attribute('aUv0', primitive.uvs[0], 2, [0, 0]);
        attribute('aUv1', primitive.uvs[1], 2, [0, 0]);
        let indexType: number | null = null;
        if (primitive.indices) {
          upload(primitive.indices, gl.ELEMENT_ARRAY_BUFFER);
          indexType =
            primitive.indices instanceof Uint32Array ? gl.UNSIGNED_INT : primitive.indices instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE;
        }
        gl.bindVertexArray(null);
        return {
          vao,
          count: primitive.indices ? primitive.indices.length : primitive.positions.length / 3,
          indexType,
          material: model.materials[primitive.material],
          hasNormals: !!primitive.normals,
        } as GpuPrimitive & { hasNormals: boolean };
      }),
    );

    this.textures = model.images.map(() => null);
    this.loadTextures(model, onTexture);
  }

  /** Decodes the images of the materials, each file once and a few at a time, up to the pixels a model can take. */
  private loadTextures(model: CyrGltfModel, onTexture: () => void): void {
    // Color textures are sRGB; the others hold data.
    const color = new Set<number>();
    const data = new Set<number>();
    for (const material of model.materials) {
      for (const ref of [material.baseColorTexture, material.emissiveTexture]) if (ref) color.add(ref.image);
      for (const ref of [material.metallicRoughnessTexture, material.normalTexture, material.occlusionTexture]) if (ref) data.add(ref.image);
    }
    // Images that share a file, by the format of their texture. The color ones go first: they matter
    // the most when there is no room for all.
    const files = new Map<Blob | string, Map<boolean, number[]>>();
    for (const index of new Set([...color, ...data])) {
      const source = model.images[index];
      const formats = files.get(source) ?? new Map<boolean, number[]>();
      const srgb = color.has(index);
      files.set(source, formats.set(srgb, [...(formats.get(srgb) ?? []), index]));
    }

    // Masked materials cut holes in the shadows, which are only drawn again for their images.
    const masks = new Set(
      model.materials.flatMap(({ alphaMode, baseColorTexture }) => (alphaMode === 'MASK' && baseColorTexture ? [baseColorTexture.image] : [])),
    );
    let waiting = false;
    const show = (): void => {
      if (waiting) return;
      waiting = true;
      setTimeout(() => {
        waiting = false;
        if (this.model === model) onTexture();
      }, IMAGES_FRAME_MS);
    };

    let room = MAX_TEXTURE_PIXELS;
    let unmeasured: Promise<void> = Promise.resolve();
    const load = async (source: Blob | string, formats: ReadonlyMap<boolean, number[]>): Promise<void> => {
      const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source;
      const pixels = cyrImagePixels(await blob.slice(0, IMAGE_HEADER_BYTES).arrayBuffer());
      const decode = async (): Promise<void> => {
        let taken = (pixels ?? 0) * formats.size;
        if (this.model !== model || taken > room) return;
        room -= taken;
        let bitmap: ImageBitmap;
        try {
          bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' });
        } catch (error) {
          room += taken;
          throw error;
        }
        // What the file did not say, or said wrong.
        const more = bitmap.width * bitmap.height * formats.size - taken;
        if (this.model === model && !(more > room)) {
          taken += more;
          room -= more;
          for (const [srgb, indices] of formats) {
            const texture = this.createTexture(bitmap, srgb);
            for (const index of indices) {
              this.textures[index] = texture;
              if (masks.has(index)) this.depthKey = '';
            }
          }
          show();
        }
        bitmap.close();
      };
      // An image of unknown size is decoded with no other of its kind, so at most one is too large.
      await (pixels === null ? (unmeasured = unmeasured.then(decode, decode)) : decode());
    };
    const queue = [...files];
    const next = async (): Promise<void> => {
      for (let file = queue.shift(); file && this.model === model; file = queue.shift()) {
        // A missing image, or one with no room left, leaves the material with its factors only.
        await load(...file).catch(() => undefined);
      }
    };
    for (let i = 0; i < IMAGES_AT_ONCE; i++) void next();
  }

  private createTexture(bitmap: ImageBitmap, srgb: boolean): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return texture;
  }

  /** Camera position and matrices for an orbit. */
  camera(orbit: CyrOrbit, fov: number): { eye: Vec3; viewProjection: Mat4 } {
    const { yaw, pitch, distance, target } = orbit;
    const eye: Vec3 = [
      target[0] + distance * Math.cos(pitch) * Math.sin(yaw),
      target[1] + distance * Math.sin(pitch),
      target[2] + distance * Math.cos(pitch) * Math.cos(yaw),
    ];
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const projection = perspective(fov, aspect, Math.max(distance / 1000, 0.001), distance * 100);
    return { eye, viewProjection: multiply(projection, lookAt(eye, target, [0, 1, 0])) };
  }

  render(orbit: CyrOrbit, options: CyrRenderOptions): void {
    const gl = this.gl;
    const model = this.model;
    if (model && (options.shadows || options.ground)) this.drawDepth(model, options);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...options.background);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!model) return;
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.program);
    const { eye, viewProjection } = this.camera(orbit, options.fov);
    const environment = this.environment;
    const light = this.lightDirection(options);
    gl.uniformMatrix4fv(this.uniform('uViewProjection'), false, viewProjection);
    gl.uniform3fv(this.uniform('uCamera'), eye);
    gl.uniform1f(this.uniform('uExposure'), options.exposure);
    gl.uniform3fv(this.uniform('uLightDirection'), light);
    gl.uniform3fv(this.uniform('uLightColor'), environment?.fromImage ? KEY_IMAGE : KEY_STUDIO);
    gl.uniform1f(this.uniform('uEnvIntensity'), environment ? options.environmentIntensity : 0);
    gl.uniform1f(this.uniform('uEnvRotation'), -options.environmentRotation);
    gl.uniform1f(this.uniform('uEnvLevels'), environment?.levels.length ?? 1);
    gl.uniform3fv(this.uniform('uSh'), environment?.sh ?? new Float32Array(27));
    this.bindShadows(this.program, options);
    ['uBaseColorMap', 'uMetalRoughMap', 'uNormalMap', 'uOcclusionMap', 'uEmissiveMap'].forEach((name, unit) =>
      gl.uniform1i(this.uniform(name), unit),
    );
    gl.uniform1i(this.uniform('uEnvMap'), 6);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.envTexture ?? this.white);

    // Collect what to draw, with the selected branch marked.
    const opaque: { node: number; primitive: GpuPrimitive; selected: boolean; depth: number }[] = [];
    const blended: typeof opaque = [];
    const branch = options.selected === null ? null : cyrNodeBranch(model, options.selected);
    for (const index of this.visible(model, options)) {
      const node = model.nodes[index];
      if (node.mesh === undefined) continue;
      const center = transformPoint(node.world, 0, 0, 0);
      const depth = Math.hypot(center[0] - eye[0], center[1] - eye[1], center[2] - eye[2]);
      for (const primitive of this.meshes[node.mesh] ?? []) {
        (primitive.material.alphaMode === 'BLEND' ? blended : opaque).push({ node: index, primitive, selected: !!branch?.has(index), depth });
      }
    }
    blended.sort((a, b) => b.depth - a.depth);

    gl.disable(gl.BLEND);
    gl.depthMask(true);
    for (const item of opaque) this.draw(item.node, item.primitive, item.selected);
    // The floor goes between: under the solid parts, and seen through the glass.
    if (options.ground && this.ground && this.topMap && eye[1] > this.bounds.floor + this.bounds.radius * 0.01) {
      this.drawGround(viewProjection, options);
      gl.useProgram(this.program);
    }
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const item of blended) this.draw(item.node, item.primitive, item.selected);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  /** Nodes to draw, in the order of the file. */
  private visible(model: CyrGltfModel, options: CyrRenderOptions): number[] {
    return nodesUnder(model, model.roots, (index) => options.hidden.has(index));
  }

  /** Where the shadow light comes from, turned with the environment. */
  private lightDirection(options: CyrRenderOptions): Vec3 {
    const [x, y, z] = this.environment?.light ?? [0.45, 0.71, 0.54];
    const c = Math.cos(options.environmentRotation);
    const s = Math.sin(options.environmentRotation);
    return [c * x + s * z, y, -s * x + c * z];
  }

  private bindShadows(program: WebGLProgram, options: CyrRenderOptions): void {
    const gl = this.gl;
    const shadows = options.shadows && !!this.shadowMap;
    gl.uniform1i(this.uniform('uShadows', program), shadows ? 1 : 0);
    gl.uniform1i(this.uniform('uShadowMap', program), 5);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowMap?.texture ?? null);
    if (this.shadowMap) {
      gl.uniformMatrix4fv(this.uniform('uLightMatrix', program), false, this.shadowMap.matrix);
      // About two texels of the map, in scene units.
      gl.uniform1f(this.uniform('uShadowOffset', program), ((this.bounds.radius * 3) / SHADOW_SIZE) * 2);
    }
  }

  private depthTarget(size: number, compare: boolean): DepthTarget {
    const gl = this.gl;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    // Compared maps filter for free; plain depth must be read texel by texel.
    const filter = compare ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (compare) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    }
    const framebuffer = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return { framebuffer, texture, size, matrix: new Float32Array(16) };
  }

  /** Redraws the shadow map and the map from above when the model, its visibility or the light change. */
  private drawDepth(model: CyrGltfModel, options: CyrRenderOptions): void {
    const light = this.lightDirection(options);
    const key = `${light.map((v) => v.toFixed(4)).join()}|${options.shadows}|${options.ground}`;
    if (key === this.depthKey && this.depthHidden === options.hidden && this.depthModel === model) return;
    this.depthKey = key;
    this.depthHidden = options.hidden;
    this.depthModel = model;
    const gl = this.gl;
    // A map being drawn into must not stay bound for reading.
    for (const unit of [gl.TEXTURE5, gl.TEXTURE7]) {
      gl.activeTexture(unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    const { center, radius } = this.bounds;
    this.shadowMap ??= this.depthTarget(SHADOW_SIZE, true);
    this.topMap ??= this.depthTarget(TOP_SIZE, false);

    // The light sees a box a bit wider than the model, so long shadows still fit.
    const reach = radius * 1.5;
    const lightEye = center.map((v, k) => v + light[k] * radius * 2) as Vec3;
    const lightUp: Vec3 = Math.abs(light[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0];
    this.shadowMap.matrix = multiply(ortho(-reach, reach, -reach, reach, radius * 0.25, radius * 4), lookAt(lightEye, center, lightUp));
    const topEye: Vec3 = [center[0], center[1] + radius * 2, center[2]];
    this.topMap.matrix = multiply(ortho(-reach, reach, -reach, reach, radius * 0.25, radius * 4), lookAt(topEye, center, [0, 0, -1]));

    gl.useProgram(this.depthProgram);
    gl.uniform1i(this.uniform('uBaseColorMap', this.depthProgram), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    const visible = this.visible(model, options);
    for (const target of [this.shadowMap, this.topMap]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.viewport(0, 0, target.size, target.size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      // Pushes the depth back a little where surfaces face the light at a slant, against acne.
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(target === this.shadowMap ? 2 : 0, target === this.shadowMap ? 4 : 0);
      gl.uniformMatrix4fv(this.uniform('uViewProjection', this.depthProgram), false, target.matrix);
      for (const index of visible) {
        const node = model.nodes[index];
        if (node.mesh === undefined) continue;
        gl.uniformMatrix4fv(this.uniform('uModel', this.depthProgram), false, node.world);
        for (const primitive of this.meshes[node.mesh] ?? []) {
          // Glass lets the light through.
          if (primitive.material.alphaMode === 'BLEND') continue;
          const mask = primitive.material.alphaMode === 'MASK';
          gl.uniform1i(this.uniform('uMask', this.depthProgram), mask ? 1 : 0);
          gl.uniform1f(this.uniform('uAlphaCutoff', this.depthProgram), primitive.material.alphaCutoff);
          this.bindTexture(0, mask ? primitive.material.baseColorTexture : undefined);
          gl.bindVertexArray(primitive.vao);
          if (primitive.indexType === null) gl.drawArrays(gl.TRIANGLES, 0, primitive.count);
          else gl.drawElements(gl.TRIANGLES, primitive.count, primitive.indexType, 0);
        }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** A square under the model, at the height of its lowest point. */
  private createGround(): void {
    const gl = this.gl;
    const { center, radius, floor } = this.bounds;
    const e = radius * 1.6;
    const [x, z] = [center[0], center[2]];
    const positions = new Float32Array([x - e, floor, z - e, x - e, floor, z + e, x + e, floor, z - e, x + e, floor, z + e]);
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.ground = { vao, buffer };
  }

  private drawGround(viewProjection: Mat4, options: CyrRenderOptions): void {
    const gl = this.gl;
    const program = this.groundProgram;
    const { center, radius } = this.bounds;
    gl.useProgram(program);
    gl.uniformMatrix4fv(this.uniform('uViewProjection', program), false, viewProjection);
    this.bindShadows(program, options);
    gl.uniformMatrix4fv(this.uniform('uTopMatrix', program), false, this.topMap!.matrix);
    gl.uniform1f(this.uniform('uTopEye', program), center[1] + radius * 2);
    gl.uniform1f(this.uniform('uTopNear', program), radius * 0.25);
    gl.uniform1f(this.uniform('uTopRange', program), radius * 3.75);
    gl.uniform3fv(this.uniform('uCenter', program), center);
    gl.uniform1f(this.uniform('uExtent', program), radius * 1.6);
    gl.uniform1f(this.uniform('uContactHeight', program), radius * 0.35);
    gl.uniform1i(this.uniform('uTopMap', program), 7);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, this.topMap!.texture);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    // Alpha adds up as coverage, so the canvas stays see-through around the shadow.
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(this.ground!.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  private bindTexture(unit: number, ref: CyrGltfTextureRef | undefined): number {
    const gl = this.gl;
    const texture = ref ? this.textures[ref.image] : null;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture ?? this.white);
    if (texture) {
      const wrap = ref!.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    }
    return texture ? Math.min(ref!.texCoord, 1) : -1;
  }

  private draw(nodeIndex: number, primitive: GpuPrimitive, selected: boolean): void {
    const gl = this.gl;
    const material = primitive.material;
    const node = this.model!.nodes[nodeIndex];
    gl.uniformMatrix4fv(this.uniform('uModel'), false, node.world);
    gl.uniform4fv(this.uniform('uBaseColor'), material.baseColor);
    gl.uniform1f(this.uniform('uMetallic'), material.metallic);
    gl.uniform1f(this.uniform('uRoughness'), material.roughness);
    gl.uniform3fv(this.uniform('uEmissive'), material.emissive);
    gl.uniform1f(this.uniform('uNormalScale'), material.normalScale);
    gl.uniform1f(this.uniform('uAlphaCutoff'), material.alphaCutoff);
    gl.uniform1i(this.uniform('uAlphaMode'), material.alphaMode === 'MASK' ? 1 : material.alphaMode === 'BLEND' ? 2 : 0);
    gl.uniform1i(this.uniform('uHasNormals'), (primitive as GpuPrimitive & { hasNormals: boolean }).hasNormals ? 1 : 0);
    gl.uniform3fv(this.uniform('uHighlight'), selected ? [0.25, 0.55, 1] : [0, 0, 0]);
    const sets = [
      this.bindTexture(0, material.baseColorTexture),
      this.bindTexture(1, material.metallicRoughnessTexture),
      this.bindTexture(2, material.normalTexture),
      this.bindTexture(4, material.emissiveTexture),
    ];
    gl.uniform4iv(this.uniform('uSets'), sets);
    gl.uniform1i(this.uniform('uOcclusionSet'), this.bindTexture(3, material.occlusionTexture));
    // A mirrored node turns its triangles around: their front is the other side.
    gl.frontFace(determinant(node.world) < 0 ? gl.CW : gl.CCW);
    if (material.doubleSided) gl.disable(gl.CULL_FACE);
    else gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(primitive.vao);
    if (primitive.indexType === null) gl.drawArrays(gl.TRIANGLES, 0, primitive.count);
    else gl.drawElements(gl.TRIANGLES, primitive.count, primitive.indexType, 0);
    gl.bindVertexArray(null);
  }

  /** Forgets the model: the next frame is empty. */
  clear(): void {
    const gl = this.gl;
    for (const mesh of this.meshes) for (const primitive of mesh) gl.deleteVertexArray(primitive.vao);
    for (const buffer of this.buffers) gl.deleteBuffer(buffer);
    for (const texture of this.textures) if (texture) gl.deleteTexture(texture);
    if (this.ground) {
      gl.deleteVertexArray(this.ground.vao);
      gl.deleteBuffer(this.ground.buffer);
    }
    this.meshes = [];
    this.buffers = [];
    this.textures = [];
    this.ground = null;
    this.model = null;
    this.depthKey = '';
  }

  dispose(): void {
    this.clear();
    const gl = this.gl;
    for (const program of [this.program, this.depthProgram, this.groundProgram]) gl.deleteProgram(program);
    for (const target of [this.shadowMap, this.topMap]) {
      if (!target) continue;
      gl.deleteFramebuffer(target.framebuffer);
      gl.deleteTexture(target.texture);
    }
    if (this.envTexture) gl.deleteTexture(this.envTexture);
    gl.deleteTexture(this.white);
    closeGl(this.canvas, gl);
  }
}
