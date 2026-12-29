precision mediump float;

uniform float uTime;
uniform float uProgress;
uniform vec2 uResolution;
uniform float uReducedMotion;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 p = (vUv - 0.5) * aspect;
  float r = length(p);
  float angle = atan(p.y, p.x);

  // Obsidian-olive dark background with subtle film grain
  vec3 bg = vec3(0.024, 0.028, 0.020);
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.016;
  bg += grain;

  // Progress arc sweep (clockwise from top)
  float normAngle = fract((1.5707963 - angle) / 6.2831853);
  float arcMask = step(normAngle, clamp(uProgress, 0.03, 1.0));

  // Primary lime-gold ring
  float ringRadius = 0.24 + 0.02 * uProgress;
  float ringDist = abs(r - ringRadius);
  float coreBand = smoothstep(0.010, 0.001, ringDist) * arcMask;
  float haloBand = smoothstep(0.058, 0.002, ringDist) * arcMask;

  float motionPhase = uReducedMotion > 0.5 ? 0.0 : uTime * 3.1;
  float pulse = 0.65 + 0.35 * sin(angle * 6.0 - motionPhase);

  // Outer 24-segment calibration ticks
  float segAngle = fract(normAngle * 24.0);
  float segDash = step(0.28, segAngle);
  float outerRing = smoothstep(0.005, 0.001, abs(r - (ringRadius + 0.055))) * segDash * 0.45;

  vec3 limeGold = vec3(0.831, 0.937, 0.396);
  vec3 amberGold = vec3(0.961, 0.722, 0.239);
  vec3 ringColor = mix(amberGold, limeGold, pulse);

  vec3 col = bg;
  col += ringColor * coreBand * 1.4;
  col += limeGold * haloBand * 0.34;
  col += amberGold * outerRing;

  gl_FragColor = vec4(col, 1.0);
}
