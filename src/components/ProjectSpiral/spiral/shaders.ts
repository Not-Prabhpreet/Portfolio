// Faithful port of the pacomepertant.com ProjectPlane shaders (see CARD-ANIMATION-SPEC.md §3).

export const vertexShader = /* glsl */ `
  varying vec2 vUv;
  #define PI 3.14159265359
  uniform float uScrollSpeed;

  void main() {
    vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;

    vec3 newPosition = position;
    // (1) convex bulge: middle of each card pushes toward the viewer
    newPosition.z = sin(uv.x * PI) * 0.2;

    vec4 modelPosition = modelMatrix * vec4(newPosition, 1.0);
    vec4 viewPosition  = viewMatrix * modelPosition;

    // (2) whole-ribbon sideways bow based on vertical world height
    viewPosition.x += pow(worldPosition.y, 2.0) * 0.1;
    // (3) scroll-velocity lean (its sign flips with scroll direction)
    viewPosition.x += sin(uv.y * PI) * uScrollSpeed * 2.0;

    gl_Position = projectionMatrix * viewPosition;
    vUv = uv;
  }
`;

export const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTexture;
  uniform vec2  uPlaneSizes;
  uniform vec2  uImageSizes;
  uniform float uZoom;
  uniform float uColorStrength;
  uniform float uRevealProgress;

  // object-fit: cover UV remap
  vec2 coverUv(vec2 uv, vec2 plane, vec2 image) {
    vec2 ratio = vec2(
      min((plane.x / plane.y) / (image.x / image.y), 1.0),
      min((plane.y / plane.x) / (image.y / image.x), 1.0)
    );
    return vec2(
      uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      uv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
  }

  // rounded-rect signed distance field, centered in [0,1] uv space
  float roundedRectSDF(vec2 p, vec2 size, float radius) {
    vec2 q = abs(p - 0.5) - (size * 0.5 - radius);
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
  }

  void main() {
    vec2 uv = coverUv(vUv, uPlaneSizes, uImageSizes);
    vec2 zoomedUv = (uv - 0.5) / uZoom + 0.5;     // hover zoom around center

    vec4 color = texture2D(uTexture, zoomedUv);
    color = mix(color, vec4(0.0, 0.0, 0.0, 1.0), uColorStrength); // hover darken

    // grow a rounded rect from nothing -> full card (reveal / hide)
    float reveal = clamp(uRevealProgress, 0.0, 1.0);
    vec2  revealSize = vec2(reveal);
    float radius = 0.05 * reveal;
    float sdf = roundedRectSDF(vUv, revealSize, radius);
    float alpha = 1.0 - smoothstep(0.0, 0.002, sdf);
    alpha *= smoothstep(0.1, 1.0, uRevealProgress);

    gl_FragColor = vec4(color.rgb, color.a * alpha);
  }
`;
