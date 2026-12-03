attribute float heightOnSheet;
varying float vHeight;
varying vec2 vSheet;

void main() {
  vHeight = heightOnSheet;
  vSheet = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
