import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GROUND, INK, FOV, cameraStops, route, stations } from './layout.js'

function roundedRect(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2, y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y)
  return s
}

// Ground colour at every stop: white, one per project, white again.
const grounds = [GROUND, ...stations.map((s) => s.color), GROUND].map((c) => new THREE.Color(c))

function Rig({ journey, reduced, floor }) {
  const { camera, size, scene } = useThree()
  const stops = useMemo(() => cameraStops(size.width / size.height), [size])
  const eased = useRef(null)
  const shown = useRef('')
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 })
  const v = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), [])

  useEffect(() => {
    if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const move = (e) => {
      pointer.current.x = e.clientX / innerWidth - 0.5
      pointer.current.y = e.clientY / innerHeight - 0.5
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [reduced])

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    // With reduced motion the camera cuts between stops instead of flying.
    const goal = reduced ? Math.round(journey.current) : journey.current
    if (eased.current === null || reduced) eased.current = goal
    eased.current = THREE.MathUtils.damp(eased.current, goal, 6, step)
    const i = Math.min(stops.length - 2, Math.floor(eased.current))
    const f = eased.current - i
    const a = stops[i], b = stops[i + 1]
    v.pos.lerpVectors(a.pos, b.pos, f)
    v.look.lerpVectors(a.look, b.look, f)
    scene.background.lerpColors(grounds[i], grounds[i + 1], f)
    scene.fog.color.copy(scene.background)
    floor.current.color.copy(scene.background)
    // The fades behind the opening and closing text follow the same colour.
    const live = `#${scene.background.getHexString()}`
    if (live !== shown.current) {
      shown.current = live
      document.documentElement.style.setProperty('--live', live)
    }
    // Rise over the screens while travelling.
    v.pos.y += Math.sin(Math.PI * f) * 4.5

    const p = pointer.current
    p.sx = THREE.MathUtils.damp(p.sx, p.x, 4, step)
    p.sy = THREE.MathUtils.damp(p.sy, p.y, 4, step)
    camera.position.copy(v.pos)
    camera.position.x += p.sx * 0.9
    camera.position.y -= p.sy * 0.5
    camera.lookAt(v.look)

    // Slide the picture off-centre so the text has its own half.
    const { width: w, height: h } = size
    if (w >= h) {
      const side = THREE.MathUtils.lerp(a.side, b.side, f)
      camera.setViewOffset(w, h, -side * w * 0.2, 0, w, h)
    } else {
      camera.setViewOffset(w, h, 0, h * 0.2, w, h)
    }
  })
  return null
}

function Sun() {
  const light = useRef()
  const { camera } = useThree()
  useFrame(() => {
    // Keep the shadow area on the part of the avenue in view.
    const z = Math.round(Math.min(0, camera.position.z - 14) / 4) * 4
    light.current.position.set(-14, 24, z + 14)
    light.current.target.position.set(0, 0, z)
    light.current.target.updateMatrixWorld()
  })
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8d8f96', 1.7]} />
      <directionalLight ref={light} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-32} shadow-camera-right={32} shadow-camera-top={32} shadow-camera-bottom={-32}
        shadow-camera-far={80} shadow-bias={-0.0006} shadow-normalBias={0.04} />
    </>
  )
}

function Screen({ s }) {
  const map = useLoader(THREE.TextureLoader, `./work/${s.id}.webp`)
  const { gl } = useThree()
  const { body, face } = useMemo(() => {
    const pad = s.phone ? 0.13 : 0.1
    const r = s.phone ? 0.3 : 0.12
    const body = new THREE.ExtrudeGeometry(roundedRect(s.w + pad * 2, s.h + pad * 2, r + pad), {
      depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10,
    })
    const face = new THREE.ShapeGeometry(roundedRect(s.w, s.h, r), 10)
    const { position, uv } = face.attributes
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, position.getX(i) / s.w + 0.5, position.getY(i) / s.h + 0.5)
    }
    return { body, face }
  }, [s])

  useLayoutEffect(() => {
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = gl.capabilities.getMaxAnisotropy()
    map.needsUpdate = true
  }, [map, gl])

  return (
    <group position={s.position} rotation-y={s.yaw}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[s.w + 1, 0.4, 2]} />
        <meshStandardMaterial color={s.color} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.41, 0.72]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[s.w * 0.5, 0.1]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <group position={[0, 0.75 + s.h / 2, 0]}>
        <mesh geometry={body} castShadow>
          <meshStandardMaterial color={s.phone ? INK : '#f2f2f1'} roughness={0.45} />
        </mesh>
        <mesh geometry={face} position-z={0.2}>
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.55, 0.05]} castShadow>
        <boxGeometry args={[s.w * 0.35, 0.35, 0.3]} />
        <meshStandardMaterial color="#a9abb0" roughness={0.6} />
      </mesh>
    </group>
  )
}

function Hub() {
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.5, 3.4]} />
        <meshStandardMaterial color="#f2f2f1" roughness={0.7} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 0.95 + i * 0.72, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3, 0.58, 2.1]} />
            <meshStandardMaterial color="#f2f2f1" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, 1.06]}>
            <planeGeometry args={[2.7, 0.34]} />
            <meshStandardMaterial color="#17181b" />
          </mesh>
          {[0, 1, 2, 3, 4].map((j) => (
            <mesh key={j} position={[-1.1 + j * 0.24, 0, 1.075]}>
              <planeGeometry args={[0.13, 0.13]} />
              <meshBasicMaterial color={stations[(i * 2 + j) % stations.length].color} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Traces({ reduced }) {
  const packets = useRef()
  const PER = 3
  const { segments, curves } = useMemo(() => {
    const segments = []
    const curves = stations.map((s, i) => {
      const pts = route(s, i)
      const path = new THREE.CurvePath()
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1]
        path.add(new THREE.LineCurve3(a, b))
        const d = b.clone().sub(a)
        segments.push({
          mid: a.clone().add(b).multiplyScalar(0.5),
          color: s.shade,
          size: [Math.abs(d.x) + 0.09, 0.05, Math.abs(d.z) + 0.09],
        })
      }
      return { path, length: path.getLength() }
    })
    return { segments, curves }
  }, [])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3() }), [])

  useFrame(({ clock }) => {
    const t = reduced ? 3 : clock.elapsedTime
    curves.forEach(({ path, length }, i) => {
      for (let k = 0; k < PER; k++) {
        let u = ((t * 4.5) / length + k / PER + i * 0.137) % 1
        if (k === 1) u = 1 - u // one of each three is a response heading back
        path.getPointAt(u, tmp.p)
        tmp.m.makeTranslation(tmp.p.x, 0.14, tmp.p.z)
        packets.current.setMatrixAt(i * PER + k, tmp.m)
      }
    })
    packets.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      {segments.map((s, i) => (
        <mesh key={i} position={s.mid}>
          <boxGeometry args={s.size} />
          <meshBasicMaterial color={s.color} />
        </mesh>
      ))}
      <instancedMesh ref={packets} args={[undefined, undefined, stations.length * PER]} frustumCulled={false}>
        <boxGeometry args={[0.26, 0.2, 0.26]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </instancedMesh>
    </>
  )
}

function Blocks() {
  const mesh = useRef()
  const blocks = useMemo(() => {
    // Seeded so the city is the same on every visit.
    let seed = 11
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out = []
    for (let z = 6; z > -92; z -= 3) {
      for (const side of [-1, 1]) {
        for (let c = 0; c < 6; c++) {
          if (rnd() < 0.3) continue
          const h = 0.4 + rnd() ** 2 * (1.4 + c * 0.9)
          out.push({ x: side * (13 + c * 3), z, w: 1.2 + rnd() * 1.3, d: 1.2 + rnd() * 1.3, h, tone: rnd() })
        }
      }
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), c = new THREE.Color()
    blocks.forEach((b, i) => {
      m.makeScale(b.w, b.h, b.d).setPosition(b.x, b.h / 2, b.z)
      mesh.current.setMatrixAt(i, m)
      mesh.current.setColorAt(i, c.set(b.tone > 0.5 ? '#ffffff' : '#ecece8'))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.instanceColor.needsUpdate = true
  }, [blocks])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, blocks.length]} castShadow receiveShadow frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  )
}

export default function World({ journey, reduced, paused }) {
  const floor = useRef()
  return (
    <Canvas shadows dpr={[1, 1.75]} frameloop={paused ? 'never' : 'always'}
      camera={{ fov: FOV, near: 0.5, far: 160, position: [11, 9.5, 11] }} gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}>
      <color attach="background" args={[GROUND]} />
      <fog attach="fog" args={[GROUND, 34, 120]} />
      <Sun />
      {/* Unlit floor keeps the ground one flat colour; the second plane only catches shadows. */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial ref={floor} color={GROUND} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <shadowMaterial color="#000000" opacity={0.2} />
      </mesh>
      <Hub />
      <Traces reduced={reduced} />
      <Blocks />
      {stations.map((s) => (
        <Suspense key={s.id} fallback={null}><Screen s={s} /></Suspense>
      ))}
      <Rig journey={journey} reduced={reduced} floor={floor} />
    </Canvas>
  )
}
