"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * 等高线地形 Shader（WebGL2）
 * - 分形噪声生成缓慢漂移的地形高度场，按高度画出等高线（每 5 条一根计曲线）
 * - 鼠标位置会隆起一座「山」，像在地图上按下手指
 * - 颜色取自当前主题 CSS 变量，切换纸本/深墨主题时自动跟随
 * - 离开视口自动暂停，尊重减少动态偏好
 */

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2  u_res;
uniform float u_time;
uniform vec2  u_mouse;     // 0..1, 已平滑
uniform float u_mouseAmt;  // 0..1 鼠标在区域内的强度
uniform vec3  u_bg;
uniform vec3  u_line;
uniform vec3  u_accent;
uniform vec3  u_gold;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float noise(vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  float m = step(a.y, a.x);
  vec2 o = vec2(m, 1.0 - m);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
  return dot(n, vec3(70.0));
}
float fbm(vec2 p) {
  float f = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    f += a * noise(p);
    p = r * p * 2.02;
    a *= 0.5;
  }
  return f;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y) * 0.95;

  float t = u_time * 0.035;
  // 领域扭曲，让地形像缓慢流动的山脉
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3 - t)));
  float h = fbm(p + 1.6 * q + vec2(t * 0.6, -t * 0.4));

  // 鼠标隆起
  vec2 m = vec2(u_mouse.x * aspect, u_mouse.y) * 0.95;
  float d = distance(p, m);
  h += u_mouseAmt * 0.45 * exp(-d * d * 12.0);

  float levels = 11.0;
  float hv = h * levels;
  float fw = fwidth(hv);
  float f = fract(hv);
  float dist = min(f, 1.0 - f) / max(fw, 1e-4);
  float minor = 1.0 - smoothstep(0.0, 1.1, dist);

  float major5 = hv / 5.0;
  float fw5 = fwidth(major5);
  float f5 = fract(major5);
  float dist5 = min(f5, 1.0 - f5) / max(fw5, 1e-4);
  float major = 1.0 - smoothstep(0.0, 1.8, dist5);

  // 高程晕染：高处微染苔绿、低处微染暖金
  float tint = smoothstep(-0.4, 0.7, h);
  vec3 col = mix(u_bg, mix(u_gold, u_accent, tint), 0.07 + 0.05 * tint);

  vec3 lineCol = mix(u_line, u_accent, smoothstep(0.1, 0.6, h));
  col = mix(col, lineCol, minor * 0.13 + major * 0.3);

  // 鼠标处高亮一点暖金
  col = mix(col, u_gold, u_mouseAmt * 0.18 * exp(-d * d * 18.0) * (minor + major));

  // 四周渐隐融入画布
  float vx = smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x);
  float vy = smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.9, uv.y);
  float a = vx * vy;
  outColor = vec4(mix(u_bg, col, a), 1.0);
}`;

function readColor(name: string, fallback: [number, number, number]) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const m = raw.match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as [number, number, number];
}

export function TerrainContour({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(s));
      }
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = U("u_res"), uTime = U("u_time"), uMouse = U("u_mouse"), uAmt = U("u_mouseAmt");
    const uBg = U("u_bg"), uLine = U("u_line"), uAccent = U("u_accent"), uGold = U("u_gold");

    const applyTheme = () => {
      gl.uniform3fv(uBg, readColor("--bg-canvas", [0.965, 0.953, 0.925]));
      gl.uniform3fv(uLine, readColor("--ink-primary", [0.11, 0.106, 0.094]));
      gl.uniform3fv(uAccent, readColor("--accent-moss", [0.17, 0.26, 0.21]));
      gl.uniform3fv(uGold, readColor("--accent-ochre", [0.55, 0.42, 0.28]));
    };
    applyTheme();
    const themeObs = new MutationObserver(applyTheme);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const target = { x: 0.7, y: 0.6, amt: 0 };
    const cur = { x: 0.7, y: 0.6, amt: 0 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      if (inside) {
        target.x = x;
        target.y = y;
      }
      target.amt = inside ? 1 : 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      cur.amt += (target.amt - cur.amt) * 0.04;
      gl.uniform1f(uTime, reduce ? 8 : (now - start) / 1000 + 8);
      gl.uniform2f(uMouse, cur.x, cur.y);
      gl.uniform1f(uAmt, cur.amt);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      themeObs.disconnect();
      window.removeEventListener("pointermove", onMove);
      // 注意：不要 loseContext()——React 严格模式二次挂载会拿到同一个已销毁的上下文
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("block h-full w-full", className)}
    />
  );
}
