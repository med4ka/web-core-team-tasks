// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  cloudVertexShader,
  cloudFragmentShader,
  skyVertexShader,
  skyFragmentShader,
} from "./cloudShaders";
import { makeCloudTexture } from "./cloudTexture";
import { SkydiverProp, StatementProps } from "./HangingProp";
import { PaperStage } from "./PaperStage";
import { Goose } from "./Goose";
import { flight } from "../scroll/flight";
import { story } from "../scroll/story";
import { CLOUD_SHADE, CLOUD_TINT, SKY_CLEAR, SKY_STOPS, hexToRgb01 } from "../sky";
type CloudDatum = {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotation: number;
  variation: [number, number, number];
  treatment?: number;
};

type Band = "background" | "foreground";

/**
 * Cloud generator: rows spread along the Y axis across the band, with a
 * per-index jitter.
 */
function makeClouds(seed: number, count: number, band: Band): CloudDatum[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const fg = band === "foreground";
  const out: CloudDatum[] = [];
  for (let n = 0; n < count; n++) {
    if (!fg && seed === 41 && n === 0) {
      out.push({
        x: -1.5, y: 24.5, z: -1.5, scale: 24, rotation: -0.025,
        variation: [0.92, 0.32, 0.78], treatment: 1,
      });
      continue;
    }
    if (fg && seed === 319 && n === 0) {
      out.push({
        x: -0.5, y: 28.5, z: 7.9, scale: 22, rotation: 0.025,
        variation: [0.74, 0.2, 0.21], treatment: 1,
      });
      continue;
    }
    if (fg && seed === 117 && n === 0) {
      out.push({
        x: 2.5, y: 14, z: 7.2, scale: 30, rotation: 0.02,
        variation: [0.96, 0.48, 0.92], treatment: 0.78,
      });
      continue;
    }
    if (fg && seed === 117 && n === 2) {
      out.push({
        x: -4.5, y: 1, z: 7, scale: 27, rotation: -0.03,
        variation: [0.9, 0.45, 0.82], treatment: 0.8,
      });
      continue;
    }
    if (fg && seed === 319 && n === 1) {
      out.push({
        x: 5, y: 3, z: 7.5, scale: 28, rotation: 0.03,
        variation: [0.9, 0.5, 0.85], treatment: 0.8,
      });
      continue;
    }
    const y = 27 - (n / Math.max(count - 1, 1)) * 94 + (rand() - 0.5) * 8;
    const z = fg ? 5.5 + 2.5 * rand() : -9 + 9 * rand();
    const l = Math.pow(rand(), 1.55);
    const scale = fg ? 22 + 30 * l : 14 + 27 * l;
    out.push({
      x: (rand() - 0.5) * (fg ? 25 : 31),
      y,
      z,
      scale,
      rotation: (rand() - 0.5) * 0.14,
      variation: [0.55 + 0.45 * rand(), rand(), rand()],
    });
  }
  return out;
}

type FieldProps = {
  data: CloudDatum[];
  texture: THREE.Texture;
  band: Band;
};

function CloudField({ data, texture, band }: FieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const fg = band === "foreground";

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1);
    const variation = new Float32Array(data.length * 3);
    const treatment = new Float32Array(data.length);
    data.forEach((d, i) => {
      variation.set(d.variation, i * 3);
      treatment[i] = d.treatment ?? 1;
    });
    geo.setAttribute("aVariation", new THREE.InstancedBufferAttribute(variation, 3));
    geo.setAttribute("aTreatment", new THREE.InstancedBufferAttribute(treatment, 1));
    return geo;
  }, [data]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cloudVertexShader,
        fragmentShader: cloudFragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        uniforms: {
          uTexture: { value: texture },
          uTint: { value: new THREE.Color(CLOUD_TINT) },
          uShade: { value: new THREE.Color(CLOUD_SHADE) },
          uOpacity: { value: fg ? 0.82 : 0.66 },
          uDotStrength: { value: fg ? 0.88 : 0.44 },
          uDotSize: { value: fg ? 8 : 5 },
          uTime: { value: 0 },
          uLoad: { value: 0 },
          uLoadDelay: { value: fg ? 0.2 : 0.06 },
          uReveal: { value: 1.05 },
          uTreatmentFloor: { value: 1 },
          uGroundY: { value: -1e6 },
          uGroundFade: { value: 1 },
        },
      }),
    [texture, fg],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const bandH = fg ? 104 : 118;
  const half = 0.5 * bandH;

  useFrame(({ clock, camera }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uLoad.value = story.load;

    const camY = camera.position.y;
    for (let i = 0; i < data.length; i++) {
      const e = data[i];
      const a = e.y - camY;
      const l = Math.floor((a + half) / bandH);
      const u =
        43758.5453 *
        Math.sin((i + 1) * 12.9898 + 78.233 * l + 19.19 * e.variation[1]);
      const h = u - Math.floor(u);
      const dd = 43758.5453 * Math.sin(0.0137 * u);
      const p = dd - Math.floor(dd);
      const f = e.scale * (0.86 + 0.28 * p);
      const m = e.x + (h - 0.5) * (fg ? 8 : 12);
      dummy.position.set(m, camY + (a - l * bandH), e.z);
      dummy.rotation.set(0, 0, e.rotation + (h - 0.5) * 0.06);
      dummy.scale.set(f, 0.5 * f, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, data.length]}
      renderOrder={fg ? 5 : 1}
      frustumCulled={false}
    />
  );
}

/** Giant sky gradient plane behind every cloud (follows the camera on Y). */
function SkyPlane() {
  const meshRef = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uSky0: { value: new THREE.Vector3(...hexToRgb01(SKY_STOPS[0].hex)) },
      uSky1: { value: new THREE.Vector3(...hexToRgb01(SKY_STOPS[1].hex)) },
      uSky2: { value: new THREE.Vector3(...hexToRgb01(SKY_STOPS[2].hex)) },
      uSky3: { value: new THREE.Vector3(...hexToRgb01(SKY_STOPS[3].hex)) },
      uSky4: { value: new THREE.Vector3(...hexToRgb01(SKY_STOPS[4].hex)) },
      uProgress: { value: 0 },
      uClosingAt: { value: 0.949 },
    }),
    [],
  );
  useFrame(({ camera }) => {
    if (meshRef.current) meshRef.current.position.y = camera.position.y;
    uniforms.uProgress.value = flight.progress;
    uniforms.uClosingAt.value = flight.closingAt;
  });
  return (
    <mesh ref={meshRef} position={[0, 18, -24]} scale={[92, 58, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={skyVertexShader}
        fragmentShader={skyFragmentShader}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

/** Camera descends with scroll. worldCurrent = scrollY/vh (screen units). */
function FlightCamera() {
  const { camera } = useThree();
  const world = useRef(0);
  useFrame((_, delta) => {
    const target = flight.y / Math.max(flight.vh, 1);
    const f = 1 - Math.exp(-7 * Math.min(delta, 0.1));
    world.current += (target - world.current) * f;
    const y = 18 - 28 * world.current;
    camera.position.set(0, y, 18);
    camera.lookAt(0, y, 0);
  });
  return null;
}

const CAMERA = { fov: 45, near: 0.1, far: 100, position: [0, 18, 18] as const };

export function CloudFlight() {
  const texA = useMemo(() => makeCloudTexture(41), []);
  const texB = useMemo(() => makeCloudTexture(83), []);

  const bgA = useMemo(() => makeClouds(41, 8, "background"), []);
  const bgB = useMemo(() => makeClouds(83, 7, "background"), []);
  const fgA = useMemo(() => makeClouds(117, 3, "foreground"), []);
  const fgB = useMemo(() => makeClouds(319, 3, "foreground"), []);

  return (
    <>
      <div className="flight-canvas flight-canvas--background" aria-hidden="true">
        <Canvas
          dpr={[1, 1.6]}
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          camera={CAMERA}
          onCreated={({ gl }) => gl.setClearColor(new THREE.Color(SKY_CLEAR), 1)}
        >
          <FlightCamera />
          <SkyPlane />
          <CloudField data={bgA} texture={texA} band="background" />
          <CloudField data={bgB} texture={texB} band="background" />
        </Canvas>
      </div>

      <div className="flight-canvas flight-canvas--foreground" aria-hidden="true">
        <Canvas
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          camera={CAMERA}
          onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        >
          <FlightCamera />
          <CloudField data={fgA} texture={texA} band="foreground" />
          <CloudField data={fgB} texture={texB} band="foreground" />
          <StatementProps />
          <SkydiverProp />
          <Goose />
          <PaperStage />
        </Canvas>
      </div>
    </>
  );
}
