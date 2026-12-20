import { useEffect, useRef } from "react";

/*
 * The hero backdrop: an endless ledger seen in perspective. Every entry is a redaction block.
 * A comparison line travels down the rows without opening any of them, and one entry per pass
 * slides out in vermilion, the same move as the mark.
 */
const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec3 ground = vec3(0.059, 0.055, 0.051);
  vec3 paper = vec3(0.150, 0.140, 0.128);
  vec3 ink = vec3(0.0);
  vec3 vermilion = vec3(0.910, 0.404, 0.290);

  // Pinhole view of a flat sheet, horizon above the top edge.
  float depth = 1.0 / (1.18 - uv.y);
  vec2 world = vec2((uv.x - 0.62) * depth * size.x / size.y * 3.2, depth * 5.0 + time * 0.18);
  world.x += world.y * 0.10;

  vec2 cell = floor(vec2(world.x / 1.9, world.y / 0.42));
  vec2 local = vec2(fract(world.x / 1.9), fract(world.y / 0.42));
  float aa = depth * depth * 9.0 / size.y;

  vec3 color = mix(ground, paper, 0.55);
  color += 0.07 * (1.0 - smoothstep(0.0, aa * 2.4, local.y));
  color += 0.035 * (1.0 - smoothstep(0.0, aa * 0.6, local.x));

  float cycle = floor(time / 6.0);
  float pass = fract(time / 6.0);
  float line = mix(14.0, 2.0, pass);
  float nearLine = 1.0 - smoothstep(0.0, 1.4, abs(uv.y * 16.0 - line));

  float chosen = step(0.93, hash(cell + cycle * 7.0));
  float out_ = chosen * smoothstep(0.35, 0.55, pass) * (1.0 - smoothstep(0.90, 1.0, pass));

  float width = 0.30 + 0.45 * hash(cell);
  float left = 0.10 + 0.16 * out_;
  float block = smoothstep(left - aa, left, local.x) * (1.0 - smoothstep(left + width, left + width + aa, local.x))
    * smoothstep(0.28 - aa * 2.0, 0.28, local.y) * (1.0 - smoothstep(0.72, 0.72 + aa * 2.0, local.y));
  block *= step(0.18, hash(cell + 3.1));

  vec3 entry = mix(ink, vermilion, out_);
  entry += (1.0 - out_) * nearLine * 0.13;
  color = mix(color, entry, block);

  float rule = 1.0 - smoothstep(0.0, 2.0 / size.y, abs(uv.y - line / 16.0));
  color = mix(color, vermilion, rule * 0.55);

  // Keep the reading side and the far edge quiet so text stays legible.
  float quiet = 0.35 + 0.65 * smoothstep(0.08, 0.42, abs(uv.x - 0.5));
  float fade = quiet * smoothstep(1.0, 0.55, uv.y) * smoothstep(0.0, 0.18, uv.y);
  gl_FragColor = vec4(mix(ground, color, fade), 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/** Draws into the canvas until the returned cleanup runs. Does nothing where WebGL is missing. */
function start(canvas: HTMLCanvasElement): (() => void) | undefined {
  const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
  const program = gl?.createProgram();
  if (!gl || !program) return undefined;
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) return undefined;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const sizeAt = gl.getUniformLocation(program, "size");
  const timeAt = gl.getUniformLocation(program, "time");

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;
  let frame = 0;

  const draw = (milliseconds: number) => {
    // Reduced motion gets one composed frame, mid-pass with an entry pulled out.
    gl.uniform1f(timeAt, still.matches ? 3.9 : milliseconds / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = visible && !still.matches ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(sizeAt, canvas.width, canvas.height);
    wake();
  });
  const onScreen = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (visible) wake();
  });
  resize.observe(canvas);
  onScreen.observe(canvas);
  still.addEventListener("change", wake);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    onScreen.disconnect();
    still.removeEventListener("change", wake);
  };
}

export default function SealedLedger() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => (canvas.current ? start(canvas.current) : undefined), []);
  return <canvas ref={canvas} className="ledger" aria-hidden="true" />;
}
