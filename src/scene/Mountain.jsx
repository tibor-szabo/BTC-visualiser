import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// The central peak — the blockchain itself. Low-poly faceted cone with a
// base→summit gradient, a lit/shadow face split, and subtle painterly grain.
export default function Mountain({ palette, mood }) {
  const matRef = useRef()

  // faceted geometry: non-indexed cone so normals are flat (per-face)
  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(3.2, 6.0, 6, 6, false)
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    g.dispose()
    return flat
  }, [])

  const uniforms = useMemo(
    () => ({
      uDark: { value: new THREE.Color('#21314D') },
      uLit: { value: new THREE.Color('#4A6FA5') },
      uGlow: { value: new THREE.Color('#F2D8B8') },
      uLightDir: { value: new THREE.Vector3(0.6, 0.7, 0.4).normalize() },
      uTime: { value: 0 },
      uTension: { value: 0 },
    }),
    []
  )

  useFrame((_, dt) => {
    uniforms.uTime.value += dt
    uniforms.uDark.value.copy(palette.mountainDark)
    uniforms.uLit.value.copy(palette.mountainLit)
    uniforms.uGlow.value.copy(palette.glow)
    uniforms.uTension.value = mood.current.tension
  })

  return (
    <mesh geometry={geometry} position={[0, 0, 0]} rotation={[0, 0.5, 0]}>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={VERT}
        fragmentShader={FRAG}
      />
    </mesh>
  )
}

const VERT = /* glsl */ `
  varying vec3 vNormal;
  varying float vY;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vY = (position.y + 3.0) / 6.0; // 0 at base, 1 at summit
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vNormal;
  varying float vY;
  uniform vec3 uDark;
  uniform vec3 uLit;
  uniform vec3 uGlow;
  uniform vec3 uLightDir;
  uniform float uTime;
  uniform float uTension;

  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    float light = clamp(dot(normalize(vNormal), normalize(uLightDir)), 0.0, 1.0);
    light = smoothstep(0.1, 0.9, light);
    vec3 col = mix(uDark, uLit, light);

    // base→summit gradient: darker, heavier at the base
    col = mix(col * 0.7, col, smoothstep(0.0, 0.8, vY));

    // glow gathering near the summit where the beacon sits
    col = mix(col, uGlow, smoothstep(0.75, 1.0, vY) * 0.5);

    // painterly grain
    float g = hash(floor(gl_FragCoord.xy * 0.5));
    col += (g - 0.5) * 0.03;

    // storms drain warmth from the rock
    col = mix(col, col * vec3(0.85, 0.82, 0.95), uTension * 0.5);

    gl_FragColor = vec4(col, 1.0);
  }
`
