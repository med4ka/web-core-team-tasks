// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// `design-flight` swans — three raster swans (`public/Flying Swan.png`) cross
// while scroll passes the `.design-flight` section, each with its own colored
// outline behind it (red / orange / yellow).
//
// The flight window comes from the section band, not from raw offsets: it
// starts when the band enters from the bottom and ends when the band has left
// the top. Each tail has its own `delay` + `span` and only shows while `u` is
// inside (0,1), so no beak appears early and no tail sticks around after its
// pass ends.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  propVertexShader,
  gooseBorderFragmentShader,
  gooseImageFragmentShader,
} from "./propShaders";
import { makeTexture, reducedMotion } from "./texture";
import { flight } from "../scroll/flight";

const SWAN_SRC = "/Flying Swan.png";
const SWAN_SIZE = [736, 381] as const;
const SWAN_ASPECT = SWAN_SIZE[1] / SWAN_SIZE[0];

/* Content bounds (alpha > 0) inside the texture, as a fraction of plane
   width: 127/736 and 580/736. Used to make sure the plane fully leaves the
   screen on entry/exit, since the rest of the texture is transparent. */
const CONTENT_LEFT = 127 / 736;
const CONTENT_RIGHT = 580 / 736;

type SwanCfg = {
  color: string;
  /** 0..1 of the window: when this tail starts crossing. */
  delay: number;
  /** portion of the window for one full pass. */
  span: number;
  dx: number;
  dy: number;
  size: number;
  seed: number;
};

// One formation: the leader up front, two smaller ones behind.
const SWANS: SwanCfg[] = [
  { color: "#e0503a", delay: 0.06, span: 0.62, dx: 0, dy: 0, size: 1, seed: 1.1 },
  { color: "#ef7038", delay: 0, span: 0.62, dx: -0.3, dy: -0.06, size: 0.64, seed: 3.7 },
  { color: "#f2b02e", delay: 0.14, span: 0.62, dx: 0.3, dy: 0.065, size: 0.56, seed: 5.3 },
];

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const D2R = Math.PI / 180;

type Rect = { top: number; height: number };

function Swan({ cfg, texture, rect }: { cfg: SwanCfg; texture: THREE.Texture; rect: React.RefObject<Rect> }) {
  const group = useRef<THREE.Group>(null);
  const borderMat = useRef<THREE.ShaderMaterial>(null);
  const imageMat = useRef<THREE.ShaderMaterial>(null);
  const { camera, size } = useThree();

  useFrame(({ clock }) => {
    const g = group.current;
    const bm = borderMat.current;
    const im = imageMat.current;
    if (!g || !bm || !im) return;

    const calm = reducedMotion();
    const vw = size.width;
    const vh = size.height;
    const camZ = camera.position.z;
    const A = Math.abs(camZ - 9.5);
    const P = 2 * Math.tan(D2R * ((camera as THREE.PerspectiveCamera).fov / 2)) * A;
    const W = P * (vw / vh);
    const { top, height } = rect.current ?? { top: 0, height: 1 };

    /* Flight window = while the band is actually the screen focus: starts when
           the band top touches the middle of the viewport, ends when its bottom
           edge is 10% from the top. Outside that the swans are not rendered at
           all, so no beak shows up in the previous text section. */
    const vStart = top - 0.5 * vh;
    const vEnd = top + height - 0.1 * vh;
    const t = clamp((flight.y - vStart) / Math.max(vEnd - vStart, 1), 0, 1);

    const S = (vw <= 767 ? 0.42 : 0.3) * cfg.size;
    const w = W * S;
    /* The plane center moves from off-screen left to off-screen right. Bounds
           come from the texture content bbox (alpha > 0) plus a margin so not a
           single pixel still touches the screen edge while a tail enters/exits. */
    const margin = 0.05;
    const cStart = -(0.5 + margin - (0.5 - CONTENT_RIGHT) * S);
    const cEnd = 0.5 + margin + (0.5 - CONTENT_LEFT) * S;

    let u = (t - cfg.delay) / cfg.span;
    const visible = u > 0 && u < 1;
    u = clamp(u, 0, 1);

    const M = 0.5 - 0.055 * Math.sin(u * Math.PI) + 0.012 * Math.sin(u * Math.PI * 2);
    const flap = calm ? 1 : 1 + 0.05 * Math.sin(u * Math.PI * 7);

    g.visible = visible;
    if (calm) {
      /* Motion damping: the formation holds still, only opacity changes. */
      g.position.set(cfg.dx * W, camera.position.y - cfg.dy * P, 9.5);
      g.rotation.set(0, 0, 0);
      g.scale.set(w, SWAN_ASPECT * w, 1);
      const soft = Math.min(1, Math.min(u, 1 - u) / 0.08);
      const op = visible ? Math.max(soft, 0) : 0;
      bm.uniforms.uOpacity.value = op;
      bm.uniforms.uTime.value = 0;
      im.uniforms.uOpacity.value = op;
      im.uniforms.uTime.value = 0;
      return;
    }

    g.position.set(
      cStart * W + (cEnd - cStart) * W * u,
      camera.position.y + (0.5 - M + cfg.dy) * P,
      9.5,
    );
    g.rotation.set(0, 0, D2R * (-2.6 + 4.6 * Math.sin(u * Math.PI)));
    g.scale.set(w, SWAN_ASPECT * w * flap, 1);

    const op = visible ? 1 : 0;
    const time = clock.elapsedTime;
    bm.uniforms.uOpacity.value = op;
    bm.uniforms.uTime.value = time;
    im.uniforms.uOpacity.value = op;
    im.uniforms.uTime.value = time;
  });

  return (
    <group ref={group} visible={false}>
      {/* Colored outline behind the swan: an even ring on all sides from UV dilation. */}
      <mesh renderOrder={12} frustumCulled={false} position={[0, 0, -0.01]} scale={1}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={borderMat}
          uniforms={{
            uTexture: { value: texture },
            uColor: { value: new THREE.Color(cfg.color) },
            uOpacity: { value: 0 },
            uTime: { value: 0 },
            uSeed: { value: cfg.seed },
          }}
          vertexShader={propVertexShader}
          fragmentShader={gooseBorderFragmentShader}
          transparent
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh renderOrder={13} frustumCulled={false} position={[0, 0, 0.01]}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={imageMat}
          uniforms={{
            uTexture: { value: texture },
            uOpacity: { value: 0 },
            uTime: { value: 0 },
          }}
          vertexShader={propVertexShader}
          fragmentShader={gooseImageFragmentShader}
          transparent
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function Goose() {
  const rect = useRef<Rect>({ top: 0, height: 1 });
  const texture = useMemo(() => makeTexture(SWAN_SRC, SWAN_SIZE), []);
  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-design-flight]");
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      rect.current = { top: r.top + window.scrollY, height: Math.max(r.height, 1) };
    };
    const ro = new ResizeObserver(measure);
    measure();
    ro.observe(el);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <>
      {SWANS.map((cfg, i) => (
        <Swan key={i} cfg={cfg} texture={texture} rect={rect} />
      ))}
    </>
  );
}
