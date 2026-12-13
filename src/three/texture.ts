// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Shared texture helpers.

import * as THREE from "three";

/* SVG data-URI cannot be uploaded directly as a texture in headless Chrome
   (`texSubImage2D: bad image data`). Rasterize to a canvas first, then upload —
   the canvas is already at intrinsic size, so there is no re-upload/resize. */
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

/** Disables wobble + grain under `prefers-reduced-motion`. */
export function reducedMotion() {
  if (reduceCache === null) {
    reduceCache = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return reduceCache;
}
