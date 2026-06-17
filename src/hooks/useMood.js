import { useRef } from 'react'
import { useBlockchainStore } from '../store/useBlockchainStore'

// ─────────────────────────────────────────────────────────────────────────────
// MOOD — the bridge between data and feeling.
// Network state → a small set of 0..1 channels the whole scene listens to.
// We compute targets from the store, then damp toward them every frame so the
// atmosphere *breathes* between states instead of snapping. Lives in a ref so
// it never triggers React re-renders.
// ─────────────────────────────────────────────────────────────────────────────

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
// frame-rate independent exponential smoothing
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt))

const TARGET_BLOCK_TIME = 600 // seconds

export function useMood() {
  const mood = useRef({
    // current (smoothed)
    tension: 0,
    congestion: 0,
    overdue: 0,
    activity: 0,
    feeHeat: 0,
    // raw targets
    _t: { tension: 0, congestion: 0, overdue: 0, activity: 0, feeHeat: 0 },
  })

  // call once per frame from Scene's useFrame
  const update = (dt) => {
    const s = useBlockchainStore.getState()
    const now = Date.now() / 1000

    const congestion = clamp01((s.backlogBlocks || 0) / 8)
    const overdue = clamp01((now - s.lastBlockTime - 0.5 * TARGET_BLOCK_TIME) / 1500)
    const countActivity = clamp01((s.mempoolCount || 0) / 60000)
    const activity = Math.max(congestion, countActivity)
    const feeHeat = clamp01((s.medianFee || 0) / 120)
    const tension = clamp01(0.7 * congestion + 0.5 * overdue)

    const t = mood.current._t
    t.tension = tension
    t.congestion = congestion
    t.overdue = overdue
    t.activity = activity
    t.feeHeat = feeHeat

    const m = mood.current
    m.tension = damp(m.tension, t.tension, 0.6, dt)
    m.congestion = damp(m.congestion, t.congestion, 0.8, dt)
    m.overdue = damp(m.overdue, t.overdue, 0.5, dt)
    m.activity = damp(m.activity, t.activity, 1.2, dt)
    m.feeHeat = damp(m.feeHeat, t.feeHeat, 1.0, dt)
  }

  return { mood, update }
}
