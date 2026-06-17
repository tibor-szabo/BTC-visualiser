import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { CALM, STORM, blendPalette, makePaletteTarget } from '../config/palettes'
import { useMood } from '../hooks/useMood'
import Atmosphere from './Atmosphere'
import MountainRange from './MountainRange'
import Mountain from './Mountain'
import Beacon from './Beacon'
import Mempool from './Mempool'
import BlockStrokes from './BlockStrokes'
import Effects from './Effects'

// Top-level orchestrator. Each frame it (1) updates mood from live data and
// (2) blends the master palette between the calm and storm poles. Children read
// `palette` and `mood` and update their own uniforms — no React re-renders on
// the render loop.
export default function Scene({ isMobile }) {
  const { mood, update } = useMood()
  const palette = useMemo(() => makePaletteTarget(), [])

  // run FIRST each frame (Scene mounts before children) so downstream layers
  // read fresh mood + palette values.
  useFrame((state, dt) => {
    update(Math.min(dt, 0.05))
    blendPalette(palette, CALM, STORM, mood.current.tension)

    // slow cinematic camera breathing
    const t = state.clock.elapsedTime
    state.camera.position.x = Math.sin(t * 0.08) * 0.6 + state.pointer.x * 0.4
    state.camera.position.y = 1.2 + Math.sin(t * 0.11) * 0.25
    state.camera.lookAt(0, 1.0, 0)
  })

  const particleCount = isMobile ? 500 : 1500

  return (
    <>
      <Atmosphere palette={palette} mood={mood} />
      <MountainRange palette={palette} />
      <Mountain palette={palette} mood={mood} />
      <Beacon palette={palette} mood={mood} />
      <Mempool mood={mood} count={particleCount} />
      <BlockStrokes />
      <Effects mood={mood} isMobile={isMobile} />
    </>
  )
}
