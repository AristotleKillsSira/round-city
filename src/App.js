import React, { useState, useMemo, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Float, Sparkles } from '@react-three/drei'
import CityScene from './CityScene'

// --- Utility: Map radius to Faculty ---
function getFacultyByRadius(radius) {
  if (radius < 50) return 'Intellectual'
  if (radius < 100) return 'Spiritual'
  if (radius < 160) return 'Mental'
  if (radius < 220) return 'Physical'
  return null
}

// --- Component: Hazy Volumetric Fog Sector ---
function FogSector({ startAngle, lengthAngle, radiusInner, radiusOuter, color, state, onClick, faculty, activeFaculty, y = 25, height = 5 }) {
  const meshRef = useRef()
  const isInteractable = faculty === activeFaculty

  // Custom Shader for Volumetric Hazy Fog with RADIAL DISSIPATION
  const shaderArgs = useMemo(() => ({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uRadiusInner: { value: radiusInner },
      uRadiusOuter: { value: radiusOuter },
      uStartAngle: { value: startAngle },
      uLengthAngle: { value: lengthAngle }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uRadiusInner;
      uniform float uRadiusOuter;
      uniform float uStartAngle;
      uniform float uLengthAngle;
      varying vec2 vUv;
      varying vec3 vPos;

      void main() {
        float dist = length(vPos.xz);
        if (dist < uRadiusInner || dist > uRadiusOuter) discard;

        // Calculate normalized radial distance (0 to 1) from the core node of the slice
        float dx = vUv.x - 0.5;
        float dy = vUv.y - 0.5;
        float distFromCenter = sqrt(dx*dx + dy*dy) * 2.0;

        // 4 Opacity Zones (90% to 60%)
        float zoneOpacity = 0.9;
        if (distFromCenter > 0.75) zoneOpacity = 0.6;
        else if (distFromCenter > 0.5) zoneOpacity = 0.7;
        else if (distFromCenter > 0.25) zoneOpacity = 0.8;
        
        float smoothOpacity = mix(0.9, 0.6, smoothstep(0.0, 1.0, distFromCenter));

        // Edge masking (sector and ring boundaries)
        float vertical = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        float angular = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        float radial = smoothstep(uRadiusInner, uRadiusInner + 5.0, dist) * smoothstep(uRadiusOuter, uRadiusOuter - 5.0, dist);
        
        float mask = vertical * angular * radial;
        float pulse = sin(uTime * 1.5) * 0.05 + 0.95;
        
        gl_FragColor = vec4(uColor, smoothOpacity * mask * pulse);
      }
    `
  }), [color, radiusInner, radiusOuter, startAngle, lengthAngle])

  useEffect(() => {
    let frame
    const animate = (t) => {
      if (meshRef.current) meshRef.current.material.uniforms.uTime.value = t / 1000
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <group position={[0, y, 0]} rotation={[0, startAngle, 0]}>
      <mesh
        ref={meshRef}
        onPointerDown={(e) => {
          if (!isInteractable) return;
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={() => {
          if (isInteractable) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        {/* Use Cylinder for volumetric height, radiusOuter for dimension, shader for radiusInner mask */}
        <cylinderGeometry args={[radiusOuter, radiusOuter, height, 64, 1, false, 0, lengthAngle]} />
        <shaderMaterial
          args={[shaderArgs]}
          transparent={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      {state === 10 && (
        <group position={[
          Math.cos(lengthAngle / 2) * (radiusInner + radiusOuter) / 2,
          0,
          Math.sin(lengthAngle / 2) * (radiusInner + radiusOuter) / 2
        ]}>
          <Sparkles count={20} scale={15} size={4} speed={0.4} color="#ffffff" />
        </group>
      )}
    </group>
  )
}

// --- Component: Revamped Modal UI ---
function RevampedModal({ hotspot, onUpdate, onClose, onDelete, onAddNew, onViolation }) {
  const [showLogs, setShowLogs] = useState(false)
  const [newLog, setNewLog] = useState('')
  const [newLogDate, setNewLogDate] = useState(new Date().toISOString().split('T')[0])

  const tasks = hotspot.tasks || []
  const tasksCompleted = tasks.length > 0 && tasks.every(t => t.completed && t.text.trim() !== '')
  const isIncrementAllowed = hotspot.isNewHotspot || tasksCompleted

  const getDynamicTitle = () => {
    if (hotspot.state <= 4) return `Fragmentation in ${hotspot.faculty}`
    if (hotspot.state <= 9) return `Purification of ${hotspot.faculty}`
    return `Unity of ${hotspot.faculty}`
  }

  const handleStateChange = (newVal) => {
    if (isIncrementAllowed) {
      // If we move away from 0 or increment, it's no longer 'new'
      onUpdate({ state: newVal, isNewHotspot: false })
    } else {
      onViolation()
    }
  }

  const toggleTask = (index) => {
    const updatedTasks = hotspot.tasks.map((t, i) =>
      i === index ? { ...t, completed: !t.completed } : t
    )
    onUpdate({ tasks: updatedTasks })
  }

  const updateTaskText = (index, text) => {
    const updatedTasks = hotspot.tasks.map((t, i) =>
      i === index ? { ...t, text } : t
    )
    onUpdate({ tasks: updatedTasks })
  }

  const addLog = () => {
    if (newLog.trim() === '') return
    const entry = { date: newLogDate, text: newLog }
    onUpdate({ logs: [...hotspot.logs, entry] })
    setNewLog('')
  }

  return (
    <div style={{
      width: '460px', maxHeight: '90vh', overflowY: 'auto', padding: '40px', borderRadius: '24px',
      background: 'rgba(25,25,25,0.98)', border: '1px solid rgba(255,255,255,0.15)',
      boxShadow: '0 30px 60px rgba(0,0,0,0.5)', color: 'white', position: 'relative'
    }}>
      {/* Add New Shortcut */}
      <button
        onClick={onAddNew}
        style={{
          position: 'absolute', top: '20px', right: '20px',
          padding: '6px 12px', background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
          color: '#fff5e1', fontSize: '0.65rem', fontWeight: 700,
          cursor: 'pointer', letterSpacing: '1px'
        }}
      >
        + ADD NEW
      </button>

      {/* Main Titles */}
      <h2 style={{ marginTop: 0, marginBottom: '8px', color: '#fff5e1', fontWeight: 300, fontSize: '1.4rem' }}>
        {getDynamicTitle()}
      </h2>
      <input
        value={hotspot.behaviorTitle}
        onChange={(e) => onUpdate({ behaviorTitle: e.target.value })}
        placeholder="Name this behavior (e.g., Mind-Palace, Evening Prayer)"
        style={{
          width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.1)',
          color: '#fff5e1', fontSize: '1rem', paddingBottom: '8px', marginBottom: '24px', outline: 'none',
          opacity: 0.8
        }}
        onKeyDown={(e) => e.stopPropagation()}
      />

      {/* Description */}
      <div style={{ marginBottom: '24px' }}>
        <textarea
          value={hotspot.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
          placeholder="Describe the context or deficiency..."
          style={{
            width: '100%', height: '80px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px', color: 'white', padding: '12px', boxSizing: 'border-box',
            outline: 'none', fontFamily: 'inherit', resize: 'none', fontSize: '0.9rem'
          }}
          onKeyDown={(e) => e.stopPropagation()}
        />
      </div>

      {/* LOG SECTION */}
      <div style={{ marginBottom: '24px' }}>
        <div
          onClick={() => setShowLogs(!showLogs)}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.6, fontSize: '0.8rem', letterSpacing: '1px' }}
        >
          <span>{showLogs ? '▼' : '▶'} LOG</span>
        </div>
        {showLogs && (
          <div style={{ marginTop: '15px', padding: '15px', background: 'rgba(0,0,0,0.1)', borderRadius: '12px' }}>
            <div style={{ maxHeight: '150px', overflowY: 'auto', marginBottom: '15px' }}>
              {hotspot.logs.map((log, idx) => (
                <div key={idx} style={{ padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem', opacity: 0.8 }}>
                  • <span style={{ fontWeight: 600, color: '#fff5e1' }}>{log.date}:</span> {log.text}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input type="date" value={newLogDate} onChange={(e) => setNewLogDate(e.target.value)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', color: 'white', padding: '5px', fontSize: '0.7rem' }} />
              <input
                value={newLog}
                onChange={(e) => setNewLog(e.target.value)}
                placeholder="Log entry..."
                style={{ flex: 1, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', color: 'white', padding: '5px', fontSize: '0.7rem' }}
                onKeyDown={(e) => e.stopPropagation()}
              />
              <button onClick={addLog} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', borderRadius: '4px', padding: '5px 10px', fontSize: '0.7rem', cursor: 'pointer' }}>ADD</button>
            </div>
          </div>
        )}
      </div>

      {/* TASKS SECTION */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ fontSize: '0.8rem', opacity: 0.6, letterSpacing: '1px', marginBottom: '15px' }}>TASKS FOR ASCENSION</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {tasks.map((task, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(idx)}
                style={{ width: '18px', height: '18px', accentColor: '#fff5e1', cursor: 'pointer' }}
              />
              <input
                value={task.text}
                onChange={(e) => updateTaskText(idx, e.target.value)}
                placeholder={`Task ${idx + 1}`}
                style={{
                  flex: 1, background: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.1)',
                  color: 'white', fontSize: '0.9rem', outline: 'none', borderBottomStyle: task.completed ? 'dashed' : 'solid',
                  opacity: task.completed ? 0.4 : 1
                }}
                onKeyDown={(e) => e.stopPropagation()}
              />
            </div>
          ))}
          {!isIncrementAllowed && (
            <div style={{ fontSize: '0.7rem', color: '#ff5555', opacity: 0.8, marginTop: '5px' }}>
              * Complete all 3 tasks to unlock the next state of purification.
            </div>
          )}
        </div>
      </div>

      {/* STATE SLIDER */}
      <div style={{ marginBottom: '40px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
          <label style={{ fontSize: '0.8rem', opacity: 0.6, letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>STATE OF PURIFICATION</span>
            {!isIncrementAllowed && <span style={{ fontSize: '0.9rem' }}>🔒</span>}
          </label>
          <span style={{ fontWeight: 600, color: '#fff5e1' }}>{hotspot.state} / 10</span>
        </div>
        <input
          type="range" min="0" max="10" step="1"
          value={hotspot.state}
          onChange={(e) => handleStateChange(parseInt(e.target.value))}
          style={{
            width: '100%', cursor: isIncrementAllowed ? 'pointer' : 'not-allowed',
            accentColor: '#fff5e1', opacity: isIncrementAllowed ? 1 : 0.5
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', opacity: 0.4, marginTop: '8px' }}>
          <span>FALLEN</span>
          <span>PURIFIED</span>
        </div>
      </div>

      {/* Footer Actions */}
      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          onClick={onClose}
          style={{
            flex: 1, padding: '14px', borderRadius: '12px', border: 'none',
            background: 'rgba(255,255,255,0.1)', color: 'white', cursor: 'pointer',
            fontWeight: 600
          }}
        >
          SAVE & CLOSE
        </button>
        <button
          onClick={onDelete}
          style={{
            padding: '14px 20px', borderRadius: '12px', border: '1px solid rgba(255,85,85,0.3)',
            background: 'transparent', color: '#ff5555', cursor: 'pointer',
            fontWeight: 500
          }}
        >
          DELETE
        </button>
      </div>
    </div>
  )
}

function App() {
  const [activeFaculty, setActiveFaculty] = useState('Intellectual')
  const [hotspots, setHotspots] = useState(() => {
    const saved = localStorage.getItem('city_hotspots')
    const parsed = saved ? JSON.parse(saved) : []
    // Migration: ensure all hotspots have tasks
    return parsed.map(h => ({
      ...h,
      tasks: h.tasks || [
        { text: '', completed: false },
        { text: '', completed: false },
        { text: '', completed: false }
      ]
    }))
  })
  const [editingHotspot, setEditingHotspot] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [showViolation, setShowViolation] = useState(false)

  useEffect(() => {
    localStorage.setItem('city_hotspots', JSON.stringify(hotspots))
  }, [hotspots])

  const defaultTasks = [
    { text: '', completed: false },
    { text: '', completed: false },
    { text: '', completed: false }
  ]

  const createNewHotspot = (faculty) => {
    const positions = {
      'Intellectual': [0, 18.5, 0],
      'Spiritual': [0, 18.5, 75],
      'Mental': [0, 10.5, 130],
      'Physical': [0, 10.5, 190]
    }
    const newHotspot = {
      id: Date.now(),
      position: positions[faculty],
      faculty: faculty,
      behaviorTitle: '',
      description: '',
      state: 0,
      logs: [],
      tasks: defaultTasks,
      isNewHotspot: true
    }
    setHotspots(prev => [...prev, newHotspot])
    setEditingHotspot(newHotspot)
    setShowModal(true)
    return newHotspot
  }

  const handleCityClick = (e) => {
    const point = e.point
    const r = Math.sqrt(point.x ** 2 + point.z ** 2)
    const faculty = getFacultyByRadius(r)

    if (faculty === activeFaculty) {
      const elevation = r < 100 ? 18.5 : 10.5
      const newHotspot = {
        id: Date.now(),
        position: [point.x, elevation, point.z],
        faculty: faculty,
        behaviorTitle: '',
        description: '',
        state: 0,
        logs: [],
        tasks: defaultTasks,
        isNewHotspot: true
      }
      setHotspots([...hotspots, newHotspot])
      setEditingHotspot(newHotspot)
      setShowModal(true)
    }
  }

  const updateHotspot = (id, updates) => {
    setHotspots(prev => prev.map(h => h.id === id ? { ...h, ...updates } : h))
    if (editingHotspot && editingHotspot.id === id) {
      setEditingHotspot(prev => ({ ...prev, ...updates }))
    }
  }

  const deleteHotspot = (id) => {
    setHotspots(prev => prev.filter(h => h.id !== id))
    setShowModal(false)
  }

  // --- Revised Color Spectrum (Red -> Pink -> Cream) ---
  const getFogColor = (state) => {
    if (state <= 2) return "#8B0000" // Deep Red (Fallen)
    if (state <= 5) return "#E57373" // Light Red (Struggle)
    if (state <= 8) return "#F8BBD0" // Soft Pink (Approaching Light)
    return "#FFF8E1" // Cream White (Purified)
  }

  // --- Render Fog Layers ---
  const fogLayers = useMemo(() => {
    const layers = []
    const faculties = [
      { name: 'Intellectual', ri: 0, ro: 50, y: 30, h: 8 },
      { name: 'Spiritual', ri: 50, ro: 100, y: 30, h: 8 },
      { name: 'Mental', ri: 100, ro: 160, y: 22, h: 5 },
      { name: 'Physical', ri: 160, ro: 220, y: 22, h: 5 }
    ]

    faculties.forEach(fac => {
      const items = hotspots.filter(h => h.faculty === fac.name)
      if (items.length === 0) return

      const sliceAngle = (Math.PI * 2) / items.length
      items.forEach((h, i) => {
        layers.push(
          <FogSector
            key={h.id}
            startAngle={i * sliceAngle}
            lengthAngle={sliceAngle}
            radiusInner={fac.ri}
            radiusOuter={fac.ro}
            color={getFogColor(h.state)}
            state={h.state}
            faculty={fac.name}
            activeFaculty={activeFaculty}
            y={fac.y}
            height={fac.h}
            onClick={() => {
              setEditingHotspot(h)
              setShowModal(true)
            }}
          />
        )
      })
    })

    return layers
  }, [hotspots, activeFaculty])

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#111', overflow: 'hidden', position: 'relative', fontFamily: 'Inter, sans-serif' }}>

      {/* 3D CITY SCENE (LOCKED COMPONENT) */}
      <CityScene onPointerDownCity={handleCityClick}>
        {fogLayers}
      </CityScene>

      {/* UI OVERLAY: Faculty Selection */}
      <div style={{
        position: 'absolute', top: 20, left: 20,
        padding: '24px', borderRadius: '20px',
        background: 'rgba(255, 255, 255, 0.03)',
        backdropFilter: 'blur(15px)', border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        color: 'white', display: 'flex', flexDirection: 'column', gap: '12px',
        zIndex: 10
      }}>
        <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 300, letterSpacing: '2px', opacity: 0.7 }}>ZONE SELECTOR</h2>
        {['Intellectual', 'Spiritual', 'Mental', 'Physical'].map(f => (
          <button
            key={f}
            onClick={() => setActiveFaculty(f)}
            style={{
              padding: '12px 24px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeFaculty === f ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
              color: 'white', textAlign: 'left', transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              fontWeight: activeFaculty === f ? 600 : 300,
              fontSize: '0.9rem', letterSpacing: '0.5px',
              borderLeft: activeFaculty === f ? '3px solid #fff5e1' : '3px solid transparent'
            }}
          >
            {f.toUpperCase()}
          </button>
        ))}
        <p style={{ fontSize: '0.75rem', opacity: 0.5, marginTop: '8px', maxWidth: '160px', lineHeight: '1.4' }}>
          Select a faculty and click its zone on the city to map a fault.
        </p>
      </div>

      {/* THE SCROLL: List-based tracker UI */}
      <div style={{
        position: 'absolute', top: 20, right: 20, bottom: 20,
        width: '300px', padding: '24px', borderRadius: '20px',
        background: 'rgba(255, 255, 255, 0.03)',
        backdropFilter: 'blur(15px)', border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        color: 'white', display: 'flex', flexDirection: 'column',
        zIndex: 10, overflowY: 'auto'
      }}>
        <h2 style={{ margin: '0 0 20px 0', fontSize: '1rem', fontWeight: 300, letterSpacing: '2px', opacity: 0.7 }}>THE SCROLL</h2>

        {['Intellectual', 'Spiritual', 'Mental', 'Physical'].map(faculty => {
          const facultyHotspots = hotspots.filter(h => h.faculty === faculty)
          return (
            <div key={faculty} style={{ marginBottom: '25px' }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                fontSize: '0.75rem', fontWeight: 600, letterSpacing: '1px',
                opacity: 0.4, marginBottom: '10px', paddingBottom: '5px',
                borderBottom: '1px solid rgba(255,255,255,0.1)'
              }}>
                <span>{faculty.toUpperCase()}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); createNewHotspot(faculty); }}
                  style={{
                    background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white',
                    borderRadius: '4px', padding: '2px 8px', fontSize: '0.65rem',
                    cursor: 'pointer', fontWeight: 800
                  }}
                >
                  + ADD NEW
                </button>
              </div>
              {facultyHotspots.length === 0 ? (
                <div style={{ fontSize: '0.75rem', opacity: 0.3, fontStyle: 'italic', padding: '5px 0' }}>No trackers mapped</div>
              ) : (
                facultyHotspots.map(h => {
                  const dynamicStatus = h.state <= 4 ? "Fragmentation" : (h.state <= 9 ? "Purification" : "Unity");
                  return (
                    <div
                      key={h.id}
                      onClick={() => {
                        setEditingHotspot(h)
                        setShowModal(true)
                      }}
                      style={{
                        padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)',
                        marginBottom: '10px', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.05)',
                        transition: '0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                    >
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff5e1', marginBottom: '4px' }}>
                        {h.behaviorTitle || "Unnamed Behavior"}
                      </div>
                      <div style={{ fontSize: '0.65rem', opacity: 0.5, marginBottom: '8px' }}>
                        {dynamicStatus} • {h.state}/10
                      </div>
                      <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', width: `${h.state * 10}%`,
                          background: getFogColor(h.state), transition: 'width 0.5s ease'
                        }} />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )
        })}
      </div>

      {/* MODAL POPUP: Revamped Tracker UI */}
      {showModal && editingHotspot && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', zIndex: 1000
        }}>
          <RevampedModal
            hotspot={editingHotspot}
            onUpdate={(updates) => updateHotspot(editingHotspot.id, updates)}
            onClose={() => setShowModal(false)}
            onDelete={() => deleteHotspot(editingHotspot.id)}
            onAddNew={() => createNewHotspot(editingHotspot.faculty)}
            onViolation={() => setShowViolation(true)}
          />
        </div>
      )}

      {/* VIOLATION POPUP */}
      {showViolation && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.4)', zIndex: 2000
        }}>
          <div style={{
            width: '320px', padding: '30px', borderRadius: '15px',
            background: '#1a1a1a', border: '1px solid #ffd700',
            textAlign: 'center', color: 'white', boxShadow: '0 0 30px rgba(0,0,0,0.5)'
          }}>
            <p style={{ fontStyle: 'italic', marginBottom: '20px', opacity: 0.9 }}>
              "The greatest remedy to arrogance is awareness of the self."
            </p>
            <button
              onClick={() => setShowViolation(false)}
              style={{
                padding: '10px 20px', background: 'transparent', border: '1px solid #ffd700',
                color: '#ffd700', borderRadius: '8px', cursor: 'pointer'
              }}
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
