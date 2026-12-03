"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type ScenePalette = { pop: string; sun: string; paper: string; ink: string; a: string };

/** Blocky poster digits for '27, drawn as shapes (no font file needed). Units: a 6 x 10 grid per digit. */
function title27() {
  const poly = (pts: number[][], dx: number) => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x + dx, y) : s.moveTo(x + dx, y)));
    s.closePath();
    return s;
  };
  return [
    poly([[0, 10], [1.7, 10], [1.2, 6.6], [0, 6.6]], -2.6), // '
    poly([[0, 10], [6, 10], [6, 5.6], [2, 1.9], [6, 1.9], [6, 0], [0, 0], [0, 2.3], [4.1, 6.1], [4.1, 8.1], [0, 8.1]], 0), // 2
    poly([[0, 10], [6, 10], [6, 8.1], [2.7, 0], [0.6, 0], [4, 8.1], [0, 8.1]], 7.2), // 7
  ];
}

/**
 * The 3D wallpaper: a glossy '27 with shapes in orbit. It turns towards the pointer, and every click knocks the
 * orbit outwards before it springs back. Renders one still frame for people who prefer reduced motion.
 */
export default function Scene3D({ palette }: { palette: ScenePalette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const applyRef = useRef<(p: ScenePalette) => void>(() => {});

  useEffect(() => { applyRef.current(palette); }, [palette]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the coloured desktop behind still shows
    }
    const small = innerWidth < 768;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 24);
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(6, 9, 12);
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.35));

    const chrome = new THREE.MeshPhysicalMaterial({ metalness: 0.9, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.55, iridescenceIOR: 1.7 });
    const gloss = () => new THREE.MeshPhysicalMaterial({ roughness: 0.22, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 });
    const mPop = gloss(), mPaper = gloss(), mInk = gloss(), mSun = gloss();

    const geo = new THREE.ExtrudeGeometry(title27(), { depth: 2.4, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.38, bevelSegments: 6, curveSegments: 4 });
    geo.center();
    const title = new THREE.Mesh(geo, chrome);
    const group = new THREE.Group();
    group.add(title);
    scene.add(group);

    const geos: THREE.BufferGeometry[] = [geo,
      new THREE.TorusKnotGeometry(1.05, 0.36, 180, 24), new THREE.SphereGeometry(1.05, 48, 48), new RoundedBoxGeometry(1.8, 1.8, 1.8, 6, 0.38),
      new THREE.TorusGeometry(1.15, 0.42, 32, 96), new THREE.ConeGeometry(1, 1.9, 48), new THREE.IcosahedronGeometry(1.15, 0), new THREE.SphereGeometry(0.7, 40, 40),
    ];
    const orbit = [
      { m: mPop, g: 1, r: 9.5, s: 0.32, ph: 0, y: 3.2 }, { m: mPaper, g: 2, r: 10.5, s: -0.26, ph: 1.4, y: -3.6 }, { m: mInk, g: 3, r: 8.6, s: 0.4, ph: 2.6, y: 4.2 },
      { m: mSun, g: 4, r: 11.2, s: -0.22, ph: 3.7, y: -2 }, { m: mPop, g: 5, r: 9.8, s: 0.29, ph: 4.8, y: -4.4 }, { m: mPaper, g: 6, r: 10.8, s: 0.35, ph: 5.7, y: 1.2 },
      { m: mSun, g: 7, r: 7.8, s: -0.45, ph: 0.8, y: 0.4 },
    ].map((o) => { const mesh = new THREE.Mesh(geos[o.g], o.m); scene.add(mesh); return { ...o, mesh }; });

    const apply = (p: ScenePalette) => {
      chrome.color.set(p.sun); mPop.color.set(p.pop); mPaper.color.set(p.paper); mInk.color.set(p.ink); mSun.color.set(p.a);
    };
    applyRef.current = apply;
    apply(palette);

    let px = 0, py = 0, spin = 0, kick = 0, raf = 0, last = performance.now(), t = 0;
    let tall = false;
    const offsetX = () => (innerWidth >= 1024 ? 8.6 : 0);
    const move = (e: PointerEvent) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; };
    const down = (e: PointerEvent) => { move(e); spin += 2.4; kick = 1; };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down, { passive: true });

    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // pull the camera back on narrow screens so everything fits
      tall = w < h;
      camera.position.z = tall ? 95 : 40;
      camera.updateProjectionMatrix();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      spin *= 0.94; kick *= 0.95;
      group.position.x += (offsetX() - group.position.x) * 0.06;
      group.rotation.y += ((px * 0.55 + Math.sin(t * 0.6) * 0.25) - group.rotation.y) * 0.05 + spin * dt;
      group.rotation.x += ((py * 0.3) - group.rotation.x) * 0.05;
      // on phones it sits low, under the words
      group.position.y = Math.sin(t * 0.9) * 0.35 + (tall ? -26 : -3.6);
      for (const o of orbit) {
        const a = o.ph + t * o.s, r = o.r * 0.78 * (1 + kick * 0.6);
        o.mesh.position.set(group.position.x + Math.cos(a) * r, group.position.y + o.y + Math.sin(t * 0.8 + o.ph) * 0.8, Math.sin(a) * r * 0.55);
        o.mesh.rotation.x += dt * 0.6; o.mesh.rotation.y += dt * 0.9;
      }
      renderer.render(scene, camera);
    };
    const loop = (now: number) => { frame(now); raf = requestAnimationFrame(loop); };

    size();
    frame(performance.now());
    const ro = new ResizeObserver(() => { size(); if (still) frame(performance.now()); });
    ro.observe(canvas);
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    document.addEventListener("visibilitychange", onVis);
    if (!still) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("pointermove", move); removeEventListener("pointerdown", down);
      geos.forEach((g) => g.dispose());
      [chrome, mPop, mPaper, mInk, mSun].forEach((m) => m.dispose());
      env.dispose(); pmrem.dispose(); renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
