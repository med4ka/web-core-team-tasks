// Helper tekstur bersama B4/B6.

import * as THREE from "three";

/* SVG data-URI tidak bisa diunggah langsung sebagai texture di Chrome headless
   (`texSubImage2D: bad image data`). Rasterisasi ke kanvas dulu, baru upload —
   kanvas sudah seukuran intrinsik jadi tidak ada re-upload/resize. */
export function makeTexture(url: string, [width, height]: readonly [number, number]) {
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

let reduceCache: boolean | null = null;

/** Acuan mematikan wobble + grain saat `prefers-reduced-motion`. */
export function reducedMotion() {
  if (reduceCache === null) {
    reduceCache = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return reduceCache;
}
