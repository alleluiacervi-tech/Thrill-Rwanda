"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * One Imigongo panel in relief, hung like the piece of art it is: modest, on
 * clear space, never a background or a full-width band. The art is ridges
 * before it is colour, so the panel is computed as a surface, painted in the
 * three earths and lit low from one side. The light crosses it as the page is
 * scrolled and follows the pointer when there is one.
 *
 * It draws only when the light moves. The still underneath is what shows
 * without WebGL, without JavaScript, and with reduced motion.
 */

const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;    // canvas, in pixels
uniform float unit;   // width of one lozenge, in pixels
uniform vec2 light;   // where the light stands, 0 to 1 across the wall

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float cloth(vec2 p){ return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 19.0) * 0.15; }

// One rounded ridge between two grooves, across a stripe from 0 to 1.
float ridge(float f){ float e = min(f, 1.0 - f) * 2.0; return sqrt(clamp(1.0 - pow(1.0 - min(e * 1.35, 1.0), 2.0), 0.0, 1.0)); }

// Height in x; pigment in y: 0 black, 1 white, 2 red.
vec2 wall(vec2 q, float rows){
  // No hand draws a perfect line.
  q += (vec2(cloth(q * 2.6), cloth(q * 2.6 + 31.0)) - 0.5) * 0.034;
  float band = 0.62;
  float edge = min(q.y, rows - q.y);
  if (edge < band) {
    // Zigzag courses along the top and the foot.
    float tooth = abs(fract(q.x * 2.0) - 0.5) * 2.0;
    float s = (edge + tooth * 0.2) * 7.2;
    float k = floor(s);
    float m = mod(k, 4.0);
    float cut = smoothstep(band, band - 0.03, edge);
    return vec2(ridge(fract(s)) * cut, m == 0.0 ? 1.0 : (m == 2.0 ? 2.0 : 0.0));
  }
  // Lozenges locked together: the space between four of them is a fifth.
  // Stretched a little so that a whole number of them fits between the courses.
  float field = rows - band * 2.0;
  vec2 g = vec2(q.x, (q.y - band) / field * max(1.0, floor(field * 1.42 + 0.5)));
  vec2 a = abs(fract(g) - 0.5) * 2.0;
  float d = a.x + a.y;
  bool odd = d > 1.0;
  float r = (odd ? 2.0 - d : d) * 6.0;
  float k = floor(r);
  float pigment;
  if (odd) pigment = k < 1.0 ? 1.0 : (mod(k, 2.0) == 0.0 ? 1.0 : 0.0);
  else pigment = k < 1.0 ? 2.0 : (k == 4.0 ? 2.0 : (mod(k, 2.0) == 1.0 ? 0.0 : 1.0));
  float seam = smoothstep(0.0, 0.03, edge - band);
  return vec2(ridge(k < 1.0 ? 0.5 + r * 0.5 : fract(r)) * seam, pigment);
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float rows = size.y / unit;
  vec2 q = vec2((px.x - size.x * 0.5) / unit, px.y / unit);
  float e = 1.6 / unit;
  vec2 here = wall(q, rows);
  float tooth = noise(px * 0.55) * 0.05 + noise(q * 60.0) * 0.07;
  float h = here.x;
  float hx = wall(q + vec2(e, 0.0), rows).x - wall(q - vec2(e, 0.0), rows).x;
  float hy = wall(q + vec2(0.0, e), rows).x - wall(q - vec2(0.0, e), rows).x;
  float gx = noise(px * 0.5 + 3.0) - noise(px * 0.5);
  float gy = noise(px * 0.5 + 9.0) - noise(px * 0.5 + 5.0);
  vec3 n = normalize(vec3(-hx * 1.25 - gx * 0.16, -hy * 1.25 - gy * 0.16, 0.62));

  vec2 at = px / size;
  vec2 far = (light - at) * vec2(size.x / size.y, 1.0);
  vec3 l = normalize(vec3(far, 0.42));
  float raking = max(dot(n, l), 0.0);
  float pool = 1.0 / (1.0 + dot(far, far) * 0.95);

  vec3 paint = here.y < 0.5 ? vec3(0.115, 0.096, 0.082) : (here.y < 1.5 ? vec3(0.80, 0.765, 0.69) : vec3(0.47, 0.135, 0.07));
  // Earth pigment is never one flat colour.
  float wash = cloth(q * 5.0 + 11.0);
  paint *= 0.80 + wash * 0.40;
  paint += (tooth - 0.06) * 0.5;

  float groove = mix(0.10, 1.0, smoothstep(0.05, 0.62, h));
  vec3 c = paint * (0.30 + raking * (0.42 + pool * 0.62)) * groove;
  // The ridge tops of the black catch a little light, as polished earth does.
  c += pow(raking, 14.0) * pool * vec3(0.12, 0.105, 0.085);
  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(0.88)), 1.0);
}`;

function build(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  return {
    size: gl.getUniformLocation(program, "size"),
    unit: gl.getUniformLocation(program, "unit"),
    light: gl.getUniformLocation(program, "light"),
  };
}

export function ImigongoRelief({ className }: { className?: string }) {
  const boxRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    const at = gl && build(gl);
    if (!gl || !at) return;

    let frame = 0;
    let near = false;
    let hand: { x: number; y: number } | null = null;
    const now = { x: 0.1, y: 0.2 };

    const draw = () => {
      frame = 0;
      if (!near || !box.clientWidth) return;
      const rect = box.getBoundingClientRect();
      const passed = 1 - (rect.top + rect.height) / (window.innerHeight + rect.height);
      const goal = hand ?? { x: 0.02 + passed * 0.96, y: 0.18 + passed * 0.3 };
      now.x += (goal.x - now.x) * 0.12;
      now.y += (goal.y - now.y) * 0.12;
      gl.uniform2f(at.light, now.x, now.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.visibility = "visible";
      // Keeps drawing only until the light has arrived.
      if (Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.002) ask();
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const fit = () => {
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
      canvas.width = Math.round(box.clientWidth * dpr);
      canvas.height = Math.round(box.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, canvas.width, canvas.height);
      gl.uniform1f(at.unit, canvas.width / 3);
      ask();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = box.getBoundingClientRect();
      hand = { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
      ask();
    };
    const leave = () => {
      hand = null;
      ask();
    };
    const lost = (e: Event) => {
      e.preventDefault();
      near = false;
      canvas.style.visibility = "hidden";
    };

    const seen = new IntersectionObserver(([entry]) => {
      near = !!entry?.isIntersecting;
      ask();
    });
    const resized = new ResizeObserver(fit);
    seen.observe(box);
    resized.observe(box);
    window.addEventListener("scroll", ask, { passive: true });
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      window.removeEventListener("scroll", ask);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, []);

  return (
    <div ref={boxRef} className={cn("relative aspect-square overflow-hidden bg-[#1d1915] shadow-[0_2px_4px_rgb(29_25_21/0.25),0_28px_48px_-20px_rgb(29_25_21/0.45)]", className)}>
      <Image
        src="/media/photos/imigongo-panel.jpg"
        alt="An Imigongo panel: nested lozenges and zigzags in raised ridges, painted black, white and red"
        fill
        sizes="(min-width: 1024px) 26rem, 80vw"
        className="object-cover"
      />
      <canvas ref={canvasRef} aria-hidden className="invisible absolute inset-0 size-full" />
    </div>
  );
}
