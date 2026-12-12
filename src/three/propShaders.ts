// Shader prop gantung B4 — dua plane per prop seperti acuan:
// border (siluet warna, wobble 8 frame) di belakang, gambar berhalftone di depan.
// Versi klon: atlas wobble acuan diganti wobble sinus terkuantisasi 8 frame.
// -----------------------------------------------------------------------------

export const propVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Border: alpha silhouette dari tekstur, diwarnai uColor, UV goyang per frame. */
export const propBorderFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uHold;
  uniform float uWobble;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    float frame = floor(uTime * uHold);
    vec2 wobble = vec2(sin(frame * 1.7), cos(frame * 2.3)) * uWobble;
    vec4 source = texture2D(uTexture, clamp(vUv + wobble, 0.0, 1.0));

    float alpha = smoothstep(0.3, 0.55, source.a) * uOpacity;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

/** Gambar: warna asli + titik halftone gelap di area pekat, alpha dihaluskan. */
export const propImageFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uHalftone;
  uniform float uDotSize;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec4 source = texture2D(uTexture, vUv);
    float alpha = smoothstep(0.025, 0.22, source.a) * uOpacity;
    if (alpha < 0.01) discard;

    vec3 color = source.rgb;
    float luminance = dot(color, vec3(0.299, 0.587, 0.114));
    float posterized = floor(clamp(luminance, 0.0, 1.0) * 5.0 + 0.5) / 5.0;
    float darkness = 1.0 - posterized;

    vec2 cell = mod(gl_FragCoord.xy, uDotSize) - uDotSize * 0.5;
    float radius = uDotSize * mix(0.08, 0.34, smoothstep(0.05, 0.85, darkness));
    float dotShape = 1.0 - smoothstep(
      max(0.0, radius - 0.7),
      radius + 0.7,
      length(cell)
    );

    vec3 ink = vec3(0.121, 0.137, 0.133);
    color = mix(color, ink, dotShape * uHalftone * smoothstep(0.15, 0.5, source.a));
    // Volume ilusi: bawah sedikit gelap, saturasi turun supaya menyatu langit Dusk.
    color *= mix(0.9, 1.0, smoothstep(0.0, 0.55, vUv.y));
    color = mix(color, vec3(dot(color, vec3(0.299, 0.587, 0.114))), 0.07);

    float grain = fract(sin(dot(gl_FragCoord.xy + uTime * 0.5, vec2(127.1, 311.7))) * 43758.5453);
    color += (grain - 0.5) * 0.018;

    gl_FragColor = vec4(color, alpha);
  }
`;

/* Angsa `design-flight` — ekstrak acuan `en` (border silhouette kuning) + `et`
   (gambar halftone). Vertex pakai `propVertexShader` di atas. */

/** Border: alpha silhouette diperluas 8 arah + jitter/pulse, diwarnai uColor. */
export const gooseBorderFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSeed;

  varying vec2 vUv;

  float hash(float value) {
    return fract(sin(value * 91.713) * 43758.5453123);
  }

  float alphaAt(vec2 offset) {
    return texture2D(uTexture, vUv + offset).a;
  }

  void main() {
    float hold = floor(uTime * 5.0) + uSeed * 17.0;
    float jitterX = (hash(hold + 1.0) - 0.5) * 0.0042;
    float jitterY = (hash(hold + 7.0) - 0.5) * 0.0084;
    /* Radius UV dipisah x/y karena plane angsa lebar (736x381). Nilai ini
       setara ~6px di layar 1440 supaya cincinnya rata semua sisi. */
    float pulse = 0.86 + hash(hold + 13.0) * 0.3;
    vec2 radius = vec2(0.0132, 0.0255) * pulse;
    vec2 jitter = vec2(jitterX, jitterY);

    float expanded = alphaAt(jitter);
    expanded = max(expanded, alphaAt(jitter + vec2(radius.x, 0.0)));
    expanded = max(expanded, alphaAt(jitter + vec2(-radius.x, 0.0)));
    expanded = max(expanded, alphaAt(jitter + vec2(0.0, radius.y)));
    expanded = max(expanded, alphaAt(jitter + vec2(0.0, -radius.y)));
    expanded = max(expanded, alphaAt(jitter + vec2(radius.x, radius.y)));
    expanded = max(expanded, alphaAt(jitter + vec2(-radius.x, radius.y)));
    expanded = max(expanded, alphaAt(jitter + vec2(radius.x, -radius.y)));
    expanded = max(expanded, alphaAt(jitter + vec2(-radius.x, -radius.y)));

    float alpha = smoothstep(0.035, 0.24, expanded) * uOpacity;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(uColor, alpha);
    /* uColor sudah linear (ColorManagement). Tanpa encode, warna tampil gelap. */
    #include <colorspace_fragment>
  }
`;

/* Halo B10 — blob warna kasar di belakang subjek. Satu shader untuk angsa
   (kuning) dan penerjun (merah). Tepi digoyang 3 sinus sudut yang dikuantisasi
   6 frame supaya terasa gambar tangan, bukan lingkaran vektor. */

export const haloFragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSeed;
  uniform float uRough;

  varying vec2 vUv;

  float hash(float value) {
    return fract(sin(value * 78.233) * 43758.5453123);
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float angle = atan(p.y, p.x);
    float frame = floor(uTime * 6.0);

    float wob = sin(angle * 3.0 + uSeed + frame * 0.7) * 0.055
      + sin(angle * 5.0 - uSeed * 1.7) * 0.035
      + sin(angle * 9.0 + frame * 0.35) * 0.022;

    /* Rasio bulat diurus oleh plane masing-masing prop; di sini lingkaran murni. */
    float radius = length(p);
    float edge = 0.9 + wob * uRough;
    float alpha = 1.0 - smoothstep(edge - 0.04, edge + 0.02, radius);
    if (alpha < 0.01) discard;

    float grain = hash(floor(gl_FragCoord.x / 2.0) + floor(gl_FragCoord.y / 2.0) * 57.0 + uSeed);
    vec3 color = uColor * (0.96 + grain * 0.08);
    float rim = smoothstep(edge - 0.13, edge - 0.02, radius);
    color = mix(color, color * 0.86, rim * 0.55);

    gl_FragColor = vec4(color, alpha * uOpacity);
    /* uColor sudah linear (ColorManagement). Tanpa encode, warna tampil gelap. */
    #include <colorspace_fragment>
  }
`;

/** Gambar: posterize 6 + halftone dotSize 5.5, ink gelap. */
export const gooseImageFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uTime;

  varying vec2 vUv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec4 source = texture2D(uTexture, vUv);
    float alpha = smoothstep(0.025, 0.22, source.a) * uOpacity;

    vec3 posterized = floor(clamp(source.rgb, 0.0, 1.0) * 6.0 + 0.5) / 6.0;
    float luminance = dot(posterized, vec3(0.299, 0.587, 0.114));
    float dotSize = 5.5;
    vec2 dotCell = mod(gl_FragCoord.xy, dotSize) - dotSize * 0.5;
    float dotRadius = dotSize * mix(0.08, 0.3, 1.0 - luminance);
    float dotShape = 1.0 - smoothstep(
      max(0.0, dotRadius - 0.65),
      dotRadius + 0.65,
      length(dotCell)
    );
    vec3 ink = mix(posterized * 0.56, vec3(0.14, 0.145, 0.145), 0.2);
    vec3 color = mix(posterized, ink, dotShape * 0.42);
    color *= mix(0.9, 1.0, smoothstep(0.0, 0.55, vUv.y));
    color = mix(color, vec3(dot(color, vec3(0.299, 0.587, 0.114))), 0.07);
    float grain = hash(gl_FragCoord.xy + vec2(uTime * 0.4)) - 0.5;
    color += grain * 0.018;

    if (alpha < 0.02) discard;
    gl_FragColor = vec4(color, alpha);
    /* Tekstur SRGB di-decode ke linear saat sampling; encode lagi ke sRGB. */
    #include <colorspace_fragment>
  }
`;
