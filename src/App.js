import React, { useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Sky, Sparkles } from '@react-three/drei'

// --- CityWall: segmented circular wall with gate openings and optional bastions ---
function CityWall({ radius, height, thickness, color = "#d4b27d", segments = 288, gates = [], gateWidth = 0.05, bastionCount = 0, hasCrenellations = false }) {
  const walls = []
  const merlons = []
  const bastions = []

  const merlonSize = thickness / 3
  const totalUnit = merlonSize * 2
  const circumference = 2 * Math.PI * radius
  const segLen = circumference / segments
  const segmentsPerUnit = Math.max(1, Math.round(totalUnit / segLen))

  const hasBastions = bastionCount > 0
  // OPTIMIZATION: Dynamic bInterval to ensure correct bastion count with variable segments
  const bInterval = hasBastions ? Math.floor(segments / bastionCount) : 1
  const bRad = thickness * 0.6

  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2

    let skip = false
    let nearGate = false
    const gateBuffer = gateWidth * 1.5

    for (let g = 0; g < gates.length; g++) {
      const gAngle = gates[g]
      let diff = Math.abs(angle - gAngle)
      if (diff > Math.PI) diff = 2 * Math.PI - diff
      if (diff < gateWidth / 2) {
        skip = true
        break
      }
      if (diff < gateBuffer) nearGate = true
    }
    if (skip) continue

    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius

    walls.push(
      <mesh
        key={`wall-${i}`}
        position={[x, height / 2, z]}
        rotation={[0, -angle, 0]}
      >
        <boxGeometry args={[thickness, height, segLen * 1.05]} />
        <meshStandardMaterial color={color} />
      </mesh>
    )

    const isBastionSpot = hasBastions && (i % bInterval === 0)
    let isInsideBastion = false

    if (isBastionSpot && !nearGate) {
      const bx = Math.cos(angle) * (radius + thickness / 2)
      const bz = Math.sin(angle) * (radius + thickness / 2)

      bastions.push(
        <group key={`bastion-${i}`} position={[bx, height / 2, bz]} rotation={[0, -angle, 0]}>
          <mesh>
            {/* OPTIMIZATION: Reduced radial segments 32 -> 16 */}
            <cylinderGeometry args={[bRad, bRad, height, 16]} />
            <meshStandardMaterial color={color} />
          </mesh>

          {hasBastions && (
            <group position={[0, height / 2 + merlonSize / 2, 0]}>
              <B_Merlons radius={bRad} count={6} size={merlonSize} color={color} />
            </group>
          )}
        </group>
      )
    }

    if (hasBastions) {
      const distToBastion = Math.min(i % bInterval, bInterval - (i % bInterval))
      if (distToBastion * segLen < bRad * 0.9 && !nearGate) {
        isInsideBastion = true
      }
    }

    if (hasCrenellations && i % segmentsPerUnit === 0) {
      const mSize = thickness / 3

      const rInner = radius - thickness / 2 + mSize / 2
      const xi = Math.cos(angle) * rInner
      const zi = Math.sin(angle) * rInner
      merlons.push(
        <mesh key={`merlon-in-${i}`} position={[xi, height + mSize / 2, zi]} rotation={[0, -angle, 0]}>
          <boxGeometry args={[mSize, mSize, mSize]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )

      if (!isInsideBastion) {
        const rOuter = radius + thickness / 2 - mSize / 2
        const xo = Math.cos(angle) * rOuter
        const zo = Math.sin(angle) * rOuter
        merlons.push(
          <mesh key={`merlon-out-${i}`} position={[xo, height + mSize / 2, zo]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[mSize, mSize, mSize]} />
            <meshStandardMaterial color={color} />
          </mesh>
        )
      }
    }
  }

  return (
    <group>
      {walls}
      {bastions}
      {merlons}
    </group>
  )
}

function B_Merlons({ radius, count, size, color }) {
  const ms = []
  const startAngle = -Math.PI / 2
  const endAngle = Math.PI / 2

  for (let k = 0; k < count; k++) {
    const pct = k / (count - 1)
    const theta = startAngle + pct * (endAngle - startAngle)

    const mx = Math.cos(theta) * radius
    const mz = Math.sin(theta) * radius

    ms.push(
      <mesh key={k} position={[mx, 0, mz]} rotation={[0, -theta, 0]}>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color={color} />
      </mesh>
    )
  }
  return <group>{ms}</group>
}

// --- Mosque: Central dome structure ---
function Mosque({ scale = 1 }) {
  return (
    <group scale={[scale, scale, scale]}>
      <mesh position={[0, 4, 0]}>
        <boxGeometry args={[12, 8, 12]} />
        <meshStandardMaterial color="#f0e6d2" />
      </mesh>

      {/* Arched Doorways (Cardinal points) - Corrected 180-degree Centered Arch */}
      {[0, Math.PI / 2, Math.PI, 3 * Math.PI / 2].map((angle, i) => (
        <group key={`door-${i}`} rotation={[0, angle, 0]} position={[0, 2.5, 0]}>
          <mesh position={[0, 0, 6.05]}>
            <boxGeometry args={[4, 5, 0.1]} />
            <meshStandardMaterial color="#1a110d" />
          </mesh>
          {/* Symmetrical Arch Face: Centered thetaStart at -PI/2 */}
          <mesh position={[0, 2.5, 6.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2, 2, 0.1, 16, 1, false, -Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#1a110d" />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 8, 0]}>
        {/* OPTIMIZATION: Reduced sphere segments */}
        <sphereGeometry args={[5, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#57a6ba" roughness={0.3} />
      </mesh>
      {[[-6, -6], [-6, 6], [6, -6], [6, 6]].map(([x, z], i) => (
        <mesh key={i} position={[x, 5, z]}>
          <cylinderGeometry args={[0.8, 1, 10, 8]} />
          <meshStandardMaterial color="#f0e6d2" />
        </mesh>
      ))}
    </group>
  )
}

// --- Palace: Large structures for the green zone ---
function Palace({ scale = 1, rotation }) {
  return (
    <group scale={[scale, scale, scale]} rotation={rotation}>
      <mesh position={[0, 3, 0]}>
        <boxGeometry args={[8, 6, 6]} />
        <meshStandardMaterial color="#e8dcb5" />
      </mesh>
      <mesh position={[0, 7, 0]}>
        {/* OPTIMIZATION: Reduced sphere segments */}
        <sphereGeometry args={[2, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#bfa77a" />
      </mesh>
      <mesh position={[0, 2, 3.1]}>
        <boxGeometry args={[2, 4, 0.5]} />
        <meshStandardMaterial color="#3d2b1f" />
      </mesh>
    </group>
  )
}

// --- CardinalRoads: Elevated with bridges over moat and ramps to desert ---
function CardinalRoads({ length, width = 6, height = 0.2, color = "#a8874f", elevation = 0, groundY = 0 }) {
  const roads = []
  const outerWallRadius = 220
  const moatEnd = 265
  const bridgeEndRadius = 270
  const rampLength = 35 // Slightly longer for a more natural slope
  const bridgeThickness = 3.0 // Requested 3m thickness

  // desert level (elevated surrounding ground)
  const desertLevel = 2.0
  // Ramp connects from bridge surface top to desert surface top
  const elevationDiff = elevation - desertLevel
  const rampAngle = Math.atan(elevationDiff / rampLength)
  const angles = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]

  angles.forEach((angle, i) => {
    roads.push(
      <group key={i} rotation={[0, -angle, 0]}>
        {/* 1. THICK BRIDGE SLAB (Surface section) */}
        <mesh position={[bridgeEndRadius / 2, elevation - bridgeThickness / 2, 0]}>
          <boxGeometry args={[bridgeEndRadius, bridgeThickness, width]} />
          <meshStandardMaterial color={color} />
        </mesh>

        {/* 2. SUPPORT STRUCTURE - CITY SECTION (Center to outer wall) */}
        {/* Stretches from groundY up to the bottom of the 3m bridge slab */}
        <mesh position={[outerWallRadius / 2, (elevation - bridgeThickness + groundY) / 2, 0]}>
          <boxGeometry args={[outerWallRadius, elevation - bridgeThickness - groundY, width * 0.9]} />
          <meshStandardMaterial color="#c0a067" />
        </mesh>

        {/* 3. BRIDGE PILLAR at moat edge */}
        <mesh position={[moatEnd, (elevation - bridgeThickness + desertLevel) / 2, 0]}>
          <boxGeometry args={[8, elevation - bridgeThickness - desertLevel, width * 0.95]} />
          <meshStandardMaterial color="#c0a067" />
        </mesh>

        {/* 4. DOWNWARD RAMP (After bridge crossing) */}
        <group position={[bridgeEndRadius, elevation, 0]}>
          <mesh
            position={[rampLength / 2, -elevationDiff / 2, 0]}
            rotation={[0, 0, -rampAngle]}
          >
            {/* Ramp surface matches bridge surface color, has thickness to meet the slab */}
            <boxGeometry args={[rampLength / Math.cos(rampAngle), 0.5, width]} />
            <meshStandardMaterial color={color} />
          </mesh>
          {/* Solid Fill under the ramp to avoid transparent gaps */}
          <mesh position={[rampLength / 2, -elevationDiff / 1.5, 0]}>
            <boxGeometry args={[rampLength, elevationDiff, width * 0.9]} />
            <meshStandardMaterial color="#c0a067" />
          </mesh>
        </group>

        {/* MIRRORED SIDE (Symmetrical) */}
        <mesh position={[-bridgeEndRadius / 2, elevation - bridgeThickness / 2, 0]}>
          <boxGeometry args={[bridgeEndRadius, bridgeThickness, width]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[-outerWallRadius / 2, (elevation - bridgeThickness + groundY) / 2, 0]}>
          <boxGeometry args={[outerWallRadius, elevation - bridgeThickness - groundY, width * 0.9]} />
          <meshStandardMaterial color="#c0a067" />
        </mesh>
        <mesh position={[-moatEnd, (elevation - bridgeThickness + desertLevel) / 2, 0]}>
          <boxGeometry args={[8, elevation - bridgeThickness - desertLevel, width * 0.95]} />
          <meshStandardMaterial color="#c0a067" />
        </mesh>
        <group position={[-bridgeEndRadius, elevation, 0]}>
          <mesh
            position={[-rampLength / 2, -elevationDiff / 2, 0]}
            rotation={[0, 0, rampAngle]}
          >
            <boxGeometry args={[rampLength / Math.cos(rampAngle), 0.5, width]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[-rampLength / 2, -elevationDiff / 1.5, 0]}>
            <boxGeometry args={[rampLength, elevationDiff, width * 0.9]} />
            <meshStandardMaterial color="#c0a067" />
          </mesh>
        </group>
      </group>
    )
  })

  return roads
}

// --- PalmTree: Simple trunk and leaves ---
function PalmTree({ scale = 1, rotation }) {
  return (
    <group scale={[scale, scale, scale]} rotation={rotation}>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.3, 0.5, 6, 8]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      <mesh position={[0, 6, 0]}>
        <coneGeometry args={[2.5, 3, 6]} />
        <meshStandardMaterial color="#4a7023" />
      </mesh>
      <mesh position={[0, 6.5, 0]} rotation={[0.5, 0, 0]}>
        <coneGeometry args={[2, 3, 6]} />
        <meshStandardMaterial color="#4a7023" />
      </mesh>
      <mesh position={[0, 6.5, 0]} rotation={[-0.5, 0, 0]}>
        <coneGeometry args={[2, 3, 6]} />
        <meshStandardMaterial color="#4a7023" />
      </mesh>
    </group>
  )
}

// --- GateHouse: Ancient Baghdad style gate (Revamped with Egg Dome) ---
function GateHouse({ radius, angle, color = "#a8874f" }) {
  const x = Math.cos(angle) * radius
  const z = Math.sin(angle) * radius

  const bastionRadius = 8
  const bastionHeight = 45
  const bastionY = bastionHeight / 2

  const Merlons = ({ width, depth, count, y }) => {
    const m = []
    const step = width / count
    const size = step * 0.6
    for (let i = 0; i < count; i++) {
      m.push(
        <mesh key={i} position={[(i - count / 2) * step + step / 2, y, 0]}>
          <boxGeometry args={[size, 2, depth]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )
    }
    return <group>{m}</group>
  }

  return (
    <group position={[x, 0, z]} rotation={[0, -angle, 0]}>
      <mesh position={[-12, bastionY, 0]}>
        {/* OPTIMIZATION: Reduced cylinder segments */}
        <cylinderGeometry args={[bastionRadius, bastionRadius, bastionHeight, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[12, bastionY, 0]}>
        <cylinderGeometry args={[bastionRadius, bastionRadius, bastionHeight, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Central connecting structure - split to create tunnel */}
      {/* Left half */}
      <mesh position={[-6, 30, 0]}>
        <boxGeometry args={[12, 15, 14]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Right half */}
      <mesh position={[6, 30, 0]}>
        <boxGeometry args={[12, 15, 14]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Arched lintel above tunnel passage */}
      <mesh position={[0, 40, 0]}>
        <boxGeometry args={[24, 5, 14]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* 10m tall tunnel passage created by the gap between structures */}

      <mesh position={[0, 37.5 + 4, 0]} scale={[1, 1.3, 1]}>
        {/* OPTIMIZATION: Reduced sphere segments */}
        <sphereGeometry args={[10, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c2a032" metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0, 37.5, 0]}>
        <cylinderGeometry args={[10, 10, 2, 24]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <group position={[-12, 46, 0]}>
        <Merlons width={14} depth={14} count={4} y={0} />
      </group>
      <group position={[12, 46, 0]}>
        <Merlons width={14} depth={14} count={4} y={0} />
      </group>
    </group>
  )
}

// --- Blockade: Fortification at wall-road intersections ---
function Blockade({ radius, angle, color = "#c4a66d" }) {
  const x = Math.cos(angle) * radius
  const z = Math.sin(angle) * radius

  const width = 12
  const depth = 12
  const height = 22

  // Arch parameters
  const archHeight = 10
  const archWidth = 8

  return (
    <group position={[x, 0, z]} rotation={[0, -angle, 0]}>
      {/* Left wall section */}
      <mesh position={[-width / 2 + 1.5, height / 2, 0]}>
        <boxGeometry args={[3, height, depth]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Right wall section */}
      <mesh position={[width / 2 - 1.5, height / 2, 0]}>
        <boxGeometry args={[3, height, depth]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Top lintel above arch */}
      <mesh position={[0, archHeight + (height - archHeight) / 2, 0]}>
        <boxGeometry args={[width, height - archHeight, depth]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Islamic arch (pointed) - approximated with box and angled sides */}
      <mesh position={[-archWidth / 4, archHeight - 1, 0]} rotation={[0, 0, Math.PI / 8]}>
        <boxGeometry args={[1, 2, depth]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[archWidth / 4, archHeight - 1, 0]} rotation={[0, 0, -Math.PI / 8]}>
        <boxGeometry args={[1, 2, depth]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Crenellation on top */}
      <group position={[0, height, 0]}>
        {[-4, -2, 0, 2, 4].map((offset, i) => (
          <mesh key={i} position={[offset, 1, 0]}>
            <boxGeometry args={[1.5, 2, depth]} />
            <meshStandardMaterial color={color} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// --- Mountains: Rugged distant peaks using multi-layered geometry ---
function Mountains({ count = 18, minRadius = 650, maxRadius = 1000 }) {
  const peaks = useMemo(() => {
    const items = []
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4
      const dist = minRadius + Math.random() * (maxRadius - minRadius)
      const x = Math.cos(angle) * dist
      const z = Math.sin(angle) * dist
      const height = 120 + Math.random() * 180
      const radius = 100 + Math.random() * 120

      // Fractured mountain looks: multiple nested cones with randomized rotations
      items.push(
        <group key={i} position={[x, height / 2 - 10, z]}>
          <mesh rotation={[0, Math.random() * 2, 0]}>
            <coneGeometry args={[radius, height, 6]} />
            <meshStandardMaterial color="#6b5432" roughness={1} />
          </mesh>
          <mesh position={[radius * 0.3, -height * 0.2, -radius * 0.2]} rotation={[0.2, Math.random(), 0.1]}>
            <coneGeometry args={[radius * 0.7, height * 0.9, 5]} />
            <meshStandardMaterial color="#5a462b" roughness={1} />
          </mesh>
          <mesh position={[-radius * 0.2, -height * 0.15, radius * 0.3]} rotation={[-0.1, Math.random(), -0.2]}>
            <coneGeometry args={[radius * 0.5, height * 0.85, 4]} />
            <meshStandardMaterial color="#7a6248" roughness={1} />
          </mesh>
        </group>
      )
    }
    return items
  }, [count, minRadius, maxRadius])

  return <group>{peaks}</group>
}

// --- OrganicTerrain: Large-scale undulating desert environment ---
function OrganicTerrain() {
  const segments = 128
  const innerRadius = 265
  const outerRadius = 1500

  return (
    <group position={[0, 2.0, 0]}>
      {/* Physical Geometric Hole using RingGeometry - impossible to stay covered */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[innerRadius, outerRadius, segments, 16]} />
        <meshStandardMaterial
          color="#d2b48c"
          roughness={1}
          onBeforeCompile={(shader) => {
            shader.vertexShader = shader.vertexShader.replace(
              '#include <begin_vertex>',
              `
              vec3 vPos = position;
              // Mix of low and high frequency noise for realistic dunes
              float h = sin(vPos.x * 0.01) * 8.0 + cos(vPos.y * 0.008) * 6.0;
              h += sin(vPos.x * 0.03 + vPos.y * 0.02) * 2.5;
              h += sin(vPos.x * 0.08) * 0.8; 
              
              // Fade height at the inner edge to meet the moat walls
              float dist = length(vPos.xy);
              float mask = smoothstep(265.0, 450.0, dist);
              vec3 transformed = vec3(vPos.x, vPos.y, vPos.z + h * mask);
              `
            );
          }}
        />
      </mesh>
    </group>
  )
}

// --- CityMoat: Professional integrated ditch and water system ---
function CityMoat({ outerWallRadius = 220 }) {
  const innerR = outerWallRadius + 5
  const outerR = outerWallRadius + 45

  return (
    <group>
      {/* 1. MOAT WATER - Vibrant blue with metalness and transparency */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.5, 0]}>
        <ringGeometry args={[innerR - 0.2, outerR + 0.2, 64]} />
        <meshStandardMaterial
          color="#0077be"
          roughness={0.05}
          metalness={0.8}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* 2. INNER DITCH WALL (City Side) */}
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[innerR, innerR, 15, 64, 1, true]} />
        <meshStandardMaterial color="#6b5a3e" side={2} />
      </mesh>

      {/* 3. OUTER DITCH WALL (Desert Side) */}
      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry args={[outerR, outerR, 7, 64, 1, true]} />
        <meshStandardMaterial color="#6b5a3e" side={2} />
      </mesh>

      {/* 4. DITCH FLOOR (Dark Mud) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -5, 0]}>
        <ringGeometry args={[innerR, outerR, 64]} />
        <meshStandardMaterial color="#2d2419" roughness={1} />
      </mesh>
    </group>
  )
}

// --- Human (Small Scale Reference) ---
function Human({ position, scale = 1.8 }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 1.0, 8]} />
        <meshStandardMaterial color="#cf5757" />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color="#eecaca" />
      </mesh>
    </group>
  )
}


// --- Building: Rectangular, L-shaped, or Cuboid ---
function Building({ type = 'rect', width = 4, depth = 4, height = 4, color = "#cccccc", position, rotation }) {
  // Random variation for L-shape cutout
  const cutout = type === 'L' ? (Math.random() > 0.5 ? 'front-right' : 'back-left') : null;

  return (
    <group position={position} rotation={rotation}>
      {type === 'rect' && (
        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )}

      {type === 'cube' && (
        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[width, height, width]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )}

      {/* Simplified L-Shape: Main block + Wing */}
      {type === 'L' && (
        <group>
          <mesh position={[-width / 4, height / 2, 0]}>
            <boxGeometry args={[width / 2, height, depth]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[width / 4, height / 2, depth / 4]}>
            <boxGeometry args={[width / 2, height, depth / 2]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      )}
    </group>
  )
}

// --- Main App ---
function App() {
  const gates = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]

  const roadWidth = 12
  const roadBuffer = 3.0
  const foundationHeight = 10
  const outerWallRadius = 220

  const lowLevel = foundationHeight
  const highLevel = foundationHeight + 8

  const getGateWidth = (radius) => (roadWidth + roadBuffer) / radius

  const palaces = []
  for (let q = 0; q < 4; q++) {
    const startAngle = q * Math.PI / 2
    const offsets = [0.4, 0.78, 1.17]
    offsets.forEach((off, i) => {
      const angle = startAngle + off
      const r = 75
      const x = Math.cos(angle) * r
      const z = Math.sin(angle) * r
      palaces.push(
        <group key={`${q}-${i}`} position={[x, 0, z]}>
          <Palace scale={1.25} rotation={[0, -angle, 0]} />
        </group>
      )
    })
  }

  // OPTIMIZATION: Reduced Palm Tree count 80 -> 40
  const palmTrees = []
  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * Math.PI * 2
    const r = 55 + Math.random() * 40
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const scale = 0.8 + Math.random() * 0.5
    palmTrees.push(
      <group key={i} position={[x, 0, z]}>
        <PalmTree scale={scale} rotation={[0, Math.random(), 0]} />
      </group>
    )
  }

  // --- Dense Residential District (TWO RINGS: 108-152 and 168-212) ---
  const buildings = []

  // Two distinct rings
  const rings = [
    { minR: 108, maxR: 152 }, // Inner ring (100-160 wall zone)
    { minR: 168, maxR: 212 }  // Outer ring (160-220 wall zone)
  ]

  const roadAngles = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]
  const roadHalfWidth = (roadWidth / 2) + 10 // Increased clearance to prevent Z-fighting

  const ringStep = 8  // Fixed geometric spacing
  const sectorStep = 14 // Fixed geometric spacing

  const existingPos = []

  // Process each ring
  rings.forEach((ring, ringIdx) => {
    // Iterate through radial rings
    for (let r = ring.minR; r < ring.maxR; r += ringStep) {
      const circumference = 2 * Math.PI * r
      const sectorCount = Math.floor(circumference / sectorStep)

      for (let s = 0; s < sectorCount; s++) {
        const angle = (s / sectorCount) * Math.PI * 2

        // Road Avoidance
        let hitsRoad = false
        for (let ra of roadAngles) {
          let diff = Math.abs(angle - ra)
          if (diff > Math.PI) diff = 2 * Math.PI - diff
          const arcLen = diff * r
          if (arcLen < roadHalfWidth) {
            hitsRoad = true
            break
          }
        }
        if (hitsRoad) continue

        // Minimal random skip (only 5% chance)
        if (Math.random() > 0.95) continue

        const x = Math.cos(angle) * r
        const z = Math.sin(angle) * r

        // Building Type
        const type = Math.random() > 0.5 ? 'L' : (Math.random() > 0.6 ? 'cube' : 'rect')

        // Elongated dimensions: 15-30m long × 8-15m wide
        let width = 8 + Math.random() * 7   // 8-15m
        let depth = 15 + Math.random() * 15 // 15-30m (elongated)

        if (type === 'cube') {
          width = depth = 10 + Math.random() * 5 // 10-15m square
        }
        if (type === 'L') {
          width = 10 + Math.random() * 5  // 10-15m
          depth = 18 + Math.random() * 10 // 18-28m
        }

        // Cardinal-only rotation
        const cardinalRots = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]
        const rot = cardinalRots[Math.floor(Math.random() * 4)]

        // Collision check (simple radius approximation)
        let overlaps = false
        const myRad = Math.max(width, depth) / 2

        for (let other of existingPos) {
          const dist = Math.sqrt((x - other.x) ** 2 + (z - other.z) ** 2)
          const otherRad = Math.max(other.width, other.depth) / 2
          // Minimal gap: 0.7m
          if (dist < (myRad + otherRad + 0.7)) {
            overlaps = true
            break
          }
        }
        if (overlaps) continue

        existingPos.push({ x, z, width, depth })

        // Varied heights: 5-10m
        const h = 5 + Math.random() * 5

        // Rich, deep natural building colors (Low lightness, high saturation)
        const hue = 25 + Math.random() * 20  // Warm ochre to sienna (25-45°)
        const sat = 50 + Math.random() * 30  // Vivid saturation (50-80%)
        const lig = 35 + Math.random() * 15  // Deep richness (35-50%)
        const col = `hsl(${hue}, ${sat}%, ${lig}%)`

        buildings.push(
          <Building
            key={`ring${ringIdx}-${r}-${s}`}
            type={type}
            width={width}
            depth={depth}
            height={h}
            color={col}
            position={[x, 10.5, z]}
            rotation={[0, rot, 0]}
          />
        )
      }
    }
  })


  return (
    <Canvas
      camera={{ position: [300, 300, 300], fov: 45 }}
      style={{ width: '100vw', height: '100vh' }}
    >
      <ambientLight intensity={0.4} />
      <hemisphereLight skyColor={"#87ceeb"} groundColor={"#95775e"} intensity={0.5} />

      {/* Atmospheric Haze (Updated to floor color) */}
      <fogExp2 attach="fog" args={["#95775e", 0.0006]} />

      {/* Sun Light Source (Balanced Intensity) */}
      <directionalLight
        position={[400, 300, -400]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-800}
        shadow-camera-right={800}
        shadow-camera-top={800}
        shadow-camera-bottom={-800}
      />

      {/* Magnificent Blue Sky */}
      <Sky
        distance={450000}
        sunPosition={[400, 300, -400]}
        inclination={0}
        azimuth={0.25}
      />

      {/* Visible Sun Mesh */}
      <mesh position={[4000, 3000, -4000]}>
        <sphereGeometry args={[150, 64, 64]} />
        <meshBasicMaterial color="#fffbe6" />
      </mesh>

      {/* Higher Fidelity Backdrop */}
      <Mountains />
      <OrganicTerrain />

      {/* Professional Moat and Ditch System */}
      <CityMoat outerWallRadius={outerWallRadius} />

      {/* Atmospheric highlights */}
      <Sparkles count={400} scale={[1500, 200, 1500]} size={2} speed={0.4} color="#ffd700" opacity={0.5} />

      <mesh position={[0, lowLevel / 2, 0]}>
        {/* Main City Floor Foundation */}
        <cylinderGeometry args={[outerWallRadius + 2, outerWallRadius + 5, lowLevel, 48]} />
        <meshStandardMaterial color="#95775e" roughness={0.8} /> {/* Requested color */}
      </mesh>

      <mesh position={[0, highLevel / 2, 0]}>
        {/* Inner elevated platform (Green Zone Base) */}
        <cylinderGeometry args={[100, 100, highLevel, 48]} />
        <meshStandardMaterial color="#7a614d" roughness={0.9} /> {/* Slightly shaded version */}
      </mesh>

      <group>
        <group position={[0, highLevel, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]} renderOrder={10}>
            <circleGeometry args={[50, 48]} />
            <meshStandardMaterial color="#9bc472" polygonOffset polygonOffsetFactor={-1} />
          </mesh>
          <Mosque scale={2.5} />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]} renderOrder={10}>
            <ringGeometry args={[50, 100, 48]} />
            <meshStandardMaterial color="#4a7023" polygonOffset polygonOffsetFactor={-1} />
          </mesh>
          {palaces}
          {palmTrees}
          <Human position={[20, 0, 20]} />
        </group>

        <group position={[0, lowLevel, 0]}>
          {/* OPTIMIZATION: Reduced CityWall segments. 
               Radius 100: 120 segments.
               Radius 160: 192 segments.
               Radius 220: 288 segments (bastionCount=48 ensures correct interval).
          */}
          <CityWall radius={100} height={17.5} thickness={6} color="#d4b27d" segments={120} gates={gates} gateWidth={getGateWidth(100)} bastionCount={0} hasCrenellations={false} />
          <CityWall radius={160} height={15} thickness={8} color="#c0a067" segments={192} gates={gates} gateWidth={getGateWidth(160)} bastionCount={0} hasCrenellations={false} />

          {/* Blockades at cardinal intersections with wall 160 */}
          {gates.map((angle, i) => (
            <Blockade key={`block-${i}`} radius={160} angle={angle} color="#c4a66d" />
          ))}
          <CityWall radius={220} height={35} thickness={12} color="#c4a66d" segments={288} gates={gates} gateWidth={getGateWidth(220)} bastionCount={48} hasCrenellations={true} />

          {gates.map((angle, i) => (
            <GateHouse key={i} radius={220} angle={angle} color="#6d5432" />
          ))}
        </group>

        {/* Dense Residential District */}
        {buildings}

        <group position={[0, 0, 0]}>
          <CardinalRoads length={450} width={roadWidth} elevation={highLevel - 0.2} groundY={lowLevel} />
        </group>

      </group>

      <OrbitControls enableRotate={true} maxPolarAngle={Math.PI / 2 - 0.05} />
    </Canvas>
  )
}

export default App
