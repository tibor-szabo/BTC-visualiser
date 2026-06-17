import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'

// Post-processing gives the painterly bloom and quiet film grain that tie the
// look together. Bloom swells with the beacon and recedes in calm.
export default function Effects({ mood, isMobile }) {
  const bloomRef = useRef()

  useFrame(() => {
    if (bloomRef.current) {
      const m = mood.current
      // brighter, softer glow in calm; tighter and dimmer under tension
      bloomRef.current.intensity = 0.6 + (1 - m.tension) * 0.7 + m.feeHeat * 0.3
    }
  })

  return (
    <EffectComposer multisampling={isMobile ? 0 : 4} disableNormalPass>
      <Bloom
        ref={bloomRef}
        intensity={0.9}
        luminanceThreshold={0.35}
        luminanceSmoothing={0.4}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.25} darkness={0.85} />
      {!isMobile && <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.18} />}
    </EffectComposer>
  )
}
