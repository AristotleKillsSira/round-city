import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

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

// --- CardinalRoads: Elevated with supporting walls ---
function CardinalRoads({ length, width = 6, height = 0.2, color = "#a8874f", elevation = 0, groundY = 0 }) {
  const roads = []
  const halfLength = length / 2
  const angles = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]

  angles.forEach((angle, i) => {
    const x = Math.cos(angle) * halfLength
    const z = Math.sin(angle) * halfLength

    roads.push(
      <group key={i} rotation={[0, -angle, 0]} position={[x, 0, z]}>
        <mesh position={[0, elevation + 0.1, 0]}>
          <boxGeometry args={[length, height, width]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[0, (elevation + groundY) / 2, 0]}>
          <boxGeometry args={[length, elevation - groundY, width * 0.8]} />
          <meshStandardMaterial color="#c0a067" />
        </mesh>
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
      <mesh position={[0, 30, 0]}>
        <boxGeometry args={[24, 15, 14]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 20, 7.1]}>
        <boxGeometry args={[10, 20, 1]} />
        <meshStandardMaterial color="#3d2b1f" />
      </mesh>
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

  return (
    <Canvas
      camera={{ position: [300, 300, 300], fov: 45 }}
      style={{ width: '100vw', height: '100vh' }}
    >
      <ambientLight intensity={0.6} />
      <hemisphereLight skyColor={"#ffffff"} groundColor={"#a8874f"} intensity={0.6} />
      <directionalLight position={[100, 200, 100]} intensity={1.2} castShadow />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color="#fcdd76" roughness={0.8} />
      </mesh>

      <mesh position={[0, lowLevel / 2, 0]}>
        {/* OPTIMIZATION: Reduced cylinder segments 64 -> 48 */}
        <cylinderGeometry args={[outerWallRadius + 2, outerWallRadius + 5, lowLevel, 48]} />
        <meshStandardMaterial color="#f2e8d5" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1, 0]}>
        {/* OPTIMIZATION: Reduced ring segments */}
        <ringGeometry args={[outerWallRadius + 5, outerWallRadius + 45, 48]} />
        <meshStandardMaterial color="#aaddff" roughness={0.1} metalness={0.1} />
      </mesh>

      <mesh position={[0, highLevel / 2, 0]}>
        <cylinderGeometry args={[100, 100, highLevel, 48]} />
        <meshStandardMaterial color="#e6ddc4" />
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
          <CityWall radius={100} height={35} thickness={6} color="#d4b27d" segments={120} gates={gates} gateWidth={getGateWidth(100)} bastionCount={0} hasCrenellations={false} />
          <CityWall radius={160} height={30} thickness={8} color="#c0a067" segments={192} gates={gates} gateWidth={getGateWidth(160)} bastionCount={0} hasCrenellations={false} />
          <CityWall radius={220} height={35} thickness={12} color="#c4a66d" segments={288} gates={gates} gateWidth={getGateWidth(220)} bastionCount={48} hasCrenellations={true} />

          {gates.map((angle, i) => (
            <GateHouse key={i} radius={220} angle={angle} color="#6d5432" />
          ))}
        </group>

        <group position={[0, 0, 0]}>
          <CardinalRoads length={450} width={roadWidth} elevation={highLevel - 0.2} groundY={lowLevel} />
        </group>

      </group>

      <OrbitControls enableRotate={true} maxPolarAngle={Math.PI / 2 - 0.05} />
    </Canvas>
  )
}

export default App
