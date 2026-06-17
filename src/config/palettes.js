import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// ART DIRECTION
// The scene interpolates between two emotional poles based on network state.
// Every color the renderer uses ultimately derives from these two palettes,
// blended by `mood.tension` (0 = calm, 1 = congested storm).
// ─────────────────────────────────────────────────────────────────────────────

const c = (hex) => new THREE.Color(hex)

// CALM — regular blocks, quiet mempool. Dawn over still water.
export const CALM = {
  skyTop: c('#16223F'),
  skyMid: c('#3B5C7E'),
  skyHorizon: c('#E8A07A'),
  glow: c('#F2D8B8'),
  ridgeFar: c('#243A5A'),
  ridgeNear: c('#1C2C46'),
  mountainDark: c('#21314D'),
  mountainLit: c('#4A6FA5'),
  beacon: c('#FFE9C4'),
  fog: c('#2A3E5E'),
}

// CONGESTED — backlog, overdue block, fee pressure. A bruised storm.
export const STORM = {
  skyTop: c('#07090F'),
  skyMid: c('#241A38'),
  skyHorizon: c('#5C2A4A'),
  glow: c('#8A3B5C'),
  ridgeFar: c('#1A1228'),
  ridgeNear: c('#120C1E'),
  mountainDark: c('#140E22'),
  mountainLit: c('#3A2A52'),
  beacon: c('#9CC7FF'),
  fog: c('#16101F'),
}

// Mempool particle heat ramp — low fee (cool amber) → high fee (hot white/red).
export const FEE_RAMP = {
  low: c('#FFB36B'),
  mid: c('#FFF4D6'),
  high: c('#FF6B6B'),
}

// Blend two palettes into a target object of THREE.Color (reused, no allocation).
export function blendPalette(target, a, b, t) {
  for (const key in a) {
    if (!target[key]) target[key] = new THREE.Color()
    target[key].copy(a[key]).lerp(b[key], t)
  }
  return target
}

export function makePaletteTarget() {
  const out = {}
  for (const key in CALM) out[key] = new THREE.Color()
  return out
}
