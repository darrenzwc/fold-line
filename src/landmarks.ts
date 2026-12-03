export type Landmark = {
  name: string
  kind: 'start' | 'target' | 'nearby'
  u: number
  v: number
  diameter: number
}

export function boardLandmarks(compact: boolean): Landmark[] {
  return [
    { name: 'candle', kind: 'start', u: compact ? 0.19 : 0.232, v: compact ? 0.673 : 0.647, diameter: compact ? 10 : 12 },
    { name: 'lantern', kind: 'target', u: compact ? 0.67 : 0.828, v: compact ? 0.61 : 0.592, diameter: compact ? 19 : 22 },
    { name: 'wax', kind: 'nearby', u: compact ? 0.13 : 0.19, v: compact ? 0.303 : 0.353, diameter: 5 },
    { name: 'flame', kind: 'nearby', u: compact ? 0.67 : 0.649, v: compact ? 0.218 : 0.267, diameter: 5 },
  ]
}
