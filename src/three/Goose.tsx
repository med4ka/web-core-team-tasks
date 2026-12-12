// Angsa `design-flight` — tiga angsa raster (`public/Flying Swan.png`) melintas
// saat scroll melewati section `.design-flight`, masing-masing dengan outline
// warna di belakangnya (merah / oranye / kuning).
//
// Jendela terbang dihitung dari band section, bukan dari offset mentah:
// mulai saat band masuk dari bawah, selesai saat band sudah lewat atas layar.
// Tiap ekor punya `delay` + `span` sendiri dan hanya tampil saat `u` di dalam
// (0,1) — jadi paruh tidak pernah nongol sebelum giliran dan tidak ada ekor
// yang "nempel" setelah lintasannya habis.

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

/* Batas isi (alpha > 0) di dalam tekstur, fraksi lebar bidang: 127/736 dan
   580/736. Dipakai untuk memastikan bidang benar-benar keluar layar saat
   masuk/keluar, karena sisa teksturnya transparan. */
const CONTENT_LEFT = 127 / 736;
const CONTENT_RIGHT = 580 / 736;

type SwanCfg = {
  color: string;
  /** 0..1 dari jendela: kapan ekor ini mulai melintas. */
  delay: number;
  /** porsi jendela untuk satu lintasan penuh. */
  span: number;
  dx: number;
  dy: number;
  size: number;
  seed: number;
};

// Satu formasi: yang depan besar, dua di belakang lebih kecil.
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

    /* Jendela lintasan = selama band benar-benar jadi fokus layar: mulai saat
       tepi atas band menyentuh tengah viewport, habis saat tepi bawahnya tinggal
       10% dari atas. Di luar itu angsa tidak dirender sama sekali — jadi tidak
       ada paruh yang nongol di bagian teks sebelumnya. */
    const vStart = top - 0.5 * vh;
    const vEnd = top + height - 0.1 * vh;
    const t = clamp((flight.y - vStart) / Math.max(vEnd - vStart, 1), 0, 1);

    const S = (vw <= 767 ? 0.42 : 0.3) * cfg.size;
    const w = W * S;
    /* Pusat bidang bergerak dari kiri luar ke kanan luar. Batas dihitung dari
       bbox isi tekstur (alpha > 0) + margin supaya tidak ada satu piksel pun
       yang masih menempel di tepi layar saat ekor masuk/keluar. */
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
      /* Redup gerak: formasi diam, hanya opacity yang berubah. */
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
      {/* Outline warna di belakang angsa: cincin rata semua sisi dari dilation UV. */}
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
