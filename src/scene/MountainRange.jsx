import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Distant parallax ridges behind the central peak. Flat Gris-style bands that
// sway almost imperceptibly and tint with the mood palette.
export default function MountainRange({ palette }) {
  return (
    <group position={[0, -1.5, -8]}>
      <Ridge y={1.2} z={0} amp={1.4} seed={3} colorKey="ridgeFar" palette={palette} parallax={0.02} />
      <Ridge y={0.6} z={3} amp={1.9} seed={11} colorKey="ridgeFar" palette={palette} parallax={0.05} />
      <Ridge y={0.0} z={6} amp={2.4} seed={19} colorKey="ridgeNear" palette={palette} parallax={0.09} />
    </group>
  )
}

function Ridge({ y, z, amp, seed, colorKey, palette, parallax }) {
  const ref = useRef()
  const matRef = useRef()
  const { pointer } = useThree()

  const geometry = useMemo(() => buildRidge(seed, amp), [seed, amp])

  useFrame((state) => {
    // gentle parallax toward the pointer + slow drift
    if (ref.current) {
      ref.current.position.x = pointer.x * parallax * 6
    }
    if (matRef.current) matRef.current.color.copy(palette[colorKey])
  })

  return (
    <mesh ref={ref} geometry={geometry} position={[0, y, z]}>
      <meshBasicMaterial ref={matRef} toneMapped={false} fog={false} />
    </mesh>
  )
}

// Build a wide, jagged ridge as a filled triangle strip silhouette.
function buildRidge(seed, amp) {
  const width = 60
  const segments = 80
  const positions = []
  const indices = []

  const rand = mulberry32(seed)
  const heights = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const ridge =
      Math.sin(t * Math.PI * 3 + seed) * 0.4 +
      Math.sin(t * Math.PI * 7 + seed * 2) * 0.2 +
      (rand() - 0.5) * 0.5
    heights.push(ridge * amp)
  }

  const bottom = -8
  for (let i = 0; i <= segments; i++) {
    const x = -width / 2 + (i / segments) * width
    positions.push(x, heights[i], 0) // top
    positions.push(x, bottom, 0) // bottom
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  return g
}

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
