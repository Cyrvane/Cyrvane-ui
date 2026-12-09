// Draws an equirectangular (360°) image or video frame as seen from the center of the sphere, with WebGL.
// Each pixel casts a ray from the camera and reads the matching point of the frame, so there is no mesh.

const VERTEX = `
attribute vec2 aPos;
varying vec2 vPos;
void main() {
  vPos = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 vPos;
uniform sampler2D uFrame;
uniform float uYaw;
uniform float uPitch;
uniform float uTanHalfFov;
uniform float uAspect;
const float PI = 3.14159265359;
void main() {
  vec3 d = normalize(vec3(vPos.x * uTanHalfFov * uAspect, vPos.y * uTanHalfFov, -1.0));
  float cp = cos(uPitch);
  float sp = sin(uPitch);
  d = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);
  float cy = cos(uYaw);
  float sy = sin(uYaw);
  d = vec3(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy);
  float u = atan(d.x, -d.z) / (2.0 * PI) + 0.5;
  float v = 0.5 - asin(clamp(d.y, -1.0, 1.0)) / PI;
  gl_FragColor = texture2D(uFrame, vec2(u, v));
}`;

/** Where the camera looks: yaw and pitch in radians, and the vertical field of view in degrees. */
export interface CyrSphereView {
  yaw: number;
  pitch: number;
  fov: number;
}

export const CYR_SPHERE_DEFAULT_FOV = 75;
const MIN_FOV = 30;
const MAX_FOV = 100;
/** Degrees that the arrows turn the camera. */
const LOOK_STEP = 5;
/** Degrees of field of view that plus and minus change. */
const ZOOM_STEP = 10;

export const CYR_SPHERE_START: CyrSphereView = { yaw: 0, pitch: 0, fov: CYR_SPHERE_DEFAULT_FOV };

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/** A view turned to `yaw` and `pitch` in degrees, with the pitch and field of view kept in range. */
export function cyrSphereLookAt(yaw: number, pitch: number, fov: number): CyrSphereView {
  const limit = Math.PI / 2 - 0.01;
  const turn = toRad(yaw);
  return {
    yaw: Math.atan2(Math.sin(turn), Math.cos(turn)),
    pitch: Math.min(limit, Math.max(-limit, toRad(pitch))),
    fov: Math.min(MAX_FOV, Math.max(MIN_FOV, fov)),
  };
}

/** Narrows (`-1`) or widens (`1`) the field of view by one step. */
export function cyrSphereZoom(view: CyrSphereView, direction: -1 | 1): CyrSphereView {
  return cyrSphereLookAt(toDeg(view.yaw), toDeg(view.pitch), view.fov + direction * ZOOM_STEP);
}

/** Zoom level of a view, where the starting field of view is 1. */
export function cyrSphereZoomLevel(view: CyrSphereView): number {
  return CYR_SPHERE_DEFAULT_FOV / view.fov;
}

export function cyrSphereCanZoom(view: CyrSphereView, direction: -1 | 1): boolean {
  return direction < 0 ? view.fov > MIN_FOV : view.fov < MAX_FOV;
}

/**
 * The view after a key: the arrows look around, plus and minus zoom and 0 goes back to the start.
 * Returns `null` for any other key.
 */
export function cyrSphereKey(view: CyrSphereView, key: string): CyrSphereView | null {
  const yaw = toDeg(view.yaw);
  const pitch = toDeg(view.pitch);
  switch (key) {
    case 'ArrowLeft':
      return cyrSphereLookAt(yaw - LOOK_STEP, pitch, view.fov);
    case 'ArrowRight':
      return cyrSphereLookAt(yaw + LOOK_STEP, pitch, view.fov);
    case 'ArrowUp':
      return cyrSphereLookAt(yaw, pitch + LOOK_STEP, view.fov);
    case 'ArrowDown':
      return cyrSphereLookAt(yaw, pitch - LOOK_STEP, view.fov);
    case '+':
    case '=':
      return cyrSphereZoom(view, -1);
    case '-':
      return cyrSphereZoom(view, 1);
    case '0':
      return CYR_SPHERE_START;
    default:
      return null;
  }
}

/** The view after dragging `dx`, `dy` pixels from `start` over an area `height` pixels tall. */
export function cyrSphereDrag(start: CyrSphereView, dx: number, dy: number, height: number): CyrSphereView {
  // One area height of dragging turns the camera by its field of view.
  const perPixel = start.fov / Math.max(1, height);
  return cyrSphereLookAt(toDeg(start.yaw) - dx * perPixel, toDeg(start.pitch) + dy * perPixel, start.fov);
}

/** WebGL renderer of a 360° image or video. `create` returns `null` where WebGL is not available. */
export class CyrSphereRenderer {
  private readonly uniforms: Record<'yaw' | 'pitch' | 'tanHalfFov' | 'aspect', WebGLUniformLocation | null>;
  private readonly texture: WebGLTexture | null;
  private hasFrame = false;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGLRenderingContext,
    program: WebGLProgram,
  ) {
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    this.uniforms = {
      yaw: gl.getUniformLocation(program, 'uYaw'),
      pitch: gl.getUniformLocation(program, 'uPitch'),
      tanHalfFov: gl.getUniformLocation(program, 'uTanHalfFov'),
      aspect: gl.getUniformLocation(program, 'uAspect'),
    };
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    // Video frames are rarely a power of two: no mipmaps, and clamped edges.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  static create(canvas: HTMLCanvasElement): CyrSphereRenderer | null {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return null;
    const compile = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return null;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return new CyrSphereRenderer(canvas, gl, program);
  }

  /**
   * Draws the current frame of `source` (the video, or its poster before it plays) for `view` and returns whether a frame has been drawn yet.
   * Throws a `SecurityError` when the video comes from another origin without CORS, since WebGL cannot read it.
   */
  draw(source: HTMLVideoElement | HTMLImageElement, view: CyrSphereView): boolean {
    const { gl, canvas } = this;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const ready = source instanceof HTMLVideoElement ? source.readyState >= 2 : source.complete && source.naturalWidth > 0;
    if (ready) {
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      this.hasFrame = true;
    }
    gl.uniform1f(this.uniforms.yaw, view.yaw);
    gl.uniform1f(this.uniforms.pitch, view.pitch);
    gl.uniform1f(this.uniforms.tanHalfFov, Math.tan((view.fov * Math.PI) / 360));
    gl.uniform1f(this.uniforms.aspect, width / height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.hasFrame;
  }

  destroy(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
