attribute float aSize;
attribute float aLayer;
attribute float aHemisphere;

uniform float uTime;
uniform float uPointSize;
uniform float uScroll;

varying float vLayer;
varying float vDepth;
varying float vFalloff;
varying float vHemisphere;

void main() {
  vec3 pos = position;
  float breathe = 1.0 + sin(uTime * 0.75 + aLayer * 4.5 + pos.y * 1.4) * 0.012;
  pos *= breathe;

  // Subtle scroll pulse outward during chapter transition
  pos *= 1.0 + smoothstep(0.12, 0.5, uScroll) * 0.06;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = uPointSize * aSize * (1.0 / max(0.25, -mvPosition.z));
  gl_Position = projectionMatrix * mvPosition;

  vLayer = aLayer;
  vDepth = smoothstep(-2.0, 2.0, pos.z);
  vFalloff = smoothstep(2.6, 0.25, length(pos));
  vHemisphere = aHemisphere;
}
