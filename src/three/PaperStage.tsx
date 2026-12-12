// Tahap kertas B6 — dua lembar kertas (kerut / potong) + dua alat (pena,
// gunting). Angka & urutan operasi lurus dari bundle acuan
// (_reference/b6-papersplit.txt). Tanpa state React: semua posisi dibaca dari
// store DOM (src/scroll/paper.ts) di dalam useFrame.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  paperVertexShader,
  paperFragmentShader,
  toolVertexShader,
  toolFragmentShader,
} from "./paperShaders";
import { paperArt, paperArtSize } from "../lib/paperArt";
import { makeTexture, reducedMotion } from "./texture";
import { paper } from "../scroll/paper";
import { clamp01, smoothstep } from "../scroll/props";

/* Tekstur kertas 1254² dipakai dua lembar — satu salinan saja. */
let paperTexture: THREE.Texture | null = null;
const getPaperTexture = () => {
  paperTexture ??= makeTexture(paperArt.paper, paperArtSize.paper);
  return paperTexture;
};

const SKETCH = [paperArt.fridge, paperArt.food] as const;
const SKETCH_SIZE = [paperArtSize.fridge, paperArtSize.food] as const;

const sheetEl = (index: number) =>
  document.querySelector<HTMLElement>(`[data-prompt-paper="${index}"]`);

const PAPER_Z = 3.86;
const TOOL_Z = 3.92;

export function PaperSheet({ index }: { index: number }) {
  const mainRef = useRef<THREE.Mesh>(null);
  const upperRef = useRef<THREE.Mesh>(null);
  const lowerRef = useRef<THREE.Mesh>(null);
  const mainMatRef = useRef<THREE.ShaderMaterial>(null);
  const upperMatRef = useRef<THREE.ShaderMaterial>(null);
  const lowerMatRef = useRef<THREE.ShaderMaterial>(null);
  const inkRef = useRef<{ canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; texture: THREE.CanvasTexture } | null>(null);
  const prevPoint = useRef<{ x: number; y: number } | null>(null);
  const cutArmed = useRef(false);
  const { camera } = useThree();

  const paperTex = useMemo(getPaperTexture, []);
  const sketchTex = useMemo(
    () => makeTexture(SKETCH[index], SKETCH_SIZE[index]),
    [index],
  );

  /* `ShaderMaterial` meng-clone uniforms saat konstruksi — semua tulis di
     useFrame harus lewat material.uniforms, bukan objek memo ini. */
  const makeUniforms = (cutSide: number) => ({
    uTexture: { value: paperTex },
    uInkTexture: { value: paperTex },
    uSketchTexture: { value: sketchTex },
    uInkReady: { value: 0 },
    uSketchDisplaySize: { value: new THREE.Vector2(0.735, 0.98) },
    uOpacity: { value: 0 },
    uTime: { value: 0 },
    uCrumple: { value: 0 },
    uCut: { value: 0 },
    uCutSide: { value: cutSide },
  });

  const mainUniforms = useMemo(() => makeUniforms(0), [paperTex, sketchTex]);
  const upperUniforms = useMemo(() => makeUniforms(1), [paperTex, sketchTex]);
  const lowerUniforms = useMemo(() => makeUniforms(-1), [paperTex, sketchTex]);

  /* Kanvas tinta 768² per lembar, sama seperti acuan. */
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 768;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 7;
    context.strokeStyle = "rgba(44, 31, 43, 0.92)";

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    inkRef.current = { canvas, context, texture };

    for (const ref of [mainMatRef, upperMatRef, lowerMatRef]) {
      const material = ref.current;
      if (!material) continue;
      material.uniforms.uInkTexture.value = texture;
      material.uniforms.uInkReady.value = 1;
    }

    return () => {
      inkRef.current = null;
      texture.dispose();
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const main = mainRef.current;
    const upper = upperRef.current;
    const lower = lowerRef.current;
    const mainMat = mainMatRef.current;
    const upperMat = upperMatRef.current;
    const lowerMat = lowerMatRef.current;
    const sheet = paper.sheets[index];
    if (!main || !upper || !lower || !mainMat || !upperMat || !lowerMat) return;
    if (!sheet.ready) return;

    const calm = reducedMotion();
    const vw = Math.max(window.innerWidth, 1);
    const vh = Math.max(window.innerHeight, 1);
    const persp = camera as THREE.PerspectiveCamera;

    const A = Math.abs(persp.position.z - PAPER_Z);
    const C = 2 * Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2) * A;
    const R = C * (vw / vh);
    const P = Math.max(vh, 1);

    const L = (sheet.centerY - window.scrollY) / P;
    const N = calm ? 1 : 1 - smoothstep(0.72, 1.08, L);
    const D = calm ? 0 : 1 - smoothstep(-0.3, 0.06, L);
    const U = clamp01(Math.min(N, 1 - D));

    const F = Math.min(sheet.width * (vw <= 767 ? 0.84 : 0.76), sheet.height * 0.96);
    const O = R * (F / vw);

    const anim = paper.anims[index];
    /* Kotak kertas di koordinat viewport, px. */
    const top = L * P - 0.5 * F;
    const left = sheet.centerX - 0.5 * F;
    const inside = (x: number, y: number) =>
      x >= 0.06 && x <= 0.94 && y >= 0.04 && y <= 0.96;

    const scissors = paper.tools.scissors;
    const cutPoint = {
      x: (scissors.pointerX - left) / Math.max(F, 1),
      y: (scissors.pointerY - top) / Math.max(F, 1),
    };
    const cutting = scissors.dragging && scissors.travel > 18 && inside(cutPoint.x, cutPoint.y);
    if (cutting && !cutArmed.current && anim.elapsed < 0) {
      cutArmed.current = true;
      paper.modes[index] = "cut";
      paper.counters[index] += 1;
      sheetEl(index)?.setAttribute("aria-pressed", "true");
    } else if (!cutting) {
      cutArmed.current = false;
    }

    const pen = paper.tools.pen;
    const penPoint = {
      x: (pen.contactX - left) / Math.max(F, 1),
      y: (pen.contactY - top) / Math.max(F, 1),
    };
    const drawing =
      pen.dragging && anim.elapsed < 0 && inside(penPoint.x, penPoint.y);

    const ink = inkRef.current;
    if (drawing && ink) {
      const current = {
        x: penPoint.x * ink.canvas.width,
        y: penPoint.y * ink.canvas.height,
      };
      const from = prevPoint.current ?? current;
      ink.context.beginPath();
      ink.context.moveTo(from.x, from.y);
      ink.context.lineTo(current.x, current.y);
      ink.context.stroke();
      ink.texture.needsUpdate = true;
      prevPoint.current = current;
    } else {
      prevPoint.current = null;
    }

    if (anim.elapsed < 0 && paper.counters[index] > anim.seen) {
      anim.seen = paper.counters[index];
      anim.elapsed = 0;
      anim.mode = paper.modes[index];
      anim.inkReset = false;
    }
    if (anim.elapsed >= 0) anim.elapsed += calm ? 2 : delta;

    let crumple = 0;
    let cut = 0;
    let K = 0;
    let Q = 1;
    const dur = anim.mode === "cut" ? 0.34 : 0.52;

    if (anim.elapsed >= 0 && anim.elapsed < dur) {
      const e = smoothstep(0, dur, anim.elapsed);
      crumple = anim.mode === "crumple" ? e : 0;
      cut = anim.mode === "cut" ? e : 0;
    } else if (anim.elapsed >= dur && anim.elapsed < 1.18) {
      crumple = anim.mode === "crumple" ? 1 : 0;
      cut = anim.mode === "cut" ? 1 : 0;
      K = smoothstep(dur, 1.18, anim.elapsed);
    } else if (anim.elapsed >= 1.18 && anim.elapsed < 1.5) {
      Q = smoothstep(1.18, 1.5, anim.elapsed);
      if (!anim.inkReset && ink) {
        ink.context.clearRect(0, 0, ink.canvas.width, ink.canvas.height);
        ink.texture.needsUpdate = true;
        anim.inkReset = true;
      }
    } else if (anim.elapsed >= 1.5) {
      anim.elapsed = -1;
      sheetEl(index)?.setAttribute("aria-pressed", "false");
    }

    const opacity = U * Q;
    const en = (sheet.centerX / vw - 0.5) * R;
    const ei = persp.position.y + (0.5 - L) * C;
    const er = THREE.MathUtils.degToRad(index === 0 ? -3.5 : 3);
    const scale = O * (0.86 + 0.14 * Q);
    const isCut = anim.elapsed >= 0 && anim.mode === "cut";

    main.visible = !isCut && (opacity > 0.01 || K > 0);
    main.position.set(
      en + R * (index === 0 ? -0.035 : 0.035) * K,
      ei - 1.12 * C * K * K,
      PAPER_Z,
    );
    main.rotation.set(
      0,
      0,
      er + crumple * (index === 0 ? 0.48 : -0.48) + K * (index === 0 ? -1.25 : 1.25),
    );
    main.scale.set(scale, scale, 1);

    upper.visible = isCut && (opacity > 0.01 || K > 0);
    upper.position.set(
      en + R * (0.018 * cut - 0.055 * K),
      ei + C * cut * 0.012 - 1.04 * C * K * K,
      PAPER_Z,
    );
    upper.rotation.set(0, 0, er + 0.075 * cut - 0.82 * K);
    upper.scale.set(scale, scale, 1);

    lower.visible = isCut && (opacity > 0.01 || K > 0);
    lower.position.set(
      en + R * (-(0.018 * cut) + 0.055 * K),
      ei - C * cut * 0.012 - 1.14 * C * K * K,
      PAPER_Z + 0.002,
    );
    lower.rotation.set(0, 0, er - 0.075 * cut + 0.82 * K);
    lower.scale.set(scale, scale, 1);

    const time = calm ? 0 : clock.elapsedTime;
    for (const material of [mainMat, upperMat, lowerMat]) {
      material.uniforms.uOpacity.value = opacity;
      material.uniforms.uTime.value = time;
    }
    mainMat.uniforms.uCrumple.value = crumple;
    mainMat.uniforms.uCut.value = 0;
    upperMat.uniforms.uCrumple.value = 0;
    upperMat.uniforms.uCut.value = cut;
    lowerMat.uniforms.uCrumple.value = 0;
    lowerMat.uniforms.uCut.value = cut;
  });

  const materialProps = {
    vertexShader: paperVertexShader,
    fragmentShader: paperFragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  } as const;

  return (
    <>
      <mesh ref={mainRef} renderOrder={7} frustumCulled={false} visible={false}>
        <planeGeometry args={[1, 1, 30, 30]} />
        <shaderMaterial ref={mainMatRef} uniforms={mainUniforms} {...materialProps} />
      </mesh>
      <mesh ref={upperRef} renderOrder={7} frustumCulled={false} visible={false}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial ref={upperMatRef} uniforms={upperUniforms} {...materialProps} />
      </mesh>
      <mesh ref={lowerRef} renderOrder={7} frustumCulled={false} visible={false}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial ref={lowerMatRef} uniforms={lowerUniforms} {...materialProps} />
      </mesh>
    </>
  );
}

type ToolConfig = {
  index: number;
  toolName: "pen" | "scissors";
  art: string;
  size: readonly [number, number];
  xOffset: number;
  yOffset: number;
  widthScale: number;
  /** Rasio tinggi/lebar plane. Harus sama dengan rasio *berkas* tekstur, bukan
      rasio bbox alfa: UV memetakan seluruh tekstur ke plane, jadi memakai rasio
      bbox membuat gambar gepeng. Kedua aset alat berbentuk persegi (640x640 dan
      600x600), jadi nilainya 1. Ukuran visual diatur lewat `widthScale`, yang
      dikalikan fraksi bbox terhadap lebar berkas. */
  heightRatio: number;
  rotation: number;
  hoverScale: number;
  /** Kekuatan butir halftone di atas warna asli (0 = PNG polos). */
  halftone: number;
  /** Warna outline sebagai triplet sRGB mentah. Pipeline shader alat tidak
      memakai `colorspace_fragment` (tint kertas dikunci di B8), jadi nilai
      ditulis apa adanya ke framebuffer sRGB — jangan lewat `THREE.Color`,
      yang mengonversi sRGB → linear dan membuat warnanya jadi gelap. */
  outline: readonly [number, number, number];
};

const TOOLS: ToolConfig[] = [
  {
    index: 0,
    toolName: "pen",
    art: paperArt.pen,
    size: paperArtSize.pen,
    xOffset: -0.32,
    yOffset: 0.08,
    /* bbox alfa `pulpen.png` 495x314 di dalam 640x640: 0.773 lebar, 0.491
       tinggi. Lebar terlihat = widthScale * 0.773 = 0.39 dari lebar kertas,
       sama seperti pena SVG sebelumnya (yang memenuhi ~0.85 berkas). */
    widthScale: 0.505,
    heightRatio: 1,
    rotation: -0.14,
    hoverScale: 1.035,
    halftone: 0.22,
    outline: [0x7b, 0x3f, 0x8f],
  },
  {
    index: 1,
    toolName: "scissors",
    art: paperArt.scissors,
    size: paperArtSize.scissors,
    xOffset: 0.34,
    yOffset: 0.1,
    /* bbox alfa `gunting.png` 364x600 di dalam 600x600: 0.607 lebar, 1.0
       tinggi. Lebar terlihat = 0.362 * 0.607 = 0.22 dari lebar kertas.
       Benda tegak, jadi lebar lebih kecil dari pensil menyilang sebelumnya
       (0.34) tetapi tinggi visualnya setara. */
    widthScale: 0.362,
    heightRatio: 1,
    rotation: 0.1,
    hoverScale: 1,
    halftone: 0.28,
    outline: [0xef, 0x70, 0x38],
  },
];

export function PaperTool({ config }: { config: ToolConfig }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const placed = useRef({ x: 0, y: 0, ready: false });
  const hover = useRef(1);
  const { camera } = useThree();

  const texture = useMemo(() => makeTexture(config.art, config.size), [config]);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      // Vector3 = nilai sRGB mentah 0..1, tanpa konversi ColorManagement.
      // `new THREE.Color(0x…)` akan mengubah sRGB → linear dan warna outline
      // jadi gelap karena shader alat tidak memakai `colorspace_fragment`.
      uColor: {
        value: new THREE.Vector3(
          config.outline[0] / 255,
          config.outline[1] / 255,
          config.outline[2] / 255,
        ),
      },
      uOutline: { value: 1 },
      /* Butir cetak di atas warna asli. Nilainya per-alat karena `gunting.png`
         praktis netral (sat 1) sehingga butir gelap lebih terasa, sedangkan
         `pulpen.png` kuning-emas (sat 31) butuh dosis lebih ringan agar
         emasnya tidak jadi cokelat. */
      uHalftone: { value: config.halftone },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    }),
    [texture, config.outline, config.halftone],
  );

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    const sheet = paper.sheets[config.index];
    if (!mesh || !material || !sheet.ready) return;

    const calm = reducedMotion();
    const vw = Math.max(window.innerWidth, 1);
    const vh = Math.max(window.innerHeight, 1);
    const persp = camera as THREE.PerspectiveCamera;

    const A = Math.abs(persp.position.z - TOOL_Z);
    const W = 2 * Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2) * A;
    const visibleWidth = W * (vw / vh);
    const P = Math.max(vh, 1);

    /* Acuan memakai `worldCurrent * viewportHeight`; kamera klon
       `y = 18 - 28 * worldCurrent`, jadi balik dari posisi kamera. */
    const E = ((18 - persp.position.y) / 28) * P;
    const anchorX = sheet.centerX + sheet.width * config.xOffset;
    const anchorY = sheet.centerY - E + sheet.height * config.yOffset;
    const rel = anchorY / P;
    const load = calm ? 1 : 1 - smoothstep(0.72, 1.08, rel);
    const exit = calm ? 0 : 1 - smoothstep(-0.3, 0.06, rel);
    const visible = clamp01(Math.min(load, 1 - exit));

    const widthPx = sheet.width * config.widthScale;
    const worldW = visibleWidth * (widthPx / vw);

    const state = paper.tools[config.toolName];
    const target = placed.current;
    if (!target.ready) {
      target.x = anchorX;
      target.y = anchorY;
      target.ready = true;
    }

    const wantX = state.dragging ? state.pointerX + state.offsetX : anchorX;
    const wantY = state.dragging ? state.pointerY + state.offsetY : anchorY;
    const follow = calm ? 1 : 1 - Math.exp(-delta * (state.dragging ? 22 : 7));
    target.x += (wantX - target.x) * follow;
    target.y += (wantY - target.y) * follow;
    state.posX = target.x;
    state.posY = target.y;

    const bob = calm || state.dragging ? 0 : Math.sin(0.9 * clock.elapsedTime + 1.7 * config.index) * W * 0.006;
    const wobble = calm || state.dragging ? 0 : 0.018 * Math.sin(0.65 * clock.elapsedTime + config.index);

    const wantScale = state.dragging ? 1.04 : state.hovered ? config.hoverScale : 1;
    const ease = calm ? 1 : 1 - Math.exp(-10 * delta);
    hover.current += (wantScale - hover.current) * ease;

    const rotation = config.rotation + wobble;
    if (config.toolName === "pen") {
      const ex = -0.35 * widthPx * hover.current;
      const ey = 0.45 * widthPx * config.heightRatio * hover.current;
      const cos = Math.cos(rotation);
      const sin = Math.sin(rotation);
      state.contactX = target.x + cos * ex + sin * ey;
      state.contactY = target.y - sin * ex + cos * ey;
    } else {
      state.contactX = state.pointerX;
      state.contactY = state.pointerY;
    }

    mesh.visible = visible > 0.01;
    mesh.position.set(
      (target.x / vw - 0.5) * visibleWidth,
      persp.position.y + (0.5 - target.y / P) * W + bob,
      TOOL_Z,
    );
    mesh.rotation.set(0, 0, rotation);
    mesh.scale.set(worldW * hover.current, worldW * config.heightRatio * hover.current, 1);

    material.uniforms.uOpacity.value = visible;
    material.uniforms.uTime.value = calm ? 0 : clock.elapsedTime;
  });

  return (
    <mesh ref={meshRef} renderOrder={8} frustumCulled={false} visible={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={toolVertexShader}
        fragmentShader={toolFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Dua lembar kertas + dua alat, dipasang di canvas foreground. */
export function PaperStage() {
  return (
    <>
      <PaperSheet index={0} />
      <PaperSheet index={1} />
      {TOOLS.map((config) => (
        <PaperTool key={config.toolName} config={config} />
      ))}
    </>
  );
}
