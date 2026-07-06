import { useRef, useMemo } from 'react';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { useThree, useFrame } from '@react-three/fiber';
import { ConveyorBelt } from './ConveyorBelt';
import { Workbench, LoadCell, QCScanner, RejectSorter, TapeSealer, InkjetPrinter, Pallet, RobotCobot, TVScreen, ServerCabinet, Worker } from './Hardware';
import { FruitBoxItem } from './FruitBoxItem';
import { useSimulationStore } from '../../store/simulationStore';
import * as THREE from 'three';

// 3D Neon Data Cable Helper Component (Sáng kiến 1)
function DataCable({ from, to, color = '#06b6d4' }: { from: [number, number, number]; to: [number, number, number]; color?: string }) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const distance = start.distanceTo(end);
  const position = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  
  // Calculate quaternion rotation to align cylinder between points
  const direction = new THREE.Vector3().subVectors(end, start).normalize();
  const align = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);

  return (
    <mesh position={position} quaternion={align}>
      <cylinderGeometry args={[0.012, 0.012, distance, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.4} />
    </mesh>
  );
}

export function ConveyorSystem() {
  const boxes = useSimulationStore((state) => state.boxes);
  const palletBoxes = useSimulationStore((state) => state.palletBoxes);
  const activeStep = useSimulationStore((state) => state.activeStep);
  const hologramMode = useSimulationStore((state) => state.hologramMode);
  
  const dataTransmissions = useSimulationStore((state) => state.dataTransmissions);
  const updateTransmissions = useSimulationStore((state) => state.updateTransmissions);
  
  // Track box that is currently grabbed by the robot arm
  const grabbedBoxIdRef = useRef<string | null>(null);
  const controlsRef = useRef<any>(null);
  const scanPlaneRef = useRef<THREE.Mesh>(null);
  
  // Pivot point for Robot base base link [18.0, -0.25, -1.4]
  const robotBasePos: [number, number, number] = [18.0, -0.25, -1.4];

  const { camera } = useThree();

  // Define camera views and targets for each step
  const stepPresets = useMemo(() => ({
    0: { target: new THREE.Vector3(9.0, 0, -1.0), pos: new THREE.Vector3(10.0, 8.0, 12.0) }, // Full Line
    1: { target: new THREE.Vector3(0.0, 0.2, 0.0), pos: new THREE.Vector3(0.0, 2.5, 4.0) },  // Prep Table 1
    2: { target: new THREE.Vector3(3.5, 0.2, 0.0), pos: new THREE.Vector3(3.5, 2.2, 3.8) },  // Scale Table 2
    3: { target: new THREE.Vector3(7.0, 0.2, 0.0), pos: new THREE.Vector3(7.0, 2.2, 3.8) },  // QC Table 3
    4: { target: new THREE.Vector3(12.5, 0.5, 0.0), pos: new THREE.Vector3(12.5, 3.0, 4.5) }, // Tape/Printer Table 4
    5: { target: new THREE.Vector3(18.5, 0.5, -2.8), pos: new THREE.Vector3(15.5, 3.8, -1.0) } // Pallet TV Table 5
  }), []);

  const lastStepRef = useRef<number>(activeStep);
  const isTransitioningRef = useRef<boolean>(true);

  // Trigger camera flight transition when the active step changes
  if (activeStep !== lastStepRef.current) {
    lastStepRef.current = activeStep;
    isTransitioningRef.current = true;
  }

  // Interpolate camera and advance data transmissions inside useFrame
  useFrame((state, delta) => {
    // 1. Progress active neon data packets
    updateTransmissions(delta);

    // 2. Hologram Laser Grid Sweep (Upgrade 2)
    if (hologramMode && scanPlaneRef.current) {
      const cycle = Math.sin(state.clock.getElapsedTime() * 0.8) * 0.5 + 0.5; // 0 to 1
      scanPlaneRef.current.position.x = -2.0 + cycle * 23.0;
    }

    // 3. Camera fly animation
    if (!isTransitioningRef.current) return;

    const preset = stepPresets[activeStep as keyof typeof stepPresets] || stepPresets[0];
    
    // Lerp position
    camera.position.lerp(preset.pos, 0.08);
    
    // Lerp target
    if (controlsRef.current) {
      controlsRef.current.target.lerp(preset.target, 0.08);
      controlsRef.current.update();
    }

    // Check if camera is close enough to the destination to release controls to the user
    const distPos = camera.position.distanceTo(preset.pos);
    const distTarget = controlsRef.current 
      ? controlsRef.current.target.distanceTo(preset.target)
      : 0;

    if (distPos < 0.08 && distTarget < 0.08) {
      isTransitioningRef.current = false;
    }
  });

  // Dynamic colors for hologram mode (Sáng kiến 2)
  const floorGridColor = hologramMode ? '#0891b2' : '#334155';
  const table1Color = hologramMode ? '#0284c7' : '#475569';
  const table2Color = hologramMode ? '#0891b2' : '#3b82f6';
  const table3Color = hologramMode ? '#0284c7' : '#475569';
  const beltColor = hologramMode ? '#0284c7' : '#1e293b';

  return (
    <group>
      {/* 3D Scene viewport camera & Orbit controls */}
      <PerspectiveCamera makeDefault position={[10, 8, 12]} fov={45} />
      <OrbitControls ref={controlsRef} target={[9, 0, -1]} maxPolarAngle={Math.PI / 2 - 0.05} minDistance={3} maxDistance={28} />
      
      {/* Warehouse ambient environment */}
      {!hologramMode && <Environment preset="warehouse" />}
      
      {/* Lighting rig (Chuyển sang màu xanh tím ma mị khi bật Hologram) */}
      <ambientLight intensity={hologramMode ? 0.95 : 0.6} color={hologramMode ? '#312e81' : '#ffffff'} />
      <directionalLight 
        position={[12, 10, 8]} 
        castShadow 
        intensity={hologramMode ? 0.5 : 1.2} 
        color={hologramMode ? '#06b6d4' : '#ffffff'}
        shadow-mapSize={[2048, 2048]} 
      />
      <directionalLight position={[-10, 5, -10]} intensity={hologramMode ? 0.1 : 0.4} color={hologramMode ? '#a855f7' : '#ffffff'} />

      {/* Grid Floor */}
      <gridHelper args={[60, 60, floorGridColor, hologramMode ? '#0f172a' : '#1e293b']} position={[10, -0.5, 0]} />

      {/* Sáng kiến 2: Băng quét Laser X-Ray di động dọc băng tải */}
      {hologramMode && (
        <mesh ref={scanPlaneRef} position={[9, 0.9, 0]}>
          <boxGeometry args={[0.06, 2.8, 2.2]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.35} />
        </mesh>
      )}

      {/* --- Sáng kiến 4: VCTSoft Edge Server Cabinet (X = 5.2, Z = -1.8) --- */}
      <ServerCabinet position={[5.2, -0.5, -1.8]} />

      {/* --- Sáng kiến 1: Neon Data Flow Cables --- */}
      <DataCable from={[0, -0.21, 0]} to={[5.2, -0.48, -1.8]} color="#38bdf8" />     {/* Table 1 -> Server */}
      <DataCable from={[3.5, -0.21, 0]} to={[5.2, -0.48, -1.8]} color="#3b82f6" />   {/* Table 2 -> Server */}
      <DataCable from={[7.0, -0.21, 0]} to={[5.2, -0.48, -1.8]} color="#ef4444" />   {/* Table 3 -> Server */}
      <DataCable from={[14.0, -0.45, 0]} to={[5.2, -0.48, -1.8]} color="#a855f7" />  {/* Printer -> Server */}
      <DataCable from={[18.0, -0.48, -3.2]} to={[5.2, -0.48, -1.8]} color="#10b981" /> {/* Pallet -> Server */}

      {/* --- Sáng kiến 1: Floating Neon Data Packets --- */}
      {dataTransmissions.map((t) => {
        const x = t.from[0] + (t.to[0] - t.from[0]) * t.progress;
        const y = t.from[1] + (t.to[1] - t.from[1]) * t.progress;
        const z = t.from[2] + (t.to[2] - t.from[2]) * t.progress;
        return (
          <mesh key={t.id} position={[x, y, z]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshBasicMaterial color={t.color} />
          </mesh>
        );
      })}

      {/* --- Zone 1: Manual Workbenches --- */}
      {/* Table 1: Carton Prep (Step 1) - X = 0.0 */}
      <Workbench position={[0, 0, 0]} length={1.8} width={2.0} color={table1Color} />
      <Worker position={[0, -0.5, 1.35]} rotation={[0, Math.PI, 0]} />
      
      {/* Table 2: Fruit Loading & Tabletop Scale (Step 2) - X = 3.5 */}
      <Workbench position={[3.5, 0, 0]} length={1.8} width={2.0} color={table2Color} />
      <LoadCell position={[3.5, -0.21, 0]} />
      <Worker position={[3.0, -0.5, 1.35]} rotation={[0, Math.PI, 0]} />

      {/* Table 3: QC Inspection & Reject Pusher (Step 3) - X = 7.0 */}
      <Workbench position={[7.0, 0, 0]} length={1.8} width={2.0} color={table3Color} />
      <QCScanner position={[7.0, -0.2, 0]} />
      <RejectSorter position={[7.0, -0.2, 0]} label="Thùng Huỷ QC" color="#ef4444" />
      <Worker position={[6.6, -0.5, 1.35]} rotation={[0, Math.PI, 0]} />

      {/* --- Tape Sealer Tunnel: Bridge between manual & conveyor (X = 9.8) --- */}
      <TapeSealer position={[9.8, -0.2, 0]} />

      {/* --- Zone 2: Automated Conveyor Belt (Step 4 & 5) - X: 10.5 to 18.0 --- */}
      <ConveyorBelt position={[10.5, 0, 0]} length={7.5} width={1.8} color={beltColor} beltColor="#111827" />

      {/* Step 4 Inkjet Printer & Camera (X = 14.0) */}
      <InkjetPrinter position={[14.0, 0, 0]} />

      {/* Step 5 Stacking Pallet (X = 18.0, Z = -3.2) */}
      <Pallet position={[18.0, 0, -3.2]} />
      
      {/* 65-Inch Loading Map TV Display (X = 21.0, Z = -3.2) */}
      <TVScreen position={[21.0, -0.5, -3.2]} />


      {/* --- Active Moving Boxes --- */}
      {boxes.map((box) => (
        <FruitBoxItem key={box.id} data={box} />
      ))}

      {/* --- Static Palletized Boxes Renders (Grid representation on wooden pallet) --- */}
      {palletBoxes.map((box) => {
        const index = box.palletIndex || 0;
        const col = index % 2; 
        const row = Math.floor((index % 6) / 2); 
        const layer = Math.floor(index / 6); 

        const targetX = 18.0 + (col * 0.9 - 0.45);
        const targetY = -0.56 + 0.08 + (layer * 0.42) + 0.21;
        const targetZ = -3.2 + (row * 0.8 - 0.8);

        return (
          <group key={box.id} position={[targetX, targetY, targetZ]}>
            {/* Sealed Carton box */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.2, 0.5, 0.8]} />
              <meshStandardMaterial color={hologramMode ? '#0284c7' : '#b45309'} roughness={0.8} transparent={hologramMode} opacity={hologramMode ? 0.6 : 1} wireframe={hologramMode} />
            </mesh>
            {/* Printed label */}
            <mesh position={[0, 0, 0.405]}>
              <planeGeometry args={[0.8, 0.4]} />
              <meshStandardMaterial color="#fff" roughness={0.3} />
            </mesh>
          </group>
        );
      })}

      {/* Step 5 Cobot Robot arm stacker (X = 18.0, Y = -0.25, Z = -1.4) */}
      <RobotCobot position={robotBasePos} targetBoxRef={grabbedBoxIdRef} />
    </group>
  );
}
