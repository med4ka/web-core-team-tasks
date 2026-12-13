// Cloud sprite shaders: port of the reference source (aVariation / treatment,
// luminance posterisation, WHITE halftone dots, wipe reveal). Simplified: the
// ground/load uniforms stay with neutral values so the logic is unchanged.
// -----------------------------------------------------------------------------

// Sky plane. The five stops of the sunset palette (src/sky.ts) arrive as
// uniforms, so the palette has one source of truth.
export const skyVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const skyFragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uSky0; // 0%   top
  uniform vec3 uSky1; // 30%
  uniform vec3 uSky2; // 60%
  uniform vec3 uSky3; // 85%
  uniform vec3 uSky4; // 100% bottom
  uniform float uProgress;
  uniform float uClosingAt;
  varying vec2 vUv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // The plane overfills the viewport, so the visible slice of vUv.y is
  // ~0.20 (bottom) to ~0.80 (top). Map that window onto the 0..1 ramp.
  vec3 skyRamp(float t) {
    vec3 color = mix(uSky0, uSky1, smoothstep(0.00, 0.30, t));
    color = mix(color, uSky2, smoothstep(0.30, 0.60, t));
    color = mix(color, uSky3, smoothstep(0.60, 0.85, t));
    color = mix(color, uSky4, smoothstep(0.85, 1.00, t));
    return color;
  }

  void main() {
    float t = clamp((0.80 - vUv.y) / 0.60, 0.0, 1.0);

    // Scroll phases kept from the reference shader; each variant stays inside
    // the palette so the sky only shifts warmer/lighter as the essay descends.
    vec3 baseSky = skyRamp(t);
    vec3 warmBand = mix(baseSky, uSky4, 0.12);
    vec3 closingSky = mix(baseSky, uSky1, 0.10);
    vec3 footerSky = mix(baseSky, uSky4, 0.28);

    float closingAt = max(uClosingAt, 0.76);
    float warmMix = smoothstep(0.28, 0.74, uProgress);
    float closingMix = smoothstep(0.74, closingAt, uProgress);
    float ftRaw = clamp((uProgress - closingAt) / max(1.0 - closingAt, 0.001), 0.0, 1.0);
    float footerMix = mix(ftRaw, smoothstep(0.0, 1.0, ftRaw), 0.35);

    vec3 color = mix(baseSky, warmBand, warmMix);
    color = mix(color, closingSky, closingMix);
    color = mix(color, footerSky, footerMix);

    float grain = hash(gl_FragCoord.xy) - 0.5;
    color += grain * 0.008;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export const cloudVertexShader = /* glsl */ `
  attribute vec3 aVariation;
  attribute float aTreatment;
  varying vec2 vUv;
  varying vec3 vVariation;
  varying float vTreatment;
  varying float vWorldY;

  void main() {
    vUv = uv;
    vVariation = aVariation;
    vTreatment = aTreatment;

    vec4 instancePosition = instanceMatrix * vec4(position, 1.0);
    vec4 worldPosition = modelMatrix * instancePosition;
    vWorldY = worldPosition.y;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const cloudFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec3 uTint;
  uniform vec3 uShade;
  uniform float uOpacity;
  uniform float uDotStrength;
  uniform float uDotSize;
  uniform float uTime;
  uniform float uLoad;
  uniform float uLoadDelay;
  uniform float uReveal;
  uniform float uTreatmentFloor;
  uniform float uGroundY;
  uniform float uGroundFade;

  varying vec2 vUv;
  varying vec3 vVariation;
  varying float vTreatment;
  varying float vWorldY;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 local = fract(point);
    local = local * local * (3.0 - 2.0 * local);
    float a = hash(cell);
    float b = hash(cell + vec2(1.0, 0.0));
    float c = hash(cell + vec2(0.0, 1.0));
    float d = hash(cell + vec2(1.0, 1.0));
    return mix(mix(a, b, local.x), mix(c, d, local.x), local.y);
  }

  void main() {
    vec4 sampleColor = texture2D(uTexture, vUv);

    float edgeNoise = noise(
      vUv * vec2(52.0, 26.0) + vec2(uTime * 0.055, uTime * -0.018)
    );
    float edgeThreshold = mix(0.045, 0.145, edgeNoise);
    float alpha = smoothstep(edgeThreshold, 0.32, sampleColor.a);

    float luminance = dot(sampleColor.rgb, vec3(0.299, 0.587, 0.114));
    float edgeLight = smoothstep(0.08, 0.42, luminance + sampleColor.a * 0.18);
    alpha *= mix(0.58, 1.0, edgeLight);

    float posterized = floor(clamp(luminance, 0.0, 1.0) * 5.0 + 0.5) / 5.0;
    float vaporLight = smoothstep(0.02, 0.96, posterized);
    vec3 normalized = mix(uShade, vec3(1.0), vaporLight);
    normalized = mix(normalized, uTint, 0.06 + vVariation.y * 0.09);
    normalized = mix(normalized, vec3(1.0), 0.10 + vVariation.z * 0.10);
    float treatment = max(vTreatment, uTreatmentFloor);
    normalized = mix(normalized, vec3(1.0), treatment * 0.18);

    float dotSize = uDotSize * mix(0.86, 1.24, vVariation.z);
    vec2 dotCell = mod(gl_FragCoord.xy, dotSize) - dotSize * 0.5;
    float darkness = 1.0 - posterized;
    float dotRadius = dotSize * mix(0.09, 0.38, smoothstep(0.04, 0.82, darkness));
    float dotShape = 1.0 - smoothstep(
      max(0.0, dotRadius - 0.7),
      dotRadius + 0.7,
      length(dotCell)
    );
    vec3 dotInk = mix(normalized * 0.58, uTint, treatment);
    float dotMask = dotShape * uDotStrength * smoothstep(0.18, 0.45, sampleColor.a);
    normalized = mix(normalized, dotInk, dotMask);
    alpha *= mix(0.86, 1.0, dotMask * 0.5);
    alpha *= mix(1.0, 1.08, treatment);

    alpha *= uOpacity * mix(0.68, 1.0, vVariation.x);
    float loadStart = uLoadDelay + vVariation.y * 0.1;
    float cloudLoad = smoothstep(loadStart, loadStart + 0.38, uLoad);
    alpha *= cloudLoad;
    alpha *= 1.0 - smoothstep(uReveal - 0.018, uReveal, vUv.x);
    alpha *= smoothstep(uGroundY, uGroundY + uGroundFade, vWorldY);

    if (alpha < 0.025) {
      discard;
    }

    gl_FragColor = vec4(normalized, alpha);
  }
`;
