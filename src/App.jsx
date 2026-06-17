import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import Scene from './scene/Scene'
import Overlay from './ui/Overlay'
import { useMempoolSocket } from './hooks/useMempoolSocket'
import { useIsMobile } from './hooks/useIsMobile'

export default function App() {
  useMempoolSocket() // open the live feed
  const isMobile = useIsMobile()

  return (
    <div className="app">
      <Canvas
        className="canvas"
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ position: [0, 1.2, 12], fov: 42, near: 0.1, far: 200 }}
      >
        <color attach="background" args={['#0A0E1A']} />
        <Suspense fallback={null}>
          <Scene isMobile={isMobile} />
        </Suspense>
      </Canvas>
      <Overlay />
    </div>
  )
}
