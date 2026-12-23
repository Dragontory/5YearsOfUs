import type { PaperMesh } from './paperMesh';

/** Where the sheet is drawn: its middle and its height on the canvas (CSS pixels). */
export interface PaperPlacement {
  readonly x: number;
  readonly y: number;
  /** CSS pixels per sheet height (the flat sheet is this tall). */
  readonly scale: number;
  readonly alpha: number;
}

/** How far the eye is from the sheet, in sheet heights (a gentle perspective). */
const EYE_DISTANCE = 3.2;
/** The back of the paper. */
const PAPER_BACK = [0.95, 0.92, 0.85] as const;
/** Larger textures are scaled down first (phones can't hold huge ones). */
const MAX_TEXTURE = 2048;

const VERTEX_SHADER = `
attribute vec3 aPosition;
attribute vec2 aUv;
attribute float aShade;
varying vec2 vUv;
varying float vShade;
void main() {
  vUv = aUv;
  vShade = aShade;
  gl_Position = vec4(aPosition, 1.0);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D uTexture;
uniform vec3 uBack;
uniform float uAlpha;
varying vec2 vUv;
varying float vShade;
void main() {
  vec3 color = gl_FrontFacing ? texture2D(uTexture, vUv).rgb : uBack;
  gl_FragColor = vec4(color * vShade * uAlpha, uAlpha);
}`;

/**
 * Draws a sheet of paper (a PaperMesh) with the letter's page as its texture, in WebGL,
 * on its own canvas over the page. Each triangle is shaded by how it faces the light,
 * so the creases show; the back of the paper is plain.
 */
export class PaperRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly positionBuffer: WebGLBuffer;
  private readonly uvBuffer: WebGLBuffer;
  private readonly shadeBuffer: WebGLBuffer;
  private readonly texture: WebGLTexture;
  private readonly locations: {
    readonly position: number;
    readonly uv: number;
    readonly shade: number;
    readonly alpha: WebGLUniformLocation | null;
    readonly back: WebGLUniformLocation | null;
  };
  private positions = new Float32Array(0);
  private shades = new Float32Array(0);
  private uvMesh: PaperMesh | null = null;

  /** A renderer on this canvas, or undefined where WebGL isn't available. */
  static create(canvas: HTMLCanvasElement): PaperRenderer | undefined {
    try {
      const gl = canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: true,
      });
      return gl ? new PaperRenderer(canvas, gl) : undefined;
    } catch {
      return undefined;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
    const program = gl.createProgram();
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Paper shader: ${gl.getProgramInfoLog(program) ?? 'link failed'}`);
    }
    this.program = program;
    this.positionBuffer = gl.createBuffer();
    this.uvBuffer = gl.createBuffer();
    this.shadeBuffer = gl.createBuffer();
    this.texture = gl.createTexture();
    this.locations = {
      position: gl.getAttribLocation(program, 'aPosition'),
      uv: gl.getAttribLocation(program, 'aUv'),
      shade: gl.getAttribLocation(program, 'aShade'),
      alpha: gl.getUniformLocation(program, 'uAlpha'),
      back: gl.getUniformLocation(program, 'uBack'),
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** The page to draw on the paper (scaled down if it's very large). */
  setPage(source: HTMLImageElement | HTMLCanvasElement): void {
    const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    const scale = Math.min(1, MAX_TEXTURE / Math.max(width, height, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext('2d')?.drawImage(source, 0, 0, canvas.width, canvas.height);
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Matches the canvas's pixels to its size on screen. */
  resize(): void {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(this.canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  /**
   * Draws the sheet: `points` from posePaper (sheet units), `shades` one per triangle
   * from shadeTriangles, placed and faded as `placement` says.
   */
  draw(
    mesh: PaperMesh,
    points: Float32Array,
    shades: Float32Array,
    placement: PaperPlacement,
  ): void {
    const { gl } = this;
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    const corners = mesh.triangles.length;
    if (this.positions.length !== corners * 3) {
      this.positions = new Float32Array(corners * 3);
      this.shades = new Float32Array(corners);
    }
    for (let k = 0; k < corners; k++) {
      const p = (mesh.triangles[k] ?? 0) * 3;
      const x = points[p] ?? 0;
      const y = points[p + 1] ?? 0;
      const z = points[p + 2] ?? 0;
      const near = EYE_DISTANCE / (EYE_DISTANCE - z);
      const screenX = placement.x + x * placement.scale * near;
      const screenY = placement.y + y * placement.scale * near;
      this.positions[k * 3] = (screenX / width) * 2 - 1;
      this.positions[k * 3 + 1] = 1 - (screenY / height) * 2;
      this.positions[k * 3 + 2] = Math.max(-1, Math.min(1, -z));
      this.shades[k] = shades[Math.floor(k / 3)] ?? 1;
    }
    if (this.uvMesh !== mesh) this.uploadUvs(mesh);

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (placement.alpha <= 0) return;
    gl.useProgram(this.program);
    gl.uniform1f(this.locations.alpha, placement.alpha);
    gl.uniform3f(this.locations.back, ...PAPER_BACK);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    this.attribute(this.positionBuffer, this.locations.position, this.positions, 3);
    this.attribute(this.shadeBuffer, this.locations.shade, this.shades, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuffer);
    gl.enableVertexAttribArray(this.locations.uv);
    gl.vertexAttribPointer(this.locations.uv, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, corners);
  }

  /** Empties the canvas. */
  clear(): void {
    const { gl } = this;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  destroy(): void {
    const { gl } = this;
    gl.deleteBuffer(this.positionBuffer);
    gl.deleteBuffer(this.uvBuffer);
    gl.deleteBuffer(this.shadeBuffer);
    gl.deleteTexture(this.texture);
    gl.deleteProgram(this.program);
  }

  private uploadUvs(mesh: PaperMesh): void {
    const corners = mesh.triangles.length;
    const uvs = new Float32Array(corners * 2);
    for (let k = 0; k < corners; k++) {
      const p = (mesh.triangles[k] ?? 0) * 2;
      uvs[k * 2] = mesh.uv[p] ?? 0;
      uvs[k * 2 + 1] = mesh.uv[p + 1] ?? 0;
    }
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    this.uvMesh = mesh;
  }

  private attribute(buffer: WebGLBuffer, location: number, data: Float32Array, size: number): void {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  }
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Paper shader: could not create a shader.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`Paper shader: ${gl.getShaderInfoLog(shader) ?? 'compile failed'}`);
  }
  return shader;
}
