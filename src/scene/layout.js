import * as THREE from 'three'
import { projects } from '../content.js'

export const GROUND = '#f4f4f1'
export const INK = '#17181c'

// Projects stand on alternating sides of an avenue that runs away from the hub.
export const stations = projects.map((p, i) => {
  const side = i % 2 ? 1 : -1
  const h = p.phone ? 5.2 : 4.1
  const w = p.phone ? h * (570 / 1222) : h * (1800 / 988)
  return {
    ...p, side, w, h,
    // A deeper shade, so the plinth and cable still show on their own colour.
    shade: new THREE.Color(p.color).multiplyScalar(0.72),
    position: new THREE.Vector3(side * 5.2, 0, -10 - i * 10),
    yaw: -side * 0.3,
  }
})

const lastZ = stations.at(-1).position.z

/** Camera position and look target for each stop, for a given aspect ratio. */
export function cameraStops(aspect) {
  const narrow = aspect < 1
  const stops = [
    narrow
      ? { pos: new THREE.Vector3(0, 19, 25), look: new THREE.Vector3(0, 0, -7), side: 0 }
      : { pos: new THREE.Vector3(11, 9.5, 11), look: new THREE.Vector3(-3.5, 1, -11), side: 1 },
  ]
  const halfFov = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  for (const s of stations) {
    // Room the screen may take: part of the width beside the text, or the top half on phones.
    const roomW = narrow ? 0.86 : 0.5
    const roomH = narrow ? 0.4 : 0.66
    const dist = Math.max(s.h / roomH, s.w / (roomW * aspect)) / (2 * halfFov)
    const centre = new THREE.Vector3(s.position.x, 0.75 + s.h / 2, s.position.z)
    const dir = new THREE.Vector3(Math.sin(s.yaw), 0.14, Math.cos(s.yaw)).normalize()
    stops.push({ pos: centre.clone().addScaledVector(dir, dist), look: centre, side: s.side })
  }
  stops.push({
    pos: new THREE.Vector3(narrow ? 0 : 20, narrow ? 62 : 36, narrow ? 10 : 8),
    look: new THREE.Vector3(0, 0, lastZ / 2),
    side: narrow ? 0 : 1,
  })
  return stops
}

export const FOV = 38

/** Right-angled floor route from the hub to a station, like a board trace. */
export function route(s, i) {
  const lane = s.side * (0.35 + Math.floor(i / 2) * 0.28)
  const z = s.position.z + 1.6
  return [
    new THREE.Vector3(lane, 0.03, -1),
    new THREE.Vector3(lane, 0.03, z),
    new THREE.Vector3(s.position.x, 0.03, z),
    new THREE.Vector3(s.position.x, 0.03, s.position.z),
  ]
}
