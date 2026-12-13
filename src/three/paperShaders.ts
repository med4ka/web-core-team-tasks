// Adapted from the client code of the Applied Imagination website (Pete Sena / The Resonance). See README, Credits.

// Paper-stage shaders — paper (fold/crumple + cut) and tools (pen/scissors).
// Numbers and operation order are ported from the reference shaders.

export const paperVertexShader = /* glsl */ `
  precision highp float;

  uniform float uCrumple;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec3 transformed = position;
    float crumple = smoothstep(0.0, 1.0, uCrumple);
    float radius = length(position.xy);
    // atan(0, 0) is undefined in GLSL. The paper grid has a vertex exactly at
    // its center, so the resulting NaN removed the surrounding triangles and
    // appeared as a small polygonal hole even before an interaction.
    float angle = radius < 0.0001 ? 0.0 : atan(position.y, position.x);
    float foldA = sin(position.x * 31.0 + position.y * 17.0 + 0.8);
    float foldB = sin(position.y * 37.0 - position.x * 13.0 + 2.1);
    float edgeVariation = 0.9 + sin(angle * 7.0 + 0.6) * 0.1;

    transformed.xy *= mix(1.0, 0.44 * edgeVariation, crumple);
    transformed.x += foldB * 0.045 * crumple * (0.45 + radius);
    transformed.y += foldA * 0.045 * crumple * (0.45 + radius);
    transformed.z += (foldA + foldB) * 0.055 * crumple;
    transformed.z += (1.0 - smoothstep(0.08, 0.72, radius)) * 0.16 * crumple;
    transformed.z += sin(angle * 5.0 + uTime * 0.18) * 0.018 * crumple;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
  }
`;

export const paperFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform sampler2D uInkTexture;
  uniform sampler2D uSketchTexture;
  uniform float uInkReady;
  uniform vec2 uSketchDisplaySize;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uCut;
  uniform float uCutSide;

  varying vec2 vUv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec4 source = texture2D(uTexture, vUv);
    vec2 sketchUv = (vUv - 0.5) / uSketchDisplaySize + 0.5;
    float sketchInside =
      step(0.0, sketchUv.x) *
      step(sketchUv.x, 1.0) *
      step(0.0, sketchUv.y) *
      step(sketchUv.y, 1.0);
    sketchUv = clamp(sketchUv, 0.0, 1.0);
    vec3 sketch = texture2D(uSketchTexture, sketchUv).rgb;
    float sketchLuminance = dot(sketch, vec3(0.299, 0.587, 0.114));
    float sketchInk =
      (1.0 - smoothstep(0.16, 0.46, sketchLuminance)) * sketchInside;
    vec3 printedSketch = mix(source.rgb, source.rgb * 0.2, sketchInk * 0.85);
    vec4 drawnInk = texture2D(uInkTexture, vUv);
    float inkAlpha = drawnInk.a * uInkReady;
    vec3 composite = mix(printedSketch, drawnInk.rgb, inkAlpha);
    float alpha = smoothstep(0.025, 0.22, source.a) * uOpacity;

    if (abs(uCutSide) > 0.5) {
      float cutLine = 0.5 + (vUv.x - 0.5) * 0.12;
      float signedCutDistance = (vUv.y - cutLine) * uCutSide;
      float cutFeather = max(fwidth(signedCutDistance) * 0.9, 0.0012);
      float cutGap = uCut * 0.012;
      alpha *= smoothstep(
        cutGap - cutFeather,
        cutGap + cutFeather,
        signedCutDistance
      );
    }

    vec3 posterized = floor(clamp(composite, 0.0, 1.0) * 7.0 + 0.5) / 7.0;
    float luminance = dot(posterized, vec3(0.299, 0.587, 0.114));
    float dotSize = 5.5;
    vec2 dotCell = mod(gl_FragCoord.xy, dotSize) - dotSize * 0.5;
    float dotRadius = dotSize * mix(0.06, 0.24, 1.0 - luminance);
    float dotShape = 1.0 - smoothstep(
      max(0.0, dotRadius - 0.65),
      dotRadius + 0.65,
      length(dotCell)
    );
    vec3 printInk = mix(posterized * 0.6, vec3(0.14, 0.145, 0.145), 0.14);
    vec3 color = mix(posterized, printInk, dotShape * 0.4);
    color += (hash(gl_FragCoord.xy + vec2(uTime * 0.35)) - 0.5) * 0.014;
    // Warm tan shift: the source is more tan/orange, the previous build leaned cyan.
    color *= vec3(0.87, 0.657, 0.525);

    if (alpha < 0.02) {
      discard;
    }

    gl_FragColor = vec4(color, alpha);
  }
`;

export const toolVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const toolFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec3 uColor;
  uniform float uOutline;
  uniform float uOpacity;
  uniform float uTime;
  /* Kekuatan butir halftone di atas warna asli. 0 = PNG apa adanya.
     Dipakai untuk menyatukan alat PNG dengan kertas cetak di sekitarnya. */
  uniform float uHalftone;

  varying vec2 vUv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
  }

  /* Alpha di luar [0,1] dianggap 0 supaya dilation tidak menarik piksel tepi
     tekstur menjadi garis palsu di sisi plane. */
  float alphaAt(vec2 uv) {
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    return texture2D(uTexture, clamp(uv, 0.0, 1.0)).a * inside;
  }

  void main() {
    vec4 source = texture2D(uTexture, vUv);
    float body = smoothstep(0.025, 0.22, source.a);

    /* Cincin luar: radius diambil dari turunan vUv (piksel layar), bukan angka
       UV tetap — alat 640x640 dan 600x600 punya tebal garis yang sama di
       layar berapa pun skalanya. */
    vec2 stepUv = fwidth(vUv) * 2.6;
    float expanded = alphaAt(vUv);
    expanded = max(expanded, alphaAt(vUv + vec2(stepUv.x, 0.0)));
    expanded = max(expanded, alphaAt(vUv - vec2(stepUv.x, 0.0)));
    expanded = max(expanded, alphaAt(vUv + vec2(0.0, stepUv.y)));
    expanded = max(expanded, alphaAt(vUv - vec2(0.0, stepUv.y)));
    expanded = max(expanded, alphaAt(vUv + stepUv));
    expanded = max(expanded, alphaAt(vUv - stepUv));
    expanded = max(expanded, alphaAt(vUv + vec2(stepUv.x, -stepUv.y)));
    expanded = max(expanded, alphaAt(vUv + vec2(-stepUv.x, stepUv.y)));
    float ring = smoothstep(0.02, 0.3, expanded) * uOutline;

    /* Warna asli dipertahankan (permintaan user: "pakai gambar PNG asli").
       Versi sebelumnya memposterisasi ke 6 tingkat lalu menimpa titik gelap,
       yang membuang emas pulpen dan abu gunting. Kini hanya butir tipis +
       grain waktu supaya alat tidak terlihat seperti tempelan digital. */
    vec3 color = source.rgb;
    float luminance = dot(color, vec3(0.299, 0.587, 0.114));
    float dotSize = 5.5;
    vec2 dotCell = mod(gl_FragCoord.xy, dotSize) - dotSize * 0.5;
    float dotRadius = dotSize * mix(0.08, 0.26, 1.0 - luminance);
    float dotShape = 1.0 - smoothstep(
      max(0.0, dotRadius - 0.65),
      dotRadius + 0.65,
      length(dotCell)
    );
    /* Outlier cetak: butir hanya menggelapkan, tidak pernah mencerahkan, jadi
       nada asli tidak terangkat. Skala kecil supaya warna emas tetap terbaca. */
    color = mix(color, color * 0.86, dotShape * uHalftone);
    float grain = hash(gl_FragCoord.xy + vec2(uTime * 0.4)) - 0.5;
    color += grain * 0.014;

    /* Cincin hanya di luar badan alat; di dalam badan tetap gambar aslinya. */
    float alpha = body * uOpacity;
    if (ring > body) {
      color = uColor * (0.95 + 0.1 * hash(floor(vUv * 220.0)));
      alpha = ring * uOpacity;
    }

    if (alpha < 0.02) {
      discard;
    }

    gl_FragColor = vec4(color, alpha);
  }
`;
