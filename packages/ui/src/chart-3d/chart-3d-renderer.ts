/**
 * WebGL2 drawing of the 3D charts: shapes repeated per item (spheres, boxes) in one call, a mesh
 * with a color per vertex (surfaces) and lines (grid, axes, wireframes). Simple, readable light:
 * ambient, diffuse from above the camera and a small highlight.
 */
import { closeGl, openGl } from '../viewer-3d/gl-context';
import type { Mat4, Vec3 } from '../viewer-3d/math';

const MESH_VERTEX = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec4 aColor;
in vec3 aOffset;
in vec3 aScale;
in vec4 aTint;
uniform mat4 uViewProjection;
uniform float uGrow;
uniform float uFloor;
uniform bool uSquash;
out vec3 vNormal;
out vec4 vColor;
out vec3 vWorld;
void main() {
  vec3 offset = aOffset;
  offset.y = uFloor + (offset.y - uFloor) * uGrow;
  vec3 local = aPosition * aScale;
  if (uSquash) {
    local.y *= uGrow;
  }
  vec3 world = offset + local;
  vWorld = world;
  vNormal = aNormal / max(abs(aScale), vec3(1e-4));
  vColor = aColor * aTint;
  gl_Position = uViewProjection * vec4(world, 1.0);
}`;

const MESH_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec4 vColor;
in vec3 vWorld;
uniform vec3 uEye;
uniform vec3 uLight;
out vec4 outColor;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  // Both faces lit, so a surface reads the same from below.
  if (dot(n, v) < 0.0) {
    n = -n;
  }
  float diffuse = max(dot(n, uLight), 0.0);
  float shine = pow(max(dot(n, normalize(uLight + v)), 0.0), 48.0) * 0.22;
  outColor = vec4(vColor.rgb * (0.46 + 0.58 * diffuse) + shine, vColor.a);
}`;

const LINE_VERTEX = `#version 300 es
in vec3 aPosition;
in vec4 aColor;
uniform mat4 uViewProjection;
uniform float uGrow;
uniform float uFloor;
out vec4 vColor;
void main() {
  vec3 world = aPosition;
  world.y = uFloor + (world.y - uFloor) * uGrow;
  vColor = aColor;
  gl_Position = uViewProjection * vec4(world, 1.0);
}`;

const LINE_FRAGMENT = `#version 300 es
precision highp float;
in vec4 vColor;
out vec4 outColor;
void main() {
  outColor = vColor;
}`;

/** Items drawn with one shape: 10 floats each, center (3), scale (3) and color (4, 0 to 1). */
export interface CyrChart3dInstances {
  readonly shape: 'sphere' | 'box';
  readonly data: Float32Array;
  readonly count: number;
}

/** Triangles with a color per vertex (4 floats, 0 to 1). */
export interface CyrChart3dMesh {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
  readonly indices: Uint32Array;
}

/** Pairs of points, each with its color (4 floats, 0 to 1). */
export interface CyrChart3dLines {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
}

export interface CyrChart3dDrawing {
  readonly instances?: CyrChart3dInstances;
  readonly mesh?: CyrChart3dMesh;
  /** Lines of the data, which grow with it (wireframes). */
  readonly lines?: CyrChart3dLines;
}

export interface CyrChart3dFrame {
  readonly viewProjection: Mat4;
  readonly eye: Vec3;
  readonly light: Vec3;
  /** Height of the floor, where the data grows from. */
  readonly floor: number;
  /** 0 to 1: how far the data has grown from the floor. */
  readonly grow: number;
  /** Size of the drawing buffer, in device pixels. */
  readonly width: number;
  readonly height: number;
}

interface Geometry {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint16Array;
}

function sphere(rings = 10, segments = 16): Geometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const theta = (r / rings) * Math.PI;
    for (let s = 0; s <= segments; s++) {
      const phi = (s / segments) * Math.PI * 2;
      positions.push(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * (segments + 1) + s;
      const b = a + segments + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  // On a unit sphere the normal is the position.
  return { positions: new Float32Array(positions), normals: new Float32Array(positions), indices: new Uint16Array(indices) };
}

function box(): Geometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const faces: [Vec3, Vec3, Vec3][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  for (const [normal, u, v] of faces) {
    const base = positions.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      positions.push(...[0, 1, 2].map((k) => (normal[k] + u[k] * a + v[k] * b) / 2));
      normals.push(...normal);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint16Array(indices) };
}

interface Drawn {
  readonly vao: WebGLVertexArrayObject;
  readonly buffers: WebGLBuffer[];
  readonly count: number;
  readonly instances: number;
  readonly indexType: number;
}

export class CyrChart3dRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly mesh: WebGLProgram;
  private readonly line: WebGLProgram;
  private readonly shapes: Record<'sphere' | 'box', { geometry: Geometry; buffers: WebGLBuffer[] }>;
  private data: { instances?: Drawn & { shape: 'sphere' | 'box' }; mesh?: Drawn; lines?: Drawn } = {};
  private guides?: Drawn;

  constructor(private readonly canvas: HTMLCanvasElement) {
    // Without WebGL2 there is no context to ask for (and some test environments complain if asked).
    const view = canvas.ownerDocument.defaultView as (Window & { WebGL2RenderingContext?: unknown }) | null;
    const gl = view?.WebGL2RenderingContext ? openGl(canvas, { antialias: true, alpha: true, premultipliedAlpha: false }) : null;
    if (!gl) {
      throw new Error('WebGL2 is not available');
    }
    this.gl = gl;
    this.mesh = this.program(MESH_VERTEX, MESH_FRAGMENT);
    this.line = this.program(LINE_VERTEX, LINE_FRAGMENT);
    const upload = (geometry: Geometry) => [
      this.buffer(gl.ARRAY_BUFFER, geometry.positions),
      this.buffer(gl.ARRAY_BUFFER, geometry.normals),
      this.buffer(gl.ELEMENT_ARRAY_BUFFER, geometry.indices),
    ];
    const sphereGeometry = sphere();
    const boxGeometry = box();
    this.shapes = {
      sphere: { geometry: sphereGeometry, buffers: upload(sphereGeometry) },
      box: { geometry: boxGeometry, buffers: upload(boxGeometry) },
    };
  }

  private program(vertex: string, fragment: string): WebGLProgram {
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

  private buffer(target: number, data: ArrayBufferView): WebGLBuffer {
    const gl = this.gl;
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data as ArrayBufferView<ArrayBuffer>, gl.STATIC_DRAW);
    return buffer;
  }

  private attribute(program: WebGLProgram, name: string, buffer: WebGLBuffer, size: number, stride = 0, offset = 0, divisor = 0): void {
    const gl = this.gl;
    const location = gl.getAttribLocation(program, name);
    if (location < 0) {
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(location, divisor);
  }

  private release(drawn: Drawn | undefined): void {
    if (drawn) {
      this.gl.deleteVertexArray(drawn.vao);
      drawn.buffers.forEach((buffer) => this.gl.deleteBuffer(buffer));
    }
  }

  private lines(lines: CyrChart3dLines): Drawn {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const positions = this.buffer(gl.ARRAY_BUFFER, lines.positions);
    const colors = this.buffer(gl.ARRAY_BUFFER, lines.colors);
    this.attribute(this.line, 'aPosition', positions, 3);
    this.attribute(this.line, 'aColor', colors, 4);
    gl.bindVertexArray(null);
    return { vao, buffers: [positions, colors], count: lines.positions.length / 3, instances: 0, indexType: 0 };
  }

  /** Replaces the data of the chart. */
  setDrawing(drawing: CyrChart3dDrawing): void {
    const gl = this.gl;
    this.release(this.data.instances);
    this.release(this.data.mesh);
    this.release(this.data.lines);
    this.data = {};
    if (drawing.instances && drawing.instances.count > 0) {
      const { shape, data, count } = drawing.instances;
      const { geometry, buffers } = this.shapes[shape];
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      this.attribute(this.mesh, 'aPosition', buffers[0], 3);
      this.attribute(this.mesh, 'aNormal', buffers[1], 3);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[2]);
      const items = this.buffer(gl.ARRAY_BUFFER, data);
      this.attribute(this.mesh, 'aOffset', items, 3, 40, 0, 1);
      this.attribute(this.mesh, 'aScale', items, 3, 40, 12, 1);
      this.attribute(this.mesh, 'aTint', items, 4, 40, 24, 1);
      gl.bindVertexArray(null);
      this.data.instances = { vao, buffers: [items], count: geometry.indices.length, instances: count, indexType: gl.UNSIGNED_SHORT, shape };
    }
    if (drawing.mesh && drawing.mesh.indices.length > 0) {
      const { positions, normals, colors, indices } = drawing.mesh;
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      const buffers = [this.buffer(gl.ARRAY_BUFFER, positions), this.buffer(gl.ARRAY_BUFFER, normals), this.buffer(gl.ARRAY_BUFFER, colors)];
      this.attribute(this.mesh, 'aPosition', buffers[0], 3);
      this.attribute(this.mesh, 'aNormal', buffers[1], 3);
      this.attribute(this.mesh, 'aColor', buffers[2], 4);
      buffers.push(this.buffer(gl.ELEMENT_ARRAY_BUFFER, indices));
      gl.bindVertexArray(null);
      this.data.mesh = { vao, buffers, count: indices.length, instances: 0, indexType: gl.UNSIGNED_INT };
    }
    if (drawing.lines && drawing.lines.positions.length > 0) {
      this.data.lines = this.lines(drawing.lines);
    }
  }

  /** Replaces the grid and the axes, which do not grow with the data. */
  setGuides(lines: CyrChart3dLines): void {
    this.release(this.guides);
    this.guides = lines.positions.length > 0 ? this.lines(lines) : undefined;
  }

  render(frame: CyrChart3dFrame): void {
    const gl = this.gl;
    gl.viewport(0, 0, frame.width, frame.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(this.mesh);
    const uniform = (name: string) => gl.getUniformLocation(this.mesh, name);
    gl.uniformMatrix4fv(uniform('uViewProjection'), false, frame.viewProjection);
    gl.uniform3fv(uniform('uEye'), frame.eye);
    gl.uniform3fv(uniform('uLight'), frame.light);
    gl.uniform1f(uniform('uGrow'), frame.grow);
    gl.uniform1f(uniform('uFloor'), frame.floor);
    const constant = (name: string, ...values: [number, number, number, number]) => {
      const location = gl.getAttribLocation(this.mesh, name);
      if (location >= 0) {
        gl.disableVertexAttribArray(location);
        gl.vertexAttrib4f(location, ...values);
      }
    };

    // Lines drawn over a surface stay in front of its faces.
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    const instances = this.data.instances;
    if (instances) {
      gl.bindVertexArray(instances.vao);
      constant('aColor', 1, 1, 1, 1);
      gl.uniform1i(uniform('uSquash'), instances.shape === 'box' ? 1 : 0);
      gl.drawElementsInstanced(gl.TRIANGLES, instances.count, instances.indexType, 0, instances.instances);
    }
    const mesh = this.data.mesh;
    if (mesh) {
      gl.bindVertexArray(mesh.vao);
      constant('aOffset', 0, 0, 0, 0);
      constant('aScale', 1, 1, 1, 0);
      constant('aTint', 1, 1, 1, 1);
      gl.uniform1i(uniform('uSquash'), 1);
      gl.drawElements(gl.TRIANGLES, mesh.count, mesh.indexType, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.useProgram(this.line);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.line, 'uViewProjection'), false, frame.viewProjection);
    gl.uniform1f(gl.getUniformLocation(this.line, 'uFloor'), frame.floor);
    if (this.data.lines) {
      gl.uniform1f(gl.getUniformLocation(this.line, 'uGrow'), frame.grow);
      gl.bindVertexArray(this.data.lines.vao);
      gl.drawArrays(gl.LINES, 0, this.data.lines.count);
    }
    if (this.guides) {
      gl.uniform1f(gl.getUniformLocation(this.line, 'uGrow'), 1);
      gl.bindVertexArray(this.guides.vao);
      gl.drawArrays(gl.LINES, 0, this.guides.count);
    }
    gl.bindVertexArray(null);
  }

  dispose(): void {
    this.release(this.data.instances);
    this.release(this.data.mesh);
    this.release(this.data.lines);
    this.release(this.guides);
    for (const shape of Object.values(this.shapes)) {
      shape.buffers.forEach((buffer) => this.gl.deleteBuffer(buffer));
    }
    this.gl.deleteProgram(this.mesh);
    this.gl.deleteProgram(this.line);
    closeGl(this.canvas, this.gl);
  }
}
