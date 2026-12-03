import { Float32BufferAttribute, PlaneGeometry } from 'three'

// u and v locate points on the sheet, from its upper left. All elevations
// and terrace intervals are fixed in this coordinate system.
export const sheetHeight = 10
export const fieldOfView = 14
export const tilt = 0.245
export const distance = sheetHeight / (2 * Math.tan(fieldOfView * Math.PI / 360))
export const eyeY = -distance * Math.sin(tilt)
export const eyeZ = distance * Math.cos(tilt)

const cuts = [0.093, 0.253, 0.442, 0.659]
const widths = [0.016, 0.022, 0.017, 0.024]
const rises = [0.106, 0.178, 0.136, 0.166]
export const terraceUniforms = { cuts: { value: cuts }, widths: { value: widths } }

export function sheetU(u: number, aspect: number) {
  const visibleWidth = Math.min(1, Math.max(0.44, aspect / 1.16))
  return 0.5 + (u - 0.5) * visibleWidth
}

function smoothstep(lo: number, hi: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}

function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}

function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const top = hash(ix, iy) * (1 - sx) + hash(ix + 1, iy) * sx
  const bottom = hash(ix, iy + 1) * (1 - sx) + hash(ix + 1, iy + 1) * sx
  return top + (bottom - top) * sy
}

export function elevation(u: number, v: number) {
  const a = u * 1.6, b = v
  const bend = noise(a * 3.8 + 12.0, b * 3.8 + 5.1)
  const fold = noise(a * 9.5 - b * 2.6, b * 9.1 + a * 2.2)
  const burr = noise(a * 28 + 3.7, b * 28)
  const x = u + 0.037 * noise(a * 4.8, b * 4.8 - 3.9) + 0.012 * fold
  const y = v + 0.057 * bend + 0.02 * fold + 0.0046 * burr
  const north = 0.84 * (1 - Math.hypot((x - 0.80) / 0.46, (y + 0.132) / 0.397))
  const west = 0.68 * (1 - Math.hypot((x + 0.18) / 0.281, (y - 0.245) / 0.37))
  const bank = 1.07 * (1 - Math.hypot((x - 0.105) / 0.362, (y - 1.083) / 0.363))
  const southwest = bank + smoothstep(-0.02, 0.28, bank) * (
    0.047 * noise(a * 9 - 2.8, b * 8.2) + 0.019 * noise(a * 17 + b * 6, b * 16)
  )
  const southeast = 0.68 * (1 - Math.hypot((x - 0.91) / 0.45, (y - 1.17) / 0.332))
  return Math.max(-0.08, north, west, southwest, southeast)
}

export function relief(h: number, u: number, v: number) {
  const foreground = smoothstep(0.47, 0.85, v) * (1 - smoothstep(0.33, 0.63, u))
  const spread = 1 + 0.83 * foreground + 0.18 * Math.sin(22 * u + 3 * Math.sin(11 * v))
  let z = Math.max(0, h) * 0.22
  for (let i = 0; i < cuts.length; i++) {
    z += rises[i] * smoothstep(cuts[i], cuts[i] + widths[i] * spread, h)
  }
  return z
}

// Intersect a camera ray with the flat sheet. This preserves the composition
// at different aspect ratios while keeping the relief in perspective.
export function floorPoint(u: number, v: number, aspect: number) {
  const sy = (0.5 - v) * sheetHeight
  const y = sy / (Math.cos(tilt) - sy * Math.sin(tilt) / distance)
  const x = (u - 0.5) * sheetHeight * aspect * (1 + y * Math.sin(tilt) / distance)
  return { x, y }
}

export function makeTerrain(aspect: number) {
  const mesh = new PlaneGeometry(1, 1, 336, 216)
  const positions = mesh.getAttribute('position')
  const uv = mesh.getAttribute('uv')
  const heights = new Float32Array(positions.count)
  for (let i = 0; i < positions.count; i++) {
    const u = 0.5 + positions.getX(i) * 1.12
    const v = 0.5 - positions.getY(i) * 1.12
    const atlasU = sheetU(u, aspect)
    const h = elevation(atlasU, v)
    const { x, y } = floorPoint(u, v, aspect)
    positions.setXYZ(i, x, y, relief(h, atlasU, v))
    uv.setXY(i, atlasU, v)
    heights[i] = h
  }
  mesh.setAttribute('heightOnSheet', new Float32BufferAttribute(heights, 1))
  mesh.computeBoundingSphere()
  return mesh
}
