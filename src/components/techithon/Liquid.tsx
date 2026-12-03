"use client";

import { useEffect, useRef } from "react";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Molten colour: domain-warped noise, swirled by the pointer, with a shockwave on every click.
const FRAG = `
precision mediump float;
uniform vec2 res, mouse, hit;
uniform float t, age;
uniform vec3 base, hot, sun;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/res.y, m=mouse/res.y, c=hit/res.y;
  vec2 d=uv-m; float pull=exp(-dot(d,d)*9.);
  float s=pull*2.6, cs=cos(s), sn=sin(s);
  uv=m+mat2(cs,-sn,sn,cs)*d;
  float r=length(uv-c), wave=exp(-pow((r-age*.9)*14.,2.))*max(0.,1.-age);
  uv+=normalize(uv-c+.0001)*wave*.12;
  vec2 q=vec2(fbm(uv*1.6+t*.07),fbm(uv*1.6+vec2(5.2,1.3)-t*.09));
  float f=fbm(uv*1.4+q*2.2+t*.05);
  // keep the left (where the words are) calm, let the right side boil
  // on tall phone screens the words cover the whole width, so keep the liquid gentler there
  float side=smoothstep(.15,.95,gl_FragCoord.x/res.x)*(res.x>res.y?1.:.4);
  vec3 col=base;
  col=mix(col,hot,smoothstep(.50,.56,f+pull*.18)*max(side,pull));
  col=mix(col,sun,smoothstep(.62,.66,f+q.x*.08+pull*.12)*max(side,pull));
  col=mix(col,sun,wave*.9);
  gl_FragColor=vec4(col,1.);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Full-bleed liquid background. If WebGL is unavailable the section's own colour simply shows. */
export function Liquid({ base, hot, sun }: { base: string; hot: string; sun: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const colors = useRef({ base, hot, sun });

  useEffect(() => { colors.current = { base, hot, sun }; }, [base, hot, sun]);

  useEffect(() => {
    const cv = canvas.current;
    const gl = cv?.getContext("webgl", { antialias: false, powerPreference: "low-power", preserveDrawingBuffer: true });
    if (!cv || !gl) return;
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.style.display = "none"; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const [uRes, uMouse, uHit, uT, uAge, uBase, uHot, uSun] = ["res", "mouse", "hit", "t", "age", "base", "hot", "sun"].map(u);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SCALE = 0.6; // render small and let the browser upscale: far cheaper, looks the same
    let raf = 0, tx = -999, ty = -999, mx = -999, my = -999, hx = 0, hy = 0, hitAt = -10;
    const t0 = performance.now();

    const local = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) * SCALE, (r.bottom - e.clientY) * SCALE];
    };
    const move = (e: PointerEvent) => { [tx, ty] = local(e); };
    const down = (e: PointerEvent) => { [hx, hy] = local(e); [tx, ty] = [hx, hy]; hitAt = (performance.now() - t0) / 1000; };

    const draw = () => {
      const w = Math.max(1, Math.round(cv.clientWidth * SCALE)), h = Math.max(1, Math.round(cv.clientHeight * SCALE));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      const t = (performance.now() - t0) / 1000;
      mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
      gl.uniform2f(uRes, w, h);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform2f(uHit, hx, hy);
      gl.uniform1f(uT, t);
      gl.uniform1f(uAge, t - hitAt);
      gl.uniform3f(uBase, ...rgb(colors.current.base));
      gl.uniform3f(uHot, ...rgb(colors.current.hot));
      gl.uniform3f(uSun, ...rgb(colors.current.sun));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };

    draw();
    // only animate while the hero is on screen
    const io = new IntersectionObserver(([en]) => {
      cancelAnimationFrame(raf);
      if (en.isIntersecting && !still) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", move); removeEventListener("pointerdown", down); };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
