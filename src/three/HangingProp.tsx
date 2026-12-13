// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Hanging prop: one border plane (colored silhouette, 8-frame wobble) behind
// one halftone image plane. Three uses: briefcase & container (statement),
// skydiver (finale). All positions are computed per frame from DOM progress,
// no React state — same pattern as CloudFlight.

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { propVertexShader, propBorderFragmentShader, propImageFragmentShader, haloFragmentShader } from "./propShaders";
import { propArt, propArtSize } from "../lib/propArt";
import { props, smoothstep, lerp } from "../scroll/props";

type Variant = "briefcase" | "dumpster" | "skydiver";

const ART: Record<Variant, string> = {
  briefcase: propArt.briefcase,
  dumpster: propArt.dumpster,
  skydiver: propArt.skydiver,
};

const TINT: Record<Variant, string> = {
  briefcase: "#7b3f8f",
  dumpster: "#ef7038",
  skydiver: "#f94e2a",
};

/* Wobble tweak (q / M). */
const STATEMENT = {
  briefcase: { scale: 0.7, x: 0.025, y: 0.24, rotation: -4, sign: -1 },
  dumpster: { scale: 0.7, x: -0.03, y: -0.18, rotation: 4, sign: 1 },
  startDrift: 0.085,
  sway: 0.025,
  halftone: 0.68,
  dotSize: 8,
  borderOpacity: 1,
  wobble: 0.009,
  holdRate: 5,
};

const MOBILE = {
  briefcase: { y: 0.085, x: 0.04 },
  dumpster: { y: -0.03, x: -0.05 },
  scale: 0.66,
};

const SKY = {
  scale: 1.6,
  rotation: -28,
  offsetX: 0,
  offsetY: 0,
  borderScale: 1.06,
  borderX: -0.028,
  borderY: -0.032,
  borderOpacity: 0.9,
  wobble: 0.022,
  holdRate: 4,
  halftone: 0.28,
  dotSize: 6.5,
  fallDistance: 0.7,
  fallSpin: 14,
  fallDrift: 0.12,
};

const SKY_ASPECT = 896 / 1216;

/* Wobble + grain are disabled under `prefers-reduced-motion` (`uHold 0`,
   `uTime 0`), via one lazy check. */
let reduceCache: boolean | null = null;
function reducedMotion() {
  if (reduceCache === null) {
    reduceCache = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return reduceCache;
}

/* SVG data-URI cannot be uploaded directly as a texture in headless Chrome
   (`texSubImage2D: bad image data`). Rasterize to a canvas first, then upload —
   the canvas is already at intrinsic size, so there is no re-upload/resize. */
function makeTexture(url: string, [width, height]: readonly [number, number]) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  const image = new Image();
  image.onload = () => {
    canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
    texture.needsUpdate = true;
  };
  image.src = url;
  return texture;
}

export function HangingProp({ variant }: { variant: Variant }) {
  const imageRef = useRef<THREE.Mesh>(null);
  const borderRef = useRef<THREE.Mesh>(null);
  const imageMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const borderMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const haloMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const { camera } = useThree();

  const texture = useMemo(() => makeTexture(ART[variant], propArtSize[variant]), [variant]);
  const tint = useMemo(() => new THREE.Color(TINT[variant]), [variant]);

  const borderUniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uColor: { value: tint },
      uOpacity: { value: 0 },
      uHold: { value: SKY.holdRate },
      uWobble: { value: SKY.wobble },
      uTime: { value: 0 },
    }),
    [texture, tint],
  );

  const imageUniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uOpacity: { value: 0 },
      uHalftone: { value: SKY.halftone },
      uDotSize: { value: SKY.dotSize },
      uTime: { value: 0 },
    }),
    [texture],
  );

  useFrame(({ clock }) => {
    const image = imageRef.current;
    const border = borderRef.current;
    /* `ShaderMaterial` clones the uniforms object on construction, so the memo
       object above is not the one the GPU reads. Every uniform write below
       must go through the real material. */
    const imageMaterial = imageMaterialRef.current;
    const borderMaterial = borderMaterialRef.current;
    if (!image || !border || !imageMaterial || !borderMaterial) return;
    const imageUniforms = imageMaterial.uniforms;
    const borderUniforms = borderMaterial.uniforms;

    const vw = Math.max(window.innerWidth, 1);
    const vh = Math.max(window.innerHeight, 1);
    const mobile = vw < 768;
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 45;
    const camY = camera.position.y;
    const camZ = camera.position.z;
    const calm = reducedMotion();
    const time = calm ? 0 : clock.elapsedTime;

    if (variant === "skydiver") {
      const anchor = props.anchors.skydiver;
      const m = Math.abs(camZ - 0.01);
      const viewH = 2 * Math.tan((fov * Math.PI) / 360) * m;
      const viewW = viewH * (vw / vh);
      const fall = props.finale.fall;
      /* `anchor.height` is in viewport px; the 3D size must be converted to world
         units (viewH / vh) — otherwise the quad becomes dozens of screens tall. */
      const pxToWorld = viewH / vh;
      const size3d = Math.max(anchor.height, 24) * pxToWorld * SKY.scale * (mobile ? 0.8 : 1);

      image.visible = anchor.ready;
      if (!anchor.ready) return;
      const cx = (anchor.x / vw - 0.5) * viewW;
      const cy = camY + (0.5 - anchor.y / vh) * viewH;
      image.position.set(
        cx + SKY.offsetX * viewW + fall * SKY.fallDrift * viewW,
        cy + SKY.offsetY * viewH - fall * SKY.fallDistance * viewH,
        0.01,
      );
      image.scale.set(size3d * SKY_ASPECT, size3d, 1);
      image.rotation.z = THREE.MathUtils.degToRad(SKY.rotation + fall * SKY.fallSpin);

      border.position.set(SKY.borderX, SKY.borderY, -0.001);
      border.scale.set(SKY.borderScale, SKY.borderScale, 1);
      borderUniforms.uOpacity.value = SKY.borderOpacity;
      borderUniforms.uHold.value = calm ? 0 : SKY.holdRate;
      borderUniforms.uWobble.value = SKY.wobble;
      imageUniforms.uHalftone.value = SKY.halftone;
      imageUniforms.uDotSize.value = SKY.dotSize;
      imageUniforms.uOpacity.value = 1;
      borderUniforms.uTime.value = time;
      imageUniforms.uTime.value = time;

      const haloMaterial = haloMaterialRef.current;
      if (haloMaterial) {
        haloMaterial.uniforms.uOpacity.value = 1;
        haloMaterial.uniforms.uTime.value = time;
      }
      return;
    }

    const cfg = variant === "briefcase" ? STATEMENT.briefcase : STATEMENT.dumpster;
    const anchor = variant === "briefcase" ? props.anchors.cost : props.anchors.effort;
    const exit = props.statement.exit;
    const progress = variant === "briefcase" ? props.statement.briefcase : props.statement.dumpster;
    const active = progress > 0.001 && exit < 0.999 && anchor.ready;
    image.visible = active;
    if (!active) return;

    const m = Math.abs(camZ - 2.6);
    const viewH = 2 * Math.tan((fov * Math.PI) / 360) * m;
    const viewW = viewH * (vw / vh);
    const sign = cfg.sign;
    const scale = cfg.scale * (mobile ? MOBILE.scale : 1);
    const offsetX = mobile ? MOBILE[variant].x : cfg.x;
    const offsetY = mobile ? MOBILE[variant].y : cfg.y;

    /* Slow descent: `a` uses almost the full driver range (0..0.92), not just
       16%. Double easing (driver + smoothstep) keeps the ends soft, but total
       scroll distance to reach the anchor grows ~5x. */
    const a = smoothstep(0, 0.92, progress);
    /* Opacity stays fast: the prop must be fully visible when it starts to fall,
       not a ghost along the way. */
    const fade = smoothstep(0, 0.1, progress);
    const width = Math.min(
      viewH * scale,
      (viewW * (mobile ? 0.58 : 0.68)) / 0.75,
    );
    const px = (anchor.x / vw - 0.5) * viewW;
    const py = camY + (0.5 - anchor.y / vh) * viewH;
    const anchorX = px + offsetX * viewW;
    const startX = anchorX + sign * STATEMENT.startDrift * viewW;
    const startY = camY + 0.5 * viewH + 0.58 * width;
    const sway = Math.sin(a * Math.PI) * sign * STATEMENT.sway * viewW;
    const fall = viewH + 0.7 * width;

    image.position.set(
      lerp(startX, anchorX, a) + sway + exit * sign * STATEMENT.startDrift * viewW * 0.55,
      lerp(startY, py - offsetY * viewH, a) - exit * fall,
      2.6,
    );
    image.scale.set(0.75 * width, width, 1);
    image.rotation.z = THREE.MathUtils.degToRad(
      lerp(9 * sign, cfg.rotation, a) + exit * sign * 9,
    );

    border.position.set(0, 0, -0.001);
    border.scale.set(1.03, 1.03, 1);
    borderUniforms.uOpacity.value = fade * STATEMENT.borderOpacity;
    borderUniforms.uHold.value = calm ? 0 : STATEMENT.holdRate;
    borderUniforms.uWobble.value = STATEMENT.wobble;
    imageUniforms.uHalftone.value = STATEMENT.halftone;
    imageUniforms.uDotSize.value = STATEMENT.dotSize;
    imageUniforms.uOpacity.value = fade;
    borderUniforms.uTime.value = time;
    imageUniforms.uTime.value = time;
  });

  return (
    <mesh
      ref={imageRef}
      renderOrder={5}
      visible={false}
      frustumCulled={false}
    >
      <planeGeometry args={[1, 1]} />
      {variant === "skydiver" && (
        <mesh renderOrder={3} frustumCulled={false} position={[-0.26, 0.14, -0.002]}>
          {/* Plane is multiplied by SKY_ASPECT at render; this ratio keeps the blob round on screen. */}
          <planeGeometry args={[0.78, 0.62]} />
          <shaderMaterial
            ref={haloMaterialRef}
            uniforms={{
              uColor: { value: new THREE.Color("#e0503a") },
              uOpacity: { value: 0 },
              uTime: { value: 0 },
              uSeed: { value: 4.1 },
              uRough: { value: 1.05 },
            }}
            vertexShader={propVertexShader}
            fragmentShader={haloFragmentShader}
            transparent
            depthTest={false}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
      <shaderMaterial
        ref={imageMaterialRef}
        uniforms={imageUniforms}
        vertexShader={propVertexShader}
        fragmentShader={propImageFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
      <mesh ref={borderRef} renderOrder={4} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={borderMaterialRef}
          uniforms={borderUniforms}
          vertexShader={propVertexShader}
          fragmentShader={propBorderFragmentShader}
          transparent
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </mesh>
  );
}

/** The two statement props, mounted in the same foreground canvas as the clouds. */
export function StatementProps() {
  return (
    <>
      <HangingProp variant="briefcase" />
      <HangingProp variant="dumpster" />
    </>
  );
}

export function SkydiverProp() {
  return <HangingProp variant="skydiver" />;
}
