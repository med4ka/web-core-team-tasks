// Cloud sprite shaders — port verbatim dari sumber acuan (aVariation / treatment,
// posterisasi luminansi, halftone titik PUTIH, wipe reveal). Disederhanakan:
// uniform ground/load tetap ada dengan nilai netral supaya logika tidak berubah.
// -----------------------------------------------------------------------------

// Sky plane — port verbatim dari sumber acuan (gradien krem→kuning→biru,
// semburat oranye di horizon, ungu tipis yang naik bersama progres scroll).
export const skyVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const skyFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uProgress;
  uniform float uClosingAt;
  varying vec2 vUv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 cream = vec3(0.980, 0.961, 0.933);
    vec3 lightYellow = vec3(0.917, 0.925, 0.855);
    vec3 skyPale = vec3(0.815, 0.922, 0.969);
    vec3 skyBlue = vec3(0.365, 0.706, 0.902);
    vec3 purple = vec3(0.608, 0.200, 0.561);
    vec3 orange = vec3(0.965, 0.435, 0.000);

    float lowerSky = smoothstep(0.02, 0.52, vUv.y);
    float upperSky = smoothstep(0.48, 1.0, vUv.y);
    vec3 baseSky = mix(lightYellow, skyPale, lowerSky);
    baseSky = mix(baseSky, skyBlue, upperSky * 0.82);

    float daylight = 1.0 - length(vUv - vec2(0.58, 0.64));
    baseSky = mix(baseSky, cream, smoothstep(0.2, 0.94, daylight) * 0.12);

    float horizon = exp(-pow((vUv.y - 0.15) * 4.8, 2.0));
    baseSky = mix(baseSky, orange, horizon * 0.065);
    baseSky = mix(baseSky, purple, (1.0 - vUv.y) * 0.025);

    // Warm cream altitude band in the mid-to-lower essay before closing.
    vec3 warmCreamTop = vec3(0.840, 0.895, 0.890);
    vec3 warmCreamMid = vec3(0.890, 0.894, 0.792); // rgb(227, 228, 202)
    vec3 warmCreamBot = vec3(0.929, 0.929, 0.886); // rgb(237, 237, 226)
    vec3 warmBand = mix(warmCreamBot, warmCreamMid, smoothstep(0.15, 0.50, vUv.y));
    warmBand = mix(warmBand, warmCreamTop, smoothstep(0.50, 0.90, vUv.y));

    // Closing sky blue: eases in over >= ~3500px before .closing starts.
    vec3 closingBlueTop = vec3(0.588, 0.788, 0.922); // rgb(150, 201, 235)
    vec3 closingBlueBot = vec3(0.635, 0.816, 0.929); // rgb(162, 208, 237)
    vec3 closingSky = mix(closingBlueBot, closingBlueTop, smoothstep(0.20, 0.60, vUv.y));

    // Footer sky: eases from rgb(150,201,235) to rgb(197,223,240) toward .ground.
    vec3 footerBlue = vec3(0.773, 0.875, 0.941); // rgb(197, 223, 240)
    vec3 footerWarm = vec3(0.929, 0.929, 0.886); // rgb(237, 237, 226)
    vec3 footerSky = mix(footerWarm, footerBlue, smoothstep(0.20, 0.45, vUv.y));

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
    vec3 normalized = mix(vec3(0.76, 0.83, 0.88), vec3(1.0), vaporLight);
    normalized = mix(normalized, uTint, 0.04 + vVariation.y * 0.055);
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
    vec3 dotInk = mix(normalized * 0.58, vec3(0.92), treatment);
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
