"use client";

import { useEffect, useRef } from "react";

/**
 * The live backdrop behind the dark stage: a grid floor running to the horizon, with requests
 * travelling along it as points of light, and a faint aurora above. One fragment shader, no library.
 *
 * Decoration only. It starts after the page is idle, stops when off screen or in a hidden tab, and
 * leaves the CSS gradient underneath in place when WebGL is unavailable. On phones it does not even
 * create the WebGL context until the visitor first touches or scrolls, because compiling the shader
 * there can block the page for half a second. People who ask for reduced motion get one still frame.
 */

/** Wide screens with a mouse. Phones, including emulated ones that report a mouse, wait. */
const DESKTOP = "(min-width: 768px) and (pointer: fine)";

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
uniform vec2 r;
uniform float t;
uniform vec2 m;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / r;
  vec2 p = (gl_FragCoord.xy - 0.5 * r) / r.y;
  float horizon = -0.06 + m.y * 0.02;
  float y = p.y - horizon;
  vec3 col = vec3(0.024, 0.039, 0.075);

  if (y > 0.0) {
    // Aurora: three slow bands above the horizon.
    float a = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float band = y - 0.1 - 0.09 * fi - 0.05 * sin(p.x * 2.0 + t * 0.12 + fi * 1.9);
      a += smoothstep(0.22, 0.0, abs(band)) * (0.5 - 0.13 * fi);
    }
    vec3 tint = mix(vec3(0.06, 0.73, 0.51), vec3(0.22, 0.62, 0.9), smoothstep(0.1, 0.9, uv.x));
    col += a * tint * 0.22;
    // A few stars that breathe.
    vec2 cell = floor(gl_FragCoord.xy / 3.0);
    float s = hash(cell.x * 91.7 + cell.y * 13.1);
    col += step(0.9987, s) * (0.35 + 0.35 * sin(t * 1.5 + s * 60.0)) * smoothstep(0.02, 0.25, y);
  } else {
    // The floor, seen in perspective.
    float z = 0.3 / max(-y, 0.0008);
    float x = (p.x - m.x * 0.06) * z;
    float fog = exp(-z * 0.075);

    float gx = x * 1.1;
    float gz = z * 0.9 + t * 0.45;
    float dx = abs(fract(gx) - 0.5);
    float dz = abs(fract(gz) - 0.5);
    float wx = clamp(0.012 * z, 0.015, 0.45);
    float wz = clamp(0.02 * z * z * 0.08, 0.02, 0.45);
    float grid = max(smoothstep(0.5 - wx, 0.5, dx), smoothstep(0.5 - wz, 0.5, dz) * 0.7);
    col += vec3(0.05, 0.55, 0.38) * grid * fog * 0.55;

    // Requests: bright packets moving away along the lines.
    float lane = floor(gx + 0.5);
    float speed = 0.35 + 0.5 * hash(lane * 3.7);
    float run = fract(z * 0.08 - t * speed * 0.18 + hash(lane * 11.3));
    float packet = smoothstep(0.05, 0.0, run) * step(0.45, hash(lane * 5.1 + floor(z * 0.08 - t * speed * 0.18)));
    float near = smoothstep(0.5 - wx * 3.0, 0.5, dx);
    col += vec3(0.55, 1.0, 0.82) * packet * near * fog * 1.6;
  }

  // A glow along the horizon, and a darker left side where the headline sits.
  col += vec3(0.06, 0.6, 0.42) * exp(-abs(y) * 22.0) * 0.45;
  col *= mix(0.6, 1.0, smoothstep(-0.9, 0.35, p.x));
  col *= 1.0 - 0.35 * length(uv - 0.5);
  gl_FragColor = vec4(col, 1.0);
}`;

function start(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return () => {};

  const shader = (type: number, source: string) => {
    const created = gl.createShader(type)!;
    gl.shaderSource(created, source);
    gl.compileShader(created);
    return created;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);

  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "r");
  const time = gl.getUniformLocation(program, "t");
  const mouse = gl.getUniformLocation(program, "m");

  const fine = window.matchMedia(DESKTOP).matches;
  // The image is soft, so it is drawn below screen resolution and scaled up, more so on phones.
  const scale = Math.min(window.devicePixelRatio || 1, 1.5) * (fine ? 0.7 : 0.45);
  const resize = () => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let visible = true;
  let frame = 0;
  const began = performance.now();

  const draw = (now: number) => {
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    gl.uniform2f(resolution, canvas.width, canvas.height);
    gl.uniform1f(time, still ? 24 : (now - began) / 1000);
    gl.uniform2f(mouse, pointer.x, pointer.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = "";
  };
  const loop = (now: number) => {
    draw(now);
    frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const resume = () => {
    if (!still && !frame && visible && !document.hidden) frame = requestAnimationFrame(loop);
  };

  const sizes = new ResizeObserver(() => {
    resize();
    if (!frame) draw(performance.now());
  });
  sizes.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  });
  seen.observe(canvas);
  const onMove = (event: PointerEvent) => {
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
  };
  if (fine && !still) window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", resume);

  draw(performance.now());
  resume();

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    seen.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", resume);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

export function Backdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let stop = () => {};
    let idle = 0;
    const begin = () => {
      stop = start(element);
    };
    const later = () => {
      idle =
        typeof window.requestIdleCallback === "function"
          ? window.requestIdleCallback(begin, { timeout: 2000 })
          : window.setTimeout(begin, 400);
    };
    const wakeEvents = ["pointerdown", "scroll", "keydown"] as const;
    const wake = () => {
      for (const name of wakeEvents) window.removeEventListener(name, wake);
      later();
    };
    if (window.matchMedia(DESKTOP).matches) later();
    else for (const name of wakeEvents) window.addEventListener(name, wake, { passive: true });

    return () => {
      for (const name of wakeEvents) window.removeEventListener(name, wake);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      window.clearTimeout(idle);
      stop();
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="backdrop pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
