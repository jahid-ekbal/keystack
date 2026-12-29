precision highp float;

uniform vec3 uCoreColor;
uniform vec3 uLimeGold;
uniform vec3 uAmberFlame;

varying float vLayer;
varying float vDepth;
varying float vFalloff;
varying float vHemisphere;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float alpha = smoothstep(0.5, 0.0, d);
  alpha *= alpha;

  // Upper hemisphere fiery amber-gold transitioning into luminous lime-gold
  vec3 baseHue = mix(uLimeGold, uAmberFlame, clamp(vHemisphere, 0.0, 1.0));
  vec3 color = mix(uCoreColor, baseHue, smoothstep(0.12, 0.92, vLayer + vHemisphere * 0.45));
  color += vec3(0.95, 0.98, 0.75) * vDepth * 0.10;
  color = mix(color * 0.35, color, clamp(vFalloff + vLayer * 0.3, 0.0, 1.0));
  alpha *= mix(0.42, 1.0, clamp(vDepth * 0.8 + vLayer * 0.25, 0.0, 1.0));

  gl_FragColor = vec4(color, alpha);
}
