import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useBlockchainStore } from '../store/useBlockchainStore'

// The beacon — a vertical shaft of light at the summit marking the chain tip.
// It breathes slowly, flickers when a block is overdue, and flares brightly
// the instant a new block is mined.
export default function Beacon({ palette, mood }) {
  const flash = useRef(0)

  // flare on every new block
  useEffect(() => {
    const unsub = useBlockchainStore.subscribe((s, prev) => {
      if (s.blockEvent !== prev.blockEvent) flash.current = 1
    })
    return unsub
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#FFE9C4') },
      uFlash: { value: 0 },
      uOverdue: { value: 0 },
    }),
    []
  )

  useFrame((_, dt) => {
    flash.current = Math.max(0, flash.current - dt * 1.6)
    uniforms.uTime.value += dt
    uniforms.uColor.value.copy(palette.beacon)
    uniforms.uFlash.value = flash.current
    uniforms.uOverdue.value = mood.current.overdue
  })

  return (
    <group position={[0, 3.0, 0]}>
      {/* the shaft */}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[0.06, 0.45, 12, 24, 1, true]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          uniforms={uniforms}
          vertexShader={SHAFT_VERT}
          fragmentShader={SHAFT_FRAG}
        />
      </mesh>
      {/* bright core point at the summit */}
      <mesh>
        <sphereGeometry args={[0.18, 16, 16]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={uniforms}
          vertexShader={CORE_VERT}
          fragmentShader={CORE_FRAG}
        />
      </mesh>
    </group>
  )
}

const SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SHAFT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uFlash;
  uniform float uOverdue;

  void main() {
    // fade out toward the top, soft at the radial edges
    float vertical = pow(1.0 - vUv.y, 1.5);
    float radial = smoothstep(0.0, 0.5, 0.5 - abs(vUv.x - 0.5));
    float pulse = 0.7 + 0.3 * sin(uTime * 1.5);
    // overdue blocks make the beacon flicker nervously
    float flicker = 1.0 - uOverdue * 0.4 * (0.5 + 0.5 * sin(uTime * 9.0));
    float a = vertical * radial * pulse * flicker;
    a += uFlash * vertical * 1.5;
    gl_FragColor = vec4(uColor, a * 0.6);
  }
`

const CORE_VERT = /* glsl */ `
  varying vec3 vN;
  void main() {
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const CORE_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vN;
  uniform vec3 uColor;
  uniform float uFlash;
  uniform float uTime;
  void main() {
    float pulse = 0.8 + 0.2 * sin(uTime * 1.5);
    float intensity = (1.2 + uFlash * 2.0) * pulse;
    gl_FragColor = vec4(uColor * intensity, 1.0);
  }
`
