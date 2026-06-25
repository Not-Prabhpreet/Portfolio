// Full-screen post-process: velocity-driven sphere/barrel warp + radial zoom blur.
// Faithful port of yutaabe's `ve` shader (see PLAYGROUND-WALL-SPEC.md §3).

export const postVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const postFragment = (samples: number) => /* glsl */ `
  uniform sampler2D uScene;
  uniform float uStrength;
  uniform float uRadialBlur;
  varying vec2 vUv;
  #define PI 3.14159265359
  #define SAMPLES ${samples}

  void main() {
    if (uStrength < 0.001 && uRadialBlur < 0.001) {
      gl_FragColor = texture2D(uScene, vUv);
      return;
    }
    vec2 c = vUv * 2.0 - 1.0;
    float r = length(c);
    float rSphere = mix(r, sin(r * PI * 0.5), uStrength * 0.7);
    vec2 uv = (r > 0.001) ? (c / r * rSphere) * 0.5 + 0.5 : vUv;
    uv = clamp(uv, 0.0, 1.0);

    vec2 dir = uv - vec2(0.5);
    float amt = dot(dir, dir) * uRadialBlur;
    vec4 acc = vec4(0.0);
    for (int i = 0; i < SAMPLES; i++) {
      float k = float(i) / float(SAMPLES - 1);
      acc += texture2D(uScene, uv - dir * k * amt);
    }
    gl_FragColor = acc / float(SAMPLES);
  }
`;

// ---- per-tile shaders ----
export const tileVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const tileFragment = /* glsl */ `
  uniform sampler2D uTexA;
  uniform bool  uHasA;
  uniform vec2  uRepeatA;
  uniform vec2  uOffsetA;

  uniform sampler2D uTexB;
  uniform bool  uHasB;
  uniform vec2  uRepeatB;
  uniform vec2  uOffsetB;

  uniform float uMix;     // 0 = A, 1 = B
  uniform float uHover;
  uniform vec3  uFlat;
  varying vec2 vUv;

  float rand(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec3 colA = uHasA ? texture2D(uTexA, vUv * uRepeatA + uOffsetA).rgb : uFlat;
    vec3 col = colA;

    // pixel / block dissolve from A -> B
    if (uHasB) {
      vec3 colB = texture2D(uTexB, vUv * uRepeatB + uOffsetB).rgb;
      vec2 cells = vec2(16.0, 11.0);
      vec2 cell = floor(vUv * cells);
      float th = rand(cell);
      float m = smoothstep(th, th + 0.06, uMix);
      col = mix(colA, colB, m);
    }

    // cyan edge glow on hover
    vec2 d = abs(vUv - 0.5) * 2.0;
    float edge = max(d.x, d.y);
    float line = smoothstep(0.95, 1.0, edge);
    float bloom = pow(smoothstep(0.5, 1.0, edge), 2.5);
    col += vec3(0.188, 0.722, 1.0) * (line * 2.2 + bloom * 0.4) * uHover;

    gl_FragColor = vec4(col, 1.0);
  }
`;
