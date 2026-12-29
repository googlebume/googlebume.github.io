import { Fliers, type Grid, type RGB } from './grid';

/** Where the camera is. Angles in radians. With all zeros one unit is one CSS pixel at height 0 */
export interface Pose { tilt: number; turn: number; roll: number; zoom: number; x: number; y: number }
export interface Frame { pose: Pose; ground: RGB; photo: readonly [x: number, y: number, w: number, h: number]; light: number; sun: readonly [number, number]; /** 0..1: the photo is on the floor too */ print: number; /** Moves and scales the finished picture, without a change of the perspective. `down` is in px, `size` keeps the point `y` (px above the centre) in its place */ slide?: { down: number; size: number; y: number } | undefined }

/** Pins of the bed are small: 8 sides are sufficient. Free pins are large */
const BED = 8, FREE = 14;
const vertex = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec4 a; // unit x, unit y, level, normal z
layout(location=1) in uint id; // the pins that the camera sees
uniform mat4 uView; uniform ivec2 uSize; uniform float uPitch; uniform sampler2D uState, uColor, uAt, uTint; uniform bool uFree;
out vec3 vPos, vN; out vec4 vCol, vK; // vK: shade, glow, height of the neighbours, kind (0 bed, 1 floor, 2 to 3 free pin from cap to foot)
void main(){
  ivec2 c = ivec2(int(id) % uSize.x, int(id) / uSize.x);
  float size = uPitch, foot = -uPitch * 4.; vec2 m; float top;
  if (uFree) {
    ivec2 f = ivec2(gl_InstanceID % 40, gl_InstanceID / 40); vec4 q = texelFetch(uAt, f, 0); vCol = vec4(texelFetch(uTint, f, 0).rgb, 0.);
    m = q.xy; top = q.z; size = q.w; foot = top - size * 2.4; vK = vec4(1., 0., -1e4, a.z < .5 ? 3. : 2.);
  } else {
    vec4 s = texelFetch(uState, c, 0); vCol = texelFetch(uColor, c, 0); vK = vec4(s.gba, 0.);
    m = (vec2(c) - .5 * vec2(uSize - 1)) * uPitch; top = s.r;
  }
  // A pin with the photo is almost square, thus no dark corners stay between the caps
  float r = size * mix(.475, .5, vCol.a) * mix(1., 1. / max(max(abs(a.x), abs(a.y)), .5), vCol.a * .86), bevel = size * .15;
  float z = a.z < .5 ? foot : a.z < 1.5 ? top - bevel : top; float w = a.z > 1.5 ? mix(.74, .9, vCol.a) : 1.;
  vPos = vec3(m + a.xy * r * w, z); vN = vec3(a.xy * sqrt(max(0., 1. - a.w * a.w)), a.w);
  // Level 5 is the floor below all pins
  if (a.z > 4.5) { vPos = vec3(a.xy * .5 * uPitch * vec2(uSize), -uPitch * 3.4); vN = vec3(0., 0., 1.); vCol = vec4(0.); vK = vec4(1., 0., 0., 1.); }
  gl_Position = uView * vec4(vPos, 1.);
}`;
const fragment = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 vPos, vN; in vec4 vCol, vK;
uniform sampler2D uState, uPhoto; uniform vec2 uSpan; uniform float uPitch, uLight, uPrint; uniform vec2 uSun; uniform vec3 uEye, uGround; uniform vec4 uRect;
out vec4 o;
vec3 lin(vec3 c){ return c * c * (c * .305 + .682) + c * .0125; }
vec3 srgb(vec3 c){ c = max(c, 0.); return max(1.055 * pow(c, vec3(.41667)) - .055, 0.); }
float H(vec2 p){ return texture(uState, p / uSpan + .5).r; }
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vPos), L = normalize(vec3(-.52 + uSun.x, .58 + uSun.y, .66));
  vec2 uv = (vPos.xy - uRect.xy) / uRect.zw; uv.y = 1. - uv.y;
  vec3 base = lin(mix(vCol.rgb, texture(uPhoto, uv).rgb, vCol.a));
  // Deep between the pins it is dark: a shadow does not change it
  float ao0 = vK.x / (1. + max(0., vK.z - vPos.z) / uPitch * .85), sh = ao0 > .3 ? 0. : 1.; vec2 dir = L.xy / L.z;
  if (vK.w < 1.5 && ao0 > .3) for (int i = 1; i < 6; i++) { float s = uPitch * .52 * float(i * i) + uPitch * .35; float over = H(vPos.xy + dir * s) - (vPos.z + s); sh = max(sh, smoothstep(0., uPitch * .5 + s * .22, over)); }
  float near = vK.z, ao = ao0;
  // The foot of a free pin is darker: the other free pins are near
  if (vK.w > 1.5) ao *= mix(1., .3, clamp(vK.w - 2., 0., 1.));
  float d = max(dot(N, L), 0.) * (1. - sh * .86) * mix(vK.x, 1., .35) * (vK.w > 1.5 ? ao : 1.);
  // The photo has its own light: a flat cap keeps the same exposure for each position of the sun
  d = mix(d, d / L.z * .42, vCol.a); ao = mix(ao, max(ao, .62), vCol.a);
  vec3 sky = mix(vec3(.30, .32, .37), vec3(.62, .66, .72), N.z * .5 + .5);
  vec3 c = base * (sky * ao + vec3(1.5, 1.42, 1.32) * d) * uLight;
  // A long soft light makes a stripe on each cap
  vec3 R = reflect(-V, N); float soft = smoothstep(.80, .97, dot(R, L)); float fres = pow(1. - max(dot(N, V), 0.), 4.);
  c += (soft * .20 * (1. - sh) + fres * .12 * ao) * mix(1., .25, vCol.a) * uLight;
  c = mix(c, base * 1.9 + .02, vK.y * smoothstep(-uPitch * 2., uPitch * .2, vPos.z - near + uPitch));
  vec3 g = lin(uGround);
  if (vK.w == 1.) c = mix(g * .1, lin(texture(uPhoto, uv).rgb) * .62, uPrint);
  // Far pins and the edge of the bed go into the colour of the ground
  vec2 edge = abs(vPos.xy / uSpan) * 2.;
  c = mix(c, g, max(smoothstep(1.05, 1.9, length(uEye - vPos) / length(uEye)), smoothstep(.72, .97, max(edge.x, edge.y))));
  o = vec4(srgb(c), 1.);
}`;

/** One draw call: all pins. Raw WebGL 2, without a 3D library */
export class Renderer {
  readonly #gl: WebGL2RenderingContext; readonly #program: WebGLProgram; readonly #at = new Map<string, WebGLUniformLocation | null>();
  readonly #state: WebGLTexture; readonly #color: WebGLTexture; readonly #photo: WebGLTexture; readonly #at3: WebGLTexture; readonly #tint: WebGLTexture; readonly #ids: WebGLBuffer; readonly #count: number; readonly #free: number; #caps = 0; #seen = new Uint32Array(0); #w = 0; #h = 0;
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('No WebGL 2');
    this.#gl = gl; const p = (this.#program = gl.createProgram()!);
    for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link'); gl.useProgram(p);
    // Side wall, bevel, cap. The walls and the bevel have their own normals
    const v: number[] = [], e: number[] = []; let sides = BED;
    const ring = (level: number, nz: number): number => { const at = v.length / 4; for (let i = 0; i < sides; i++) { const t = (i / sides) * Math.PI * 2; v.push(Math.cos(t), Math.sin(t), level, nz); } return at; };
    const band = (a: number, b: number): void => { for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; e.push(a + i, a + j, b + i, b + i, a + j, b + j); } };
    const pin = (): void => { const top = ring(2, 0.93); for (let i = 1; i < sides - 1; i++) e.push(top, top + i, top + i + 1); band(ring(1, 0.35), top); this.#caps = e.length; band(ring(0, 0), ring(1, 0)); };
    pin(); const caps = this.#caps; this.#count = e.length; sides = FREE; pin(); this.#caps = caps; this.#free = e.length - this.#count;
    const floor = v.length / 4; v.push(-1, -1, 5, 1, 1, -1, 5, 1, 1, 1, 5, 1, -1, 1, 5, 1); e.push(floor, floor + 1, floor + 2, floor, floor + 2, floor + 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(e), gl.STATIC_DRAW);
    this.#ids = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.#ids); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_INT, 0, 0); gl.vertexAttribDivisor(1, 1);
    const tex = (unit: number, name: string, filter: number): WebGLTexture => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.uniform1i(this.#u(name), unit); return t; };
    this.#state = tex(0, 'uState', gl.LINEAR); this.#color = tex(1, 'uColor', gl.NEAREST); this.#photo = tex(2, 'uPhoto', gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([171, 174, 179, 255]));
    this.#at3 = tex(3, 'uAt', gl.NEAREST); this.#tint = tex(4, 'uTint', gl.NEAREST);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  #u(name: string): WebGLUniformLocation | null { if (!this.#at.has(name)) this.#at.set(name, this.#gl.getUniformLocation(this.#program, name)); return this.#at.get(name)!; }
  setPhoto(img: TexImageSource): void { const gl = this.#gl; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.#photo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameteri(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  resize(w: number, h: number, dpr: number): void { this.#w = w; this.#h = h; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W) this.canvas.width = W; if (this.canvas.height !== H) this.canvas.height = H; this.#gl.viewport(0, 0, this.canvas.width, this.canvas.height); }
  draw(g: Grid, f: Frame, fly?: Fliers): void {
    const gl = this.#gl, { pose: p } = f, F = 1 / Math.tan(0.24), D = (this.#h / 2) * F / p.zoom;
    // Camera: move, roll, turn, tilt, step back. Column-major matrices are written out by hand
    const [cz, sz, cy, sy, cx, sx] = [Math.cos(p.roll), Math.sin(p.roll), Math.cos(p.turn), Math.sin(p.turn), Math.cos(p.tilt), Math.sin(p.tilt)];
    const r = [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy] as const;
    const tx = -(r[0] * p.x + r[3] * p.y), ty = -(r[1] * p.x + r[4] * p.y), tz = -(r[2] * p.x + r[5] * p.y) - D;
    const n = D * 0.15, far = D * 5, A = F * this.#h / this.#w, C = (far + n) / (n - far), E = (2 * far * n) / (n - far);
    const m = new Float32Array([A * r[0], F * r[1], C * r[2], -r[2], A * r[3], F * r[4], C * r[5], -r[5], A * r[6], F * r[7], C * r[8], -r[8], A * tx, F * ty, C * tz + E, -tz]);
    if (f.slide) { const { down, size, y } = f.slide, s = ((1 - size) * y - down) / (this.#h / 2); for (let i = 0; i < 16; i += 4) { m[i]! *= size; m[i + 1] = m[i + 1]! * size + m[i + 3]! * s; } }
    const eye = [0, 1, 2].map((i) => -(r[i * 3]! * tx + r[i * 3 + 1]! * ty + r[i * 3 + 2]! * tz));
    gl.uniformMatrix4fv(this.#u('uView'), false, m); gl.uniform3f(this.#u('uEye'), eye[0]!, eye[1]!, eye[2]!);
    gl.uniform2i(this.#u('uSize'), g.cols, g.rows); gl.uniform2f(this.#u('uSpan'), g.cols * g.pitch, g.rows * g.pitch); gl.uniform1f(this.#u('uPitch'), g.pitch);
    gl.uniform3f(this.#u('uGround'), ...f.ground); gl.uniform4f(this.#u('uRect'), ...f.photo); gl.uniform1f(this.#u('uLight'), f.light); gl.uniform1f(this.#u('uPrint'), f.print); gl.uniform2f(this.#u('uSun'), f.sun[0], f.sun[1]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.#state); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, g.cols, g.rows, 0, gl.RGBA, gl.FLOAT, g.state);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.#color); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, g.cols, g.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, g.color);
    gl.uniform1i(this.#u('uFree'), 0); gl.clearColor(f.ground[0], f.ground[1], f.ground[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // All caps first, then the walls: the caps hide most walls, and the depth test removes them before the shader
    const seen = this.#cull(g, m); gl.drawElementsInstanced(gl.TRIANGLES, this.#caps, gl.UNSIGNED_SHORT, 0, seen); gl.drawElementsInstanced(gl.TRIANGLES, this.#count - this.#caps, gl.UNSIGNED_SHORT, this.#caps * 2, seen);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, (this.#count + this.#free) * 2);
    if (!fly) return;
    const rows = Math.ceil(fly.n / Fliers.COLS);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.#at3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, Fliers.COLS, rows, 0, gl.RGBA, gl.FLOAT, fly.seen);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.#tint); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Fliers.COLS, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, fly.color);
    gl.uniform1i(this.#u('uFree'), 1); gl.drawElementsInstanced(gl.TRIANGLES, this.#free, gl.UNSIGNED_SHORT, this.#count * 2, fly.n);
  }
  /** The bed is larger than the screen, because the camera turns. Only the pins on the screen go to the graphics device */
  #cull(g: Grid, m: Float32Array): number {
    if (this.#seen.length !== g.n) this.#seen = new Uint32Array(g.n);
    const s = this.#seen, { x, y, h, n } = g, [a, b, , c, d, e, , f, i, j, , k, tx, ty, , tw] = m as unknown as number[]; let to = 0;
    for (let q = 0; q < n; q++) {
      const X = x[q]!, Y = y[q]!, Z = h[q]!, w = (c! * X + f! * Y + k! * Z + tw!) * 1.06;
      if (Math.abs(a! * X + d! * Y + i! * Z + tx!) < w && Math.abs(b! * X + e! * Y + j! * Z + ty!) < w) s[to++] = q;
    }
    const gl = this.#gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.#ids); gl.bufferData(gl.ARRAY_BUFFER, s, gl.DYNAMIC_DRAW, 0, to); return to;
  }
}
