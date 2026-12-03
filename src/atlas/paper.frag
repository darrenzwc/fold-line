precision highp float;

uniform float cuts[4];
uniform float widths[4];
uniform float pixelRatio;
varying float vHeight;
varying vec2 vSheet;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float bell(float x) {
  return exp(-x * x);
}

// Distance to the nearest fixed-height contour, filtered in screen pixels.
float engravedLine(float index, float halfWidth) {
  float slope = max(fwidth(index), 0.0001);
  float d = abs(fract(index + 0.5) - 0.5) / slope;
  return 1.0 - smoothstep(max(0.0, halfWidth * pixelRatio - 0.48),
                          halfWidth * pixelRatio + 0.48, d);
}

void main() {
  vec2 p = vSheet * vec2(1536.0, 960.0);
  float tooth = hash(floor(p * 1.5));
  float pulp = noise(p * 0.23);
  float cloud = noise(p * 0.011) * 0.7 + noise(p * 0.035) * 0.3;
  float fiber = smoothstep(0.76, 0.96, noise(p * vec2(0.55, 0.14) + 37.0));
  float grain = (tooth - 0.5) * 0.019 + (pulp - 0.5) * 0.012
                + (cloud - 0.5) * 0.011 - fiber * 0.008;
  vec3 paper = vec3(0.981, 0.956, 0.898) + grain * vec3(0.9, 1.0, 1.1);
  vec3 stock = paper;
  vec3 umber = vec3(0.52, 0.364, 0.243);

  float h = vHeight + (pulp - 0.5) * 0.0017;
  float presence = smoothstep(-0.029, 0.056, h);
  float foreground = smoothstep(0.47, 0.85, vSheet.y) * (1.0 - smoothstep(0.33, 0.63, vSheet.x));
  float wear = noise(p * 0.051) * 0.5 + noise(p * 0.016 + 10.0) * 0.5;
  float faceLight = dot(normalize(vec2(dFdx(vHeight), dFdy(vHeight)) + vec2(1e-8)),
                        vec2(-0.56, 0.828)) * 0.5 + 0.5;

  // Finer burin marks traverse the bedding. Slight changes in pressure and
  // occasional breaks keep the engraving visible against the paper tooth.
  float index = h * 77.0 + 0.36 * sin(h * 40.0 + vSheet.x * 5.4)
                + 0.11 * sin(h * 62.0 + vSheet.y * 11.0);
  float lineWeight = hash(vec2(floor(index + 0.5), 3.2));
  float ink = engravedLine(index, 0.37 + lineWeight * 0.22);
  float transfer = mix(0.26, 1.0, smoothstep(0.24, 0.66, wear + lineWeight * 0.09));
  float fineInk = ink * transfer * presence * (0.211 + lineWeight * 0.12 + foreground * 0.14);
  paper = mix(paper, vec3(0.82, 0.711, 0.564), presence * (0.061 + max(h, 0.0) * 0.096));
  paper = mix(paper, umber, fineInk);

  // Each step has a contact shadow, a hatched cut face, and a thin lit lip.
  // The same intervals also raise the mesh in the vertex geometry.
  float etchX = p.x + 0.26 * p.y + 1.65 * sin(p.y * 0.048) + 1.9 * wear;
  float etchY = p.y - 0.29 * p.x + 1.32 * sin(p.x * 0.05) + 1.3 * wear;
  float hatchX = engravedLine(etchX * 0.39, 0.32);
  float hatchY = engravedLine(etchY * 0.37, 0.32);
  float faceAlongX = abs(dFdy(vHeight)) / (fwidth(vHeight) + 1e-7);
  float hatch = mix(hatchY, hatchX, smoothstep(0.2, 0.78, faceAlongX));
  float spread = 1.0 + 0.83 * foreground + 0.18 * sin(22.0 * vSheet.x + 3.0 * sin(11.0 * vSheet.y));
  for (int i = 0; i < 4; i++) {
    float t = (h - cuts[i]) / (widths[i] * spread);
    float face = smoothstep(-0.08, 0.19, t) * (1.0 - smoothstep(0.84, 1.04, t));
    float contact = bell((t + 0.03) / 0.29) + 0.33 * bell((t + 0.38) / 0.58);
    float shadow = contact * (0.10 + faceLight * 0.13 + foreground * 0.07);
    paper = mix(paper, umber, shadow);
    float cut = face * (0.17 + 0.22 * faceLight + 0.23 * foreground
                        + 0.12 * (1.0 - t) + 0.09 * (wear - 0.5));
    paper = mix(paper, mix(vec3(0.69, 0.527, 0.362), vec3(0.62, 0.431, 0.272), foreground), cut);
    paper = mix(paper, umber, hatch * face * (0.14 + 0.14 * wear + 0.08 * foreground));
    paper = mix(paper, umber, 0.25 * bell((t - 0.91) / 0.085));
    paper = mix(paper, vec3(1.0, 0.981, 0.926), 0.75 * bell((t - 1.08) / 0.16));
  }

  vec2 corner = min(vSheet, 1.0 - vSheet);
  float margin = (1.0 - smoothstep(0.05, 0.19, corner.x)) * (1.0 - smoothstep(0.03, 0.13, corner.y));
  gl_FragColor = vec4(mix(paper, stock, 0.47 * margin), 1.0);
}
